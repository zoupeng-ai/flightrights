#!/usr/bin/env node
/**
 * FlightRights Zero-Dependency CLI
 * Subcommands:
 *   flightrights evaluate --jurisdiction <EU261|UK261|US_DOT|MONTREAL|CAAC> [options] [--json]
 *   flightrights letter   --jurisdiction <...> --flight <num> --route <A->B> [--lang en|zh] [--json]
 *   flightrights jurisdictions [--json]
 */

import path from 'node:path';
import { evaluateDisruption, listJurisdictions } from '../src/rules.mjs';
import { generateClaimLetter } from '../src/letter.mjs';

function printHelp() {
  console.log(`FlightRights CLI v1.0.0 — 100% Offline Air-Travel Passenger Rights Advisor

Usage:
  flightrights evaluate --jurisdiction <EU261|UK261|US_DOT|MONTREAL|CAAC> [options]
    --type <delay|cancellation|denied_boarding>  Disruption type (default: delay)
    --distance <km>           Flight distance in km (EU261/UK261, default: 1200)
    --delay <hours>           Arrival delay in hours (default: 0)
    --notice <days>           Cancellation notice days (default: 0)
    --cause <cause>           technical|crew|operational|overbooking|weather|atc|security|bird_strike
    --rerouted                Mark as rerouted (checks 50% reduction under EU261/UK261)
    --international           International itinerary (US DOT 6h refund / 4h IDB threshold)
    --fare <usd>              One-way fare in USD (US DOT IDB calculation)
    --baggage <delayed|damaged|lost>  Baggage issue (Montreal Convention)
    --receipt-date <YYYY-MM-DD>       Baggage receipt/delivery date (Montreal 7d/21d deadline)
    --loss-sdr <n>            Claimed baggage loss in SDR (cap 1,519 SDR)
    --stopover                Diversion/stopover delay (CAAC free care rule)
    --json                    Output structured JSON

  flightrights letter [same flags as evaluate] --passenger <name> --airline <name> --flight <num> --date <YYYY-MM-DD> --route <A->B> --ref <PNR> [--lang en|zh] [--json]

  flightrights jurisdictions [--json]
`);
}

function parseFlags(args) {
  const flags = {};
  const boolFlags = new Set(['json', 'help', 'h', 'rerouted', 'international', 'stopover', 'intra-eu']);
  for (let i = 0; i < args.length; i++) {
    const tok = args[i];
    if (!tok.startsWith('-')) continue;
    const key = tok.replace(/^-+/, '');
    if (boolFlags.has(key)) {
      flags[key] = true;
    } else {
      const val = args[i + 1];
      if (val === undefined) throw new Error(`Missing value for --${key}`);
      flags[key] = val;
      i++;
    }
  }
  return flags;
}

function flagsToEvalInput(flags) {
  return {
    jurisdiction: flags.jurisdiction || 'EU261',
    disruptionType: flags.type || 'delay',
    distanceKm: flags.distance !== undefined ? Number(flags.distance) : 1200,
    arrivalDelayHours: flags.delay !== undefined ? Number(flags.delay) : 0,
    departureDelayHours: flags.delay !== undefined ? Number(flags.delay) : 0,
    scheduleChangeHours: flags.delay !== undefined ? Number(flags.delay) : 0,
    noticeDays: flags.notice !== undefined ? Number(flags.notice) : 0,
    cause: flags.cause || 'technical',
    wasRerouted: Boolean(flags.rerouted),
    isIntraEu: Boolean(flags['intra-eu']),
    isInternational: Boolean(flags.international),
    oneWayFareUsd: flags.fare !== undefined ? Number(flags.fare) : 0,
    baggageIssue: flags.baggage || 'delayed',
    baggageReceiptDate: flags['receipt-date'] || flags.date || null,
    claimedLossSdr: flags['loss-sdr'] !== undefined ? Number(flags['loss-sdr']) : 0,
    isStopoverOrDiversion: Boolean(flags.stopover),
  };
}

export function runCli(argv) {
  const [cmd, ...rest] = argv;
  if (!cmd || cmd === '--help' || cmd === '-h' || cmd === 'help') {
    printHelp();
    return 0;
  }
  const flags = parseFlags(rest);
  if (flags.help || flags.h) {
    printHelp();
    return 0;
  }

  if (cmd === 'jurisdictions') {
    const list = listJurisdictions();
    if (flags.json) {
      console.log(JSON.stringify(list, null, 2));
    } else {
      for (const j of list) {
        console.log(`- ${j.id} (${j.currency}): ${j.nameEn} — ${j.scope}`);
      }
    }
    return 0;
  }

  if (cmd === 'evaluate') {
    const result = evaluateDisruption(flagsToEvalInput(flags));
    if (flags.json) {
      console.log(JSON.stringify(result, null, 2));
      return 0;
    }
    console.log(`=== FlightRights Evaluation (${result.jurisdiction}) ===`);
    console.log(`Regulation: ${result.regulation}`);
    console.log(`Cash Compensation Eligible: ${result.eligibleForCashCompensation ? `YES (${result.symbol}${result.compensationAmount})` : 'NO'}`);
    console.log(`Automatic Cash Refund Eligible: ${result.automaticCashRefundEligible ? 'YES' : 'NO'}`);
    console.log(`Right to Care (Meals/Hotel): ${result.rightToCareEligible ? 'YES' : 'NO'}`);
    for (const r of result.reasons) console.log(`- ${r}`);
    for (const d of result.deadlines) console.log(`* ${d}`);
    return 0;
  }

  if (cmd === 'letter') {
    const evalInput = flagsToEvalInput(flags);
    const letter = generateClaimLetter({
      ...evalInput,
      lang: flags.lang === 'zh' ? 'zh' : 'en',
      passengerName: flags.passenger,
      airlineName: flags.airline,
      flightNumber: flags.flight,
      flightDate: flags.date,
      route: flags.route,
      bookingRef: flags.ref,
    });
    if (flags.json) {
      console.log(JSON.stringify(letter, null, 2));
    } else {
      console.log(`Subject: ${letter.subject}\n`);
      console.log(letter.body);
    }
    return 0;
  }

  throw new Error(`Unknown command: ${cmd}`);
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname);

if (isDirectRun) {
  try {
    process.exit(runCli(process.argv.slice(2)));
  } catch (err) {
    console.error(`Error: ${err.message}`);
    process.exit(1);
  }
}
