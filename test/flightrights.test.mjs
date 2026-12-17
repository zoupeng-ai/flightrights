import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

import {
  MONTREAL_BAGGAGE_CAP_SDR,
  US_DOT_IDB_CAP_200_USD,
  US_DOT_IDB_CAP_400_USD,
  evaluateDisruption,
  listJurisdictions,
} from '../src/rules.mjs';
import { generateClaimLetter } from '../src/letter.mjs';
import { DISRUPTION_PRESETS, SAMPLE_AIRLINE_VOUCHER_FINE_PRINT } from '../src/presets.mjs';
import { READ_ONLY_ACTIONS, invokeSiteAction } from '../docs/js/site-actions.mjs';
import { handleBridgeMessage, isOriginAllowed } from '../docs/js/action-bridge.mjs';

const ROOT = path.resolve(new URL('..', import.meta.url).pathname);

// ---------------------------------------------------------------------------
// 1. EU261 & UK261 Statutory Compensation Tests (9 tests)
// ---------------------------------------------------------------------------

test('EU261 distance tiers: <=1500km (€250), 1500-3500km (€400), >3500km (€600)', () => {
  const short = evaluateDisruption({ jurisdiction: 'EU261', disruptionType: 'delay', distanceKm: 900, arrivalDelayHours: 3.5, cause: 'technical' });
  const med = evaluateDisruption({ jurisdiction: 'EU261', disruptionType: 'delay', distanceKm: 2200, arrivalDelayHours: 3.5, cause: 'crew' });
  const long = evaluateDisruption({ jurisdiction: 'EU261', disruptionType: 'delay', distanceKm: 6200, arrivalDelayHours: 4.5, cause: 'technical' });
  assert.equal(short.compensationAmount, 250);
  assert.equal(short.currency, 'EUR');
  assert.equal(med.compensationAmount, 400);
  assert.equal(long.compensationAmount, 600);
});

test('EU261 intra-EU >3500km caps at €400 per Art. 7(1)(b)', () => {
  const intra = evaluateDisruption({ jurisdiction: 'EU261', disruptionType: 'delay', distanceKm: 4000, isIntraEu: true, arrivalDelayHours: 5, cause: 'technical' });
  assert.equal(intra.compensationAmount, 400);
});

test('EU261 arrival delay <3h is not eligible for cash compensation', () => {
  const res = evaluateDisruption({ jurisdiction: 'EU261', disruptionType: 'delay', distanceKm: 2000, arrivalDelayHours: 2.5, cause: 'technical' });
  assert.equal(res.eligibleForCashCompensation, false);
  assert.equal(res.compensationAmount, 0);
});

test('EU261 long-haul (>3500km) delay between 3h and 4h applies 50% reduction (€300)', () => {
  const res = evaluateDisruption({ jurisdiction: 'EU261', disruptionType: 'delay', distanceKm: 6200, arrivalDelayHours: 3.5, cause: 'technical' });
  assert.equal(res.eligibleForCashCompensation, true);
  assert.equal(res.reducedBy50Pct, true);
  assert.equal(res.compensationAmount, 300);
});

test('EU261 extraordinary circumstances (weather/ATC) exempt cash compensation but preserve Art. 9 right to care', () => {
  const res = evaluateDisruption({ jurisdiction: 'EU261', disruptionType: 'delay', distanceKm: 1200, arrivalDelayHours: 4, departureDelayHours: 4, cause: 'weather' });
  assert.equal(res.eligibleForCashCompensation, false);
  assert.equal(res.extraordinaryCircumstancesApplied, true);
  assert.equal(res.rightToCareEligible, true);
});

test('EU261 cancellation notice >=14 days exempts cash comp while preserving Art. 8 refund', () => {
  const res = evaluateDisruption({ jurisdiction: 'EU261', disruptionType: 'cancellation', distanceKm: 1800, noticeDays: 14, cause: 'operational' });
  assert.equal(res.eligibleForCashCompensation, false);
  assert.equal(res.automaticCashRefundEligible, true);
});

