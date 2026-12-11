#!/usr/bin/env node
/**
 * audit:mock-refs: every claimId, policyNumber, lossEventId and massEventId in the mock data points at a
 * record that exists, the way a real API's foreign keys would.
 *
 * Why (2026-12-11, five-area scan): about 15 references pointed nowhere (claim-overview lossEventIds
 * LE12345678 / LE98765432 not in loss-events.json, claims CLM-2024-025..029 on policies that do not exist,
 * loss-information rows for claims that do not exist). Going from a claim to its loss event or policy then
 * opens an empty page, and nothing reported it.
 *
 * Ratchet: the dangling references of 2026-12-11 are frozen in scripts/mock-refs-baseline.json; a new one
 * fails, a fixed one is dropped for you. Fixing the frozen ones changes what screens show and what tickets
 * assert, so each fix runs audit:ac-logic and bumps STATE_VERSION.
 *   node scripts/audit-mock-refs.mjs           check
 *   node scripts/audit-mock-refs.mjs --rebase  rewrite the baseline
 */
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const DIR = 'src/app/core/mock/data';
const BASELINE = 'scripts/mock-refs-baseline.json';
const load = f => JSON.parse(readFileSync(join(DIR, f), 'utf8'));
const rows = j => (Array.isArray(j) ? j : Object.values(j));

/** key -> [file that defines it, field there] */
const KEYS = {
  claimId: ['claims.json', 'claimId'],
  policyNumber: ['policies.json', 'policyNumber'],
  lossEventId: ['loss-events.json', 'lossEventId'],
  massEventId: ['mass-events.json', 'id']
};
/** Values that are placeholders on purpose, not references. */
const ALLOW = new Set(['', 'FNOL-CURRENT', 'N/A', '-']);

const known = Object.fromEntries(Object.entries(KEYS).map(([k, [f, field]]) => [k, new Set(rows(load(f)).map(r => String(r?.[field] ?? '')))]));

const found = new Set();
function walk(node, file) {
  if (Array.isArray(node)) return node.forEach(n => walk(n, file));
  if (!node || typeof node !== 'object') return;
  for (const [k, v] of Object.entries(node)) {
    if (KEYS[k] && KEYS[k][0] !== file && (typeof v === 'string' || typeof v === 'number')) {
      const s = String(v);
      if (!ALLOW.has(s) && !known[k].has(s)) found.add(`${file}: ${k}=${s}`);
    } else walk(v, file);
  }
}
for (const f of readdirSync(DIR).filter(f => f.endsWith('.json'))) walk(load(f), f);
const now = [...found].sort();

if (process.argv.includes('--rebase')) {
  writeFileSync(BASELINE, JSON.stringify(now, null, 2) + '\n');
  console.log(`[audit:mock-refs] baseline written: ${now.length} dangling references.`);
  process.exit(0);
}
const base = existsSync(BASELINE) ? JSON.parse(readFileSync(BASELINE, 'utf8')) : [];
const added = now.filter(x => !base.includes(x));
if (added.length) {
  console.log('[audit:mock-refs] NEW reference to a record that does not exist:');
  for (const x of added) console.log(`  NEW ${x}`);
  console.log(`Use an id that exists (${Object.entries(KEYS).map(([k, [f]]) => `${k} in ${f}`).join(', ')}) or add the record.`);
  process.exit(1);
}
const fixed = base.filter(x => !now.includes(x));
if (fixed.length && !process.env.AUDIT_READONLY) {
  writeFileSync(BASELINE, JSON.stringify(now, null, 2) + '\n');
  console.log(`[audit:mock-refs] ${fixed.length} fixed; baseline lowered, commit it.`);
}
console.log(`[audit:mock-refs] passed: no new dangling reference (${now.length} frozen).`);
