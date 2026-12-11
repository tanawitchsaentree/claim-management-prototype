#!/usr/bin/env node
/**
 * audit-file-size.mjs - component file size limits from CLAUDE.md
 * (.ts 300, .html 200, .scss 250 lines), enforced as a ratchet.
 *
 * On 2026-11-23 about 30 files were already over the limit because the rule was
 * text only. Those are frozen in scripts/file-size-baseline.json at their size
 * that day. A frozen file may shrink, never grow; every other file must stay
 * under the limit. When a frozen file drops under its limit, its baseline entry
 * is no longer needed (the script says so).
 *
 * 2026-12-11: every .ts / .html / .scss under src/app now counts, not only *.component.*
 * (CLAUDE.md says every .ts, and 11 files such as mock-state.service.ts 494 and sections.ts 626
 * were over with nothing watching). And the ratchet now tightens: when a frozen file shrinks,
 * its entry drops to the new size, so the room a split frees cannot be filled again
 * (step-summary was frozen at 945 while it was 937). AUDIT_READONLY=1 never writes.
 *
 *   node scripts/audit-file-size.mjs            # check
 *   node scripts/audit-file-size.mjs --rebase   # rewrite the baseline (only after a split)
 */
import { readFileSync, readdirSync, statSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const LIMITS = { '.ts': 300, '.html': 200, '.scss': 250 };
const BASELINE = 'scripts/file-size-baseline.json';

const files = [];
(function walk(dir) {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) walk(p);
    else if (Object.keys(LIMITS).some(s => p.endsWith(s)) && !p.endsWith('.spec.ts')) files.push(p);
  }
})('src/app');

const lineCount = p => readFileSync(p, 'utf8').split('\n').length - 1;
const limitOf = p => LIMITS[Object.keys(LIMITS).find(s => p.endsWith(s))];

const over = Object.fromEntries(
  files.map(p => [p, lineCount(p)]).filter(([p, n]) => n > limitOf(p))
);

if (process.argv.includes('--rebase')) {
  writeFileSync(BASELINE, JSON.stringify(over, null, 2) + '\n');
  console.log(`Baseline written: ${Object.keys(over).length} files over the limit.`);
  process.exit(0);
}

const baseline = existsSync(BASELINE) ? JSON.parse(readFileSync(BASELINE, 'utf8')) : {};
const problems = [];
for (const [p, n] of Object.entries(over)) {
  const frozen = baseline[p];
  if (frozen === undefined) problems.push(`NEW OVER LIMIT ${p}: ${n} lines (max ${limitOf(p)}). Split it.`);
  else if (n > frozen) problems.push(`GREW ${p}: ${n} lines (was ${frozen}, max ${limitOf(p)}). Split before adding.`);
}
const healed = Object.keys(baseline).filter(p => !(p in over));

if (problems.length) {
  problems.forEach(l => console.log(l));
  process.exit(1);
}
const shrank = Object.entries(over).filter(([p, n]) => baseline[p] !== undefined && n < baseline[p]);
if ((healed.length || shrank.length) && !process.env.AUDIT_READONLY) {
  const tightened = Object.fromEntries(Object.entries(over).map(([p, n]) => [p, Math.min(n, baseline[p] ?? n)]));
  writeFileSync(BASELINE, JSON.stringify(tightened, null, 2) + '\n');
  if (shrank.length) console.log(`Tightened: ${shrank.map(([p, n]) => `${p} ${baseline[p]} -> ${n}`).join(', ')}. Commit the baseline.`);
  if (healed.length) console.log(`Now under the limit, dropped from baseline: ${healed.join(', ')}`);
}
console.log(`audit:file-size pass (${Object.keys(over).length} frozen files, none grew)`);