test('EU261 involuntary denied boarding pays immediately even if carrier claims extraordinary cause', () => {
  const res = evaluateDisruption({ jurisdiction: 'EU261', disruptionType: 'denied_boarding', distanceKm: 1000, cause: 'weather' });
  assert.equal(res.eligibleForCashCompensation, true);
  assert.equal(res.compensationAmount, 250);
  assert.equal(res.extraordinaryCircumstancesApplied, false);
});

test('UK261 distance tiers yield £220, £350, £520 in GBP', () => {
  assert.equal(evaluateDisruption({ jurisdiction: 'UK261', distanceKm: 800, arrivalDelayHours: 3.5, cause: 'technical' }).compensationAmount, 220);
  assert.equal(evaluateDisruption({ jurisdiction: 'UK261', distanceKm: 2000, arrivalDelayHours: 4, cause: 'crew' }).compensationAmount, 350);
  const long = evaluateDisruption({ jurisdiction: 'UK261', distanceKm: 6000, arrivalDelayHours: 5, cause: 'technical' });
  assert.equal(long.compensationAmount, 520);
  assert.equal(long.currency, 'GBP');
});

test('UK261 cancellation with <14d notice and rerouting within threshold applies 50% reduction', () => {
  const res = evaluateDisruption({ jurisdiction: 'UK261', disruptionType: 'cancellation', distanceKm: 1800, noticeDays: 2, wasRerouted: true, arrivalDelayHours: 2.5, cause: 'crew' });
  assert.equal(res.eligibleForCashCompensation, true);
  assert.equal(res.reducedBy50Pct, true);
  assert.equal(res.compensationAmount, 175);
});

// ---------------------------------------------------------------------------
// 2. US DOT Automatic Cash Refund & Denied Boarding (4 tests)
// ---------------------------------------------------------------------------

test('US DOT domestic >=3h schedule change triggers automatic cash refund even for weather', () => {
  const res = evaluateDisruption({ jurisdiction: 'US_DOT', disruptionType: 'delay', isInternational: false, scheduleChangeHours: 3.5, cause: 'weather', passengerDeclinedRebooking: true });
  assert.equal(res.automaticCashRefundEligible, true);
  assert.equal(res.eligibleForCashCompensation, false);
});

test('US DOT international requires >=6h significant change for automatic cash refund', () => {
  const under = evaluateDisruption({ jurisdiction: 'US_DOT', disruptionType: 'delay', isInternational: true, scheduleChangeHours: 5, passengerDeclinedRebooking: true });
  const over = evaluateDisruption({ jurisdiction: 'US_DOT', disruptionType: 'delay', isInternational: true, scheduleChangeHours: 6, passengerDeclinedRebooking: true });
  assert.equal(under.automaticCashRefundEligible, false);
  assert.equal(over.automaticCashRefundEligible, true);
});

test('US DOT involuntary denied boarding calculates 200% ($1,075 cap) and 400% ($2,150 cap)', () => {
  const idb200 = evaluateDisruption({ jurisdiction: 'US_DOT', disruptionType: 'denied_boarding', isInternational: false, arrivalDelayHours: 1.5, oneWayFareUsd: 400 });
  const idb200Cap = evaluateDisruption({ jurisdiction: 'US_DOT', disruptionType: 'denied_boarding', isInternational: false, arrivalDelayHours: 1.5, oneWayFareUsd: 900 });
  const idb400Cap = evaluateDisruption({ jurisdiction: 'US_DOT', disruptionType: 'denied_boarding', isInternational: false, arrivalDelayHours: 3, oneWayFareUsd: 700 });
  assert.equal(idb200.compensationAmount, 800);
  assert.equal(idb200Cap.compensationAmount, US_DOT_IDB_CAP_200_USD);
  assert.equal(idb400Cap.compensationAmount, US_DOT_IDB_CAP_400_USD);
});

test('US DOT cancellation always triggers automatic cash refund when rebooking declined', () => {
  const res = evaluateDisruption({ jurisdiction: 'US_DOT', disruptionType: 'cancellation', cause: 'weather', passengerDeclinedRebooking: true });
  assert.equal(res.automaticCashRefundEligible, true);
});

// ---------------------------------------------------------------------------
// 3. Montreal Convention & China CAAC Tests (5 tests)
// ---------------------------------------------------------------------------

