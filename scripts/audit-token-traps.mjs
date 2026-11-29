#!/usr/bin/env node
/**
 * audit-token-traps.mjs - white tokens used as a visible colour.
 *
 * --text-02 and --negative are WHITE (inverse text). Used as color/background/border on a light
 * surface they make text vanish (the Persona strip on 11-23, 9d885fba; --negative in f923273a).
 * audit:theme cannot see this: the token exists, it is just the wrong one.
 *
 * Ratchet like audit:file-size: the uses that exist on 2026-11-29 (some sit on dark surfaces on
 * purpose) are frozen per file in scripts/token-traps-baseline.json. A file may not gain one; a new
 * file may have none. On a dark surface, put `/* inverse: <why> *\/` on the same line instead.
 *
 *   node scripts/audit-token-traps.mjs           # check
 *   node scripts/audit-token-traps.mjs --rebase  # rewrite the baseline (after fixing some)
 */
import { readFileSync, readdirSync, statSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const BASELINE = 'scripts/token-traps-baseline.json';
const RE = /(^|[^-\w])(color|background(-color)?|border(-[a-z]+)?(-color)?|fill|stroke)\s*:[^;]*var\(--(text-02|negative)\)/;
const counts = {};
(function walk(dir) {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) walk(p);
    else if (p.endsWith('.scss')) {
      const hits = readFileSync(p, 'utf8').split('\n').filter((l) => RE.test(l) && !/inverse:/.test(l)).length;
      if (hits) counts[p] = hits;
    }
  }
})('src');

if (process.argv.includes('--rebase')) {
  writeFileSync(BASELINE, JSON.stringify(counts, null, 2) + '\n');
  console.log(`Baseline written: ${Object.keys(counts).length} files.`);
  process.exit(0);
}
const baseline = existsSync(BASELINE) ? JSON.parse(readFileSync(BASELINE, 'utf8')) : {};
const problems = Object.entries(counts).filter(([p, n]) => n > (baseline[p] ?? 0))
  .map(([p, n]) => `WHITE TOKEN AS A COLOUR ${p}: ${n} (was ${baseline[p] ?? 0}). --text-02 and --negative are white; use --text-01 or --text-muted, or mark /* inverse: why */ on a dark surface.`);
if (problems.length) { problems.forEach((l) => console.log(l)); process.exit(1); }
console.log(`audit:token-traps pass (${Object.values(counts).reduce((a, b) => a + b, 0)} frozen uses in ${Object.keys(counts).length} files, none new)`);
