#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

function run(label, cmd, args) {
  console.log(`\n[judge:verify] ${label}...`);
  const r = spawnSync(cmd, args, { cwd: ROOT, stdio: 'inherit' });
  if (r.status !== 0) {
    console.error(`[FAIL] ${label} exited with code ${r.status}`);
    process.exit(r.status || 1);
  }
}

function assertExists(rel) {
  const full = path.join(ROOT, rel);
  if (!fs.existsSync(full)) {
    console.error(`[FAIL] Missing required artifact: ${rel}`);
    process.exit(1);
  }
  return full;
}

// 1. Automated tests
run('Unit & OAW Federation Tests (node --test)', process.execPath, ['--test', 'test/flightrights.test.mjs']);

// 2. OAW MVP Profile 0.3 Bundle, .nojekyll, architecture.svg & Hygiene Checks
console.log('\n[judge:verify] Validating OAW MVP Profile 0.3 bundle, .nojekyll, .well-known/*, architecture.svg, zero CDNs, and zero .github/workflows...');
const requiredFiles = [
  'docs/.nojekyll',
  'docs/agent-manifest.json',
  'docs/flightrights.network.json',
  'docs/links.json',
  'docs/.well-known/agent-manifest.json',
  'docs/.well-known/agent-card.json',
  'docs/.well-known/nsdeploy.json',
  'docs/bridge/action-bridge.html',
  'docs/bridge/agent-manifest.json',
  'docs/bridge/bridge-actions.js',
  'docs/runtime/action-bridge.js',
  'docs/runtime/action-transport.js',
  'docs/runtime/actions.js',
  'docs/architecture.svg',
  'DEVPOST_SUBMISSION.md',
];
const parsed = {};
for (const rel of requiredFiles) {
  const full = assertExists(rel);
  if (rel.endsWith('.json')) {
    parsed[rel] = JSON.parse(fs.readFileSync(full, 'utf8'));
  }
}

const manifest = parsed['docs/agent-manifest.json'];
const wellKnownManifest = parsed['docs/.well-known/agent-manifest.json'];
const network = parsed['docs/flightrights.network.json'];
const netEntry = manifest.networks?.[0];
if (
  !netEntry?.name ||
  !netEntry?.front_man ||
  manifest.peer_policy?.mode !== 'closed' ||
  !Array.isArray(network.tools) ||
  !network.tools.some((t) => t.name === netEntry.front_man)
) {
  console.error('[FAIL] Invalid OAW manifest or network definition');
  process.exit(1);
}
if (JSON.stringify(manifest) !== JSON.stringify(wellKnownManifest)) {
  console.error('[FAIL] docs/agent-manifest.json and docs/.well-known/agent-manifest.json are out of sync');
  process.exit(1);
}

const indexHtml = fs.readFileSync(path.join(ROOT, 'docs/index.html'), 'utf8');
if (/<(?:script|link)\b[^>]*(?:src|href)=["']https?:\/\//i.test(indexHtml)) {
  console.error('[FAIL] docs/index.html contains external CDN script/link asset');
  process.exit(1);
}

const archSvg = fs.readFileSync(path.join(ROOT, 'docs/architecture.svg'), 'utf8');
if (/<(?:script|image|foreignObject)\b/i.test(archSvg) || /href=["']https?:\/\//i.test(archSvg)) {
  console.error('[FAIL] docs/architecture.svg contains disallowed external/script element');
  process.exit(1);
}

if (fs.existsSync(path.join(ROOT, '.github', 'workflows'))) {
  console.error('[FAIL] Disallowed .github/workflows directory found');
  process.exit(1);
}

console.log('\n[PASS] FlightRights judge:verify — ALL checks passed (tests + OAW 0.3 + .nojekyll + architecture.svg + zero-CDN + zero-workflows).');