test('Montreal Convention enforces 1,519 SDR cap and computes exact 7-day damaged baggage deadline', () => {
  const res = evaluateDisruption({ jurisdiction: 'MONTREAL', baggageIssue: 'damaged', baggageReceiptDate: '2026-12-20', claimedLossSdr: 2500 });
  assert.equal(res.compensationAmount, MONTREAL_BAGGAGE_CAP_SDR);
  assert.equal(res.currency, 'SDR');
  assert.match(res.deadlines[0], /2026-12-27/);
});

test('Montreal Convention computes exact 21-day delayed baggage written notice deadline', () => {
  const res = evaluateDisruption({ jurisdiction: 'MONTREAL', baggageIssue: 'delayed', baggageReceiptDate: '2026-12-24', claimedLossSdr: 600 });
  assert.equal(res.compensationAmount, 600);
  assert.match(res.deadlines[0], /2027-01-14/);
});

test('China CAAC carrier technical delay >=4h grants free meals/hotel + indicative tariff', () => {
  const res = evaluateDisruption({ jurisdiction: 'CAAC', disruptionType: 'delay', arrivalDelayHours: 5, cause: 'technical' });
  assert.equal(res.rightToCareEligible, true);
  assert.equal(res.automaticCashRefundEligible, true);
  assert.equal(res.compensationAmount, 200);
});

test('China CAAC weather delay at origin vs diversion/stopover differentiates free care obligation', () => {
  const originWeather = evaluateDisruption({ jurisdiction: 'CAAC', disruptionType: 'delay', arrivalDelayHours: 5, cause: 'weather', isStopoverOrDiversion: false });
  const diversionWeather = evaluateDisruption({ jurisdiction: 'CAAC', disruptionType: 'delay', arrivalDelayHours: 5, cause: 'weather', isStopoverOrDiversion: true });
  assert.equal(originWeather.rightToCareEligible, false);
  assert.equal(diversionWeather.rightToCareEligible, true);
});

test('unsupported jurisdiction throws RangeError and listJurisdictions returns all 5 regimes', () => {
  assert.equal(listJurisdictions().length, 5);
  assert.throws(() => evaluateDisruption({ jurisdiction: 'MARS_AIR' }), RangeError);
});

// ---------------------------------------------------------------------------
// 4. EN/ZH Demand Letter & CLI E2E Tests (4 tests)
// ---------------------------------------------------------------------------

test('generateClaimLetter generates statute-cited EN and ZH demand emails', () => {
  const en = generateClaimLetter({ ...DISRUPTION_PRESETS.euLongHaulTechnical, passengerName: 'Jane Doe', lang: 'en' });
  const zh = generateClaimLetter({ ...DISRUPTION_PRESETS.euLongHaulTechnical, passengerName: '张三', lang: 'zh' });
  assert.match(en.subject, /LH400/);
  assert.match(en.body, /€600/);
  assert.match(en.body, /261\/2004/);
  assert.match(zh.subject, /LH400/);
  assert.match(zh.body, /€600/);
  assert.match(zh.body, /免责声明/);
});

test('CLI evaluate --json returns exact EU261 €600 output', () => {
  const out = execFileSync(
    process.execPath,
    [path.join(ROOT, 'bin/flightrights.mjs'), 'evaluate', '--jurisdiction', 'EU261', '--distance', '6200', '--delay', '4.5', '--cause', 'technical', '--json'],
    { encoding: 'utf8' },
  );
  const parsed = JSON.parse(out);
  assert.equal(parsed.compensationAmount, 600);
  assert.equal(parsed.eligibleForCashCompensation, true);
});

test('CLI letter --lang zh and jurisdictions --json succeed end-to-end', () => {
  const letterOut = execFileSync(
    process.execPath,
    [path.join(ROOT, 'bin/flightrights.mjs'), 'letter', '--jurisdiction', 'US_DOT', '--type', 'cancellation', '--flight', 'UA512', '--route', 'EWR->SFO', '--lang', 'zh'],
    { encoding: 'utf8' },
  );
  assert.match(letterOut, /原支付方式全额现金退还/);

  const jOut = execFileSync(
    process.execPath,
    [path.join(ROOT, 'bin/flightrights.mjs'), 'jurisdictions', '--json'],
    { encoding: 'utf8' },
  );
  assert.equal(JSON.parse(jOut).length, 5);
});

test('sample airline voucher fine print includes real waiver/arbitration clauses for ContractLens federation', () => {
  assert.match(SAMPLE_AIRLINE_VOUCHER_FINE_PRINT, /arbitration/i);
  assert.match(SAMPLE_AIRLINE_VOUCHER_FINE_PRINT, /indemnification/i);
  assert.match(SAMPLE_AIRLINE_VOUCHER_FINE_PRINT, /train.*AI/i);
});

// ---------------------------------------------------------------------------
// 5. Open Agentic Web MVP Profile 0.3, Action Bridge & Parity Tests (6 tests)
// ---------------------------------------------------------------------------

test('OAW root and .well-known agent-manifest.json match and declare read-only tools & closed peer policy', () => {
  const rootManifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs/agent-manifest.json'), 'utf8'));
  const wkManifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs/.well-known/agent-manifest.json'), 'utf8'));
  assert.deepEqual(wkManifest, rootManifest);
  assert.equal(rootManifest.networks[0].name, 'flightrights');
  assert.equal(rootManifest.networks[0].front_man, 'flightrights_front');
  assert.equal(rootManifest.peer_policy.mode, 'closed');
  assert.deepEqual(rootManifest.actions.agentTools, ['evaluate_disruption', 'generate_claim_letter', 'list_jurisdictions']);
});

test('OAW network JSON, agent-card.json, nsdeploy.json, links.json, and bridge/agent-manifest.json are valid and consistent', () => {
  const net = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs/flightrights.network.json'), 'utf8'));
  const card = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs/.well-known/agent-card.json'), 'utf8'));
  const nsdeploy = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs/.well-known/nsdeploy.json'), 'utf8'));
  const links = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs/links.json'), 'utf8'));
  const bridgeManifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs/bridge/agent-manifest.json'), 'utf8'));

  assert.equal(net.tools[0].name, 'flightrights_front');
  assert.deepEqual(net.tools[0].allow.to_downstream.sly_data, []);
  assert.equal(card.url, 'https://zoupeng-ai.github.io/flightrights/');
  assert.equal(nsdeploy.exports[0].front_man, 'flightrights_front');
  assert.equal(links.networks.flightrights.contractlens_auditor, 'https://zoupeng-ai.github.io/contractlens/contractlens');
  assert.deepEqual(bridgeManifest.actions.agentTools, [...READ_ONLY_ACTIONS]);
  assert.ok(fs.existsSync(path.join(ROOT, 'docs/.nojekyll')));
});

test('Action Bridge enforces origin allowlist and fails closed on untrusted origins and unknown actions', () => {
  assert.equal(isOriginAllowed('https://zoupeng-ai.github.io'), true);
  assert.equal(isOriginAllowed('http://127.0.0.1:8080'), true);
  assert.equal(isOriginAllowed('https://evil.example'), false);
  assert.equal(isOriginAllowed('null'), false);

  const deniedOrigin = handleBridgeMessage(
    { type: 'nsdeploy-action-call', requestId: '1', action: 'list_jurisdictions', params: {} },
    'https://evil.example',
  );
  assert.equal(deniedOrigin.ok, false);
  assert.equal(deniedOrigin.error, 'ORIGIN_NOT_ALLOWED');

  const deniedAction = handleBridgeMessage(
    { type: 'nsdeploy-action-call', requestId: '2', action: 'delete_all_claims', params: {} },
    'https://zoupeng-ai.github.io',
  );
  assert.equal(deniedAction.ok, false);
  assert.equal(deniedAction.error, 'ACTION_NOT_PERMITTED');
});

test('Action Bridge responds to ping and executes allowed read-only evaluate_disruption', () => {
  const pong = handleBridgeMessage({ type: 'nsdeploy-action-ping' }, 'https://zoupeng-ai.github.io');
  assert.equal(pong.type, 'nsdeploy-action-pong');
  assert.equal(pong.readOnlyOnly, true);

  const res = handleBridgeMessage(
    {
      type: 'nsdeploy-action-call',
      requestId: 'req-42',
      action: 'evaluate_disruption',
      params: { jurisdiction: 'EU261', distanceKm: 6200, arrivalDelayHours: 5, cause: 'technical' },
    },
    'https://zoupeng-ai.github.io',
  );
  assert.equal(res.ok, true);
  assert.equal(res.requestId, 'req-42');
  assert.equal(res.result.compensationAmount, 600);
});

test('site-actions invokeSiteAction blocks prototype/unknown methods', () => {
  assert.throws(() => invokeSiteAction('__proto__', {}));
  assert.throws(() => invokeSiteAction('constructor', {}));
  assert.equal(invokeSiteAction('list_jurisdictions', {}).count, 5);
});

test('docs/js/*.mjs are byte-synced with src/*.mjs and docs/index.html has zero external CDNs + Consent Card', () => {
  for (const file of ['rules.mjs', 'letter.mjs', 'presets.mjs']) {
    const src = fs.readFileSync(path.join(ROOT, 'src', file), 'utf8');
    const pub = fs.readFileSync(path.join(ROOT, 'docs/js', file), 'utf8');
    assert.equal(pub, src, `${file} out of sync between src/ and docs/js/`);
  }
  const html = fs.readFileSync(path.join(ROOT, 'docs/index.html'), 'utf8');
  assert.doesNotMatch(html, /https?:\/\/(?:cdn\.|unpkg\.|cdnjs\.|fonts\.googleapis|jsdelivr)/i);
  assert.doesNotMatch(html, /<script[^>]+src=["']https?:/i);
  assert.match(html, /https:\/\/zoupeng-ai\.github\.io\/contractlens\/bridge\/action-bridge\.html/);
  assert.match(html, /Visitor Consent Card/);
});

import { registerActions as registerFlightRightsBridgeActions } from '../docs/bridge/bridge-actions.js';

test('bridge/bridge-actions.js registers public read-only actions with callerOrigins ["*"] and executes deterministically', () => {
  const registered = [];
  registerFlightRightsBridgeActions({ register: (def) => registered.push(def) });
  assert.deepEqual(
    registered.map((d) => d.name),
    ['list_jurisdictions', 'evaluate_disruption', 'generate_claim_letter'],
  );
  for (const def of registered) {
    assert.equal(def.effect, 'read');
    assert.equal(def.availability, 'bridge');
    assert.deepEqual(def.callerOrigins, ['*']);
  }
  const jRes = registered[0].execute();
  assert.equal(jRes.count, 5);
  const evalRes = registered[1].execute({
    jurisdiction: 'EU261',
    distanceKm: 6200,
    arrivalDelayHours: 5,
    cause: 'technical',
  });
  assert.equal(evalRes.compensationAmount, 600);
  const letterRes = registered[2].execute({
    jurisdiction: 'EU261',
    lang: 'en',
    airline: 'Lufthansa',
    flightNumber: 'LH400',
    distanceKm: 6200,
    arrivalDelayHours: 5,
    cause: 'technical',
  });
  assert.match(letterRes.body, /600/);
});

test('flightrights.network.json declares explicit honest limits in grounding_rules', () => {
  const net = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs/flightrights.network.json'), 'utf8'));
  const rules = net.commondefs?.replacement_strings?.grounding_rules ?? '';
  assert.match(rules, /\bcannot\b/i);
  assert.match(rules, /\bdoes not\b/i);
});

test('bridge/action-bridge.html loads runtime/action-bridge.js and completes nsdeploy-actions-v1 handshake', async () => {
  const { registerHooks } = await import('node:module');
  const { pathToFileURL } = await import('node:url');
  const { ActionRegistry } = await import('../docs/runtime/actions.js');
  const { serveActionBridge } = await import('../docs/runtime/action-transport.js');

  const html = fs.readFileSync(path.join(ROOT, 'docs/bridge/action-bridge.html'), 'utf8');
  assert.match(html, /<script\s+type="module"\s+src="\.\.\/runtime\/action-bridge\.js"><\/script>/);

  const bridgeEntry = fs.readFileSync(path.join(ROOT, 'docs/runtime/action-bridge.js'), 'utf8');
  assert.match(bridgeEntry, /serveActionBridge/);

  const manifestRaw = fs.readFileSync(path.join(ROOT, 'docs/bridge/agent-manifest.json'), 'utf8');
  const manifest = JSON.parse(manifestRaw);

  const registry = new ActionRegistry();
  const scope = { base: 'https://zoupeng-ai.github.io/flightrights/bridge', network: manifest.networks[0].name };
  registerFlightRightsBridgeActions({ register: (def) => registry.register(scope, def) });
  assert.deepEqual(
    [...registry.entries.values()].map((e) => e.name),
    ['list_jurisdictions', 'evaluate_disruption', 'generate_claim_letter'],
  );

  const docsRoot = path.join(ROOT, 'docs');
  const urlPrefix = 'https://zoupeng-ai.github.io/flightrights/';
  const hooks =
    typeof registerHooks === 'function'
      ? registerHooks({
          resolve(specifier, context, nextResolve) {
            if (specifier.startsWith(urlPrefix)) {
              const rel = specifier.slice(urlPrefix.length);
              return { url: pathToFileURL(path.join(docsRoot, rel)).href, shortCircuit: true };
            }
            return nextResolve(specifier, context);
          },
        })
      : null;

  const listeners = new Map();
  const readyMessages = [];
  const mockParent = {
    postMessage(msg, targetOrigin) {
      readyMessages.push({ msg, targetOrigin });
    },
  };
  const mockWindow = {
    opener: null,
    parent: mockParent,
    top: mockParent,
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(fn);
    },
    removeEventListener(type, fn) {
      const list = listeners.get(type);
      if (!list) return;
      const idx = list.indexOf(fn);
      if (idx >= 0) list.splice(idx, 1);
    },
  };

  const prevWindow = globalThis.window;
  const prevLocation = globalThis.location;
  const prevFetch = globalThis.fetch;
  const prevDocument = globalThis.document;
  const channel = new MessageChannel();

  try {
    globalThis.window = mockWindow;
    globalThis.location = new URL(`${urlPrefix}bridge/action-bridge.html`);
    globalThis.document = { body: { append() {}, textContent: '' } };
    globalThis.fetch = async (url) => {
      assert.equal(String(url), `${urlPrefix}bridge/agent-manifest.json`);
      const body = hooks ? manifestRaw : JSON.stringify({ networks: manifest.networks, actions: { version: 1 } });
      return { ok: true, status: 200, json: async () => JSON.parse(body) };
    };

    await serveActionBridge();
    assert.ok(readyMessages.length >= 1);
    assert.deepEqual(readyMessages[0].msg, { protocol: 'nsdeploy-actions-v1', type: 'ready' });
    assert.equal(readyMessages[0].targetOrigin, '*');

    for (const fn of listeners.get('message') || []) {
      fn({
        source: mockParent,
        origin: 'https://rayo-caller.example',
        data: { protocol: 'nsdeploy-actions-v1', type: 'connect' },
        ports: [channel.port2],
      });
    }

    const callBridge = (payload) =>
      new Promise((resolve, reject) => {
        const onMsg = ({ data }) => {
          if (data?.id !== payload.id) return;
          channel.port1.removeEventListener('message', onMsg);
          resolve(data);
        };
        channel.port1.addEventListener('message', onMsg);
        channel.port1.start();
        channel.port1.postMessage(payload);
        setTimeout(() => reject(new Error('bridge port timeout')), 2000).unref();
      });

    const catalogRes = await callBridge({ id: 1, type: 'catalog' });
    assert.equal(catalogRes.ok, true);
    if (hooks) {
      assert.deepEqual(
        catalogRes.value.map((a) => a.name),
        ['list_jurisdictions', 'evaluate_disruption', 'generate_claim_letter'],
      );
      const execRes = await callBridge({
        id: 2,
        type: 'execute',
        name: 'evaluate_disruption',
        args: { jurisdiction: 'EU261', distanceKm: 6200, arrivalDelayHours: 5, cause: 'technical' },
        requestId: 'req-fr-bridge-1',
        slyData: {},
      });
      assert.equal(execRes.ok, true);
      assert.equal(execRes.value.compensationAmount, 600);
    }
  } finally {
    for (const fn of listeners.get('pagehide') || []) fn();
    channel.port1.close();
    channel.port2.close();
    hooks?.deregister();
    globalThis.window = prevWindow;
    globalThis.location = prevLocation;
    globalThis.fetch = prevFetch;
    globalThis.document = prevDocument;
  }
});
