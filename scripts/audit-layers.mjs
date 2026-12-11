#!/usr/bin/env node
/**
 * audit:imports: who may import whom, by resolving every relative import.
 *
 * Rules (CLAUDE.md "Cross-feature imports"):
 *   - a feature imports no other feature (features/a -> features/b)
 *   - core imports nothing from features
 *   - shared imports nothing from features
 *
 * Why (2026-12-11): the old check was a grep for 'features/.*from.*features' on one line. A
 * relative import ('../../claims/x') never has "features/" before "from", so it matched 0 lines
 * for months while 29 crossings existed (18 feature to feature, 5 core, 6 shared). The rule
 * looked enforced and was not.
 *
 * Ratchet: the crossings that existed on 2026-12-11 are frozen in scripts/layers-baseline.json
 * (file -> target folder). A new one fails; a removed one is dropped from the baseline for you.
 * Planted case it must catch: shared/x.ts importing '../../features/claims/y'.
 *
 *   node scripts/audit-layers.mjs           check
 *   node scripts/audit-layers.mjs --rebase  rewrite the baseline (only after removing crossings)
 */
import { execSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';

const BASELINE = 'scripts/layers-baseline.json';
const files = execSync('git ls-files "src/app/**/*.ts"', { encoding: 'utf8' })
  .split('\n')
  .filter(f => f && !f.endsWith('.spec.ts') && existsSync(f));

/** core | shared | features/<name> | other */
function layer(path) {
  const m = path.match(/^src\/app\/(core|shared|features\/[^/]+)\//);
  return m ? m[1] : 'other';
}

const found = {}; // "from-file -> target-layer": true
for (const f of files) {
  const text = readFileSync(f, 'utf8');
  for (const m of text.matchAll(/(?:from|import\()\s*['"](\.{1,2}\/[^'"]+)['"]/g)) {
    const target = normalize(join(dirname(f), m[1]));
    const [a, b] = [layer(f), layer(target)];
    if (a === b || !b.startsWith('features/')) continue; // only crossings INTO a feature break a rule
    if (a === 'other') continue; // app.routes.ts / app.config.ts wire features on purpose
    found[`${f} -> ${b}`] = true;
  }
}
const now = Object.keys(found).sort();

if (process.argv.includes('--rebase')) {
  writeFileSync(BASELINE, JSON.stringify(now, null, 2) + '\n');
  console.log(`[audit:imports] baseline written: ${now.length} crossings.`);
  process.exit(0);
}

const base = existsSync(BASELINE) ? JSON.parse(readFileSync(BASELINE, 'utf8')) : [];
const added = now.filter(x => !base.includes(x));
const gone = base.filter(x => !now.includes(x));

if (added.length) {
  console.log('[audit:imports] NEW import across a layer (feature to feature, or core/shared into a feature):');
  for (const x of added) console.log(`  NEW ${x}`);
  console.log('Move what both need to shared/ or core/models, then import it from there.');
  process.exit(1);
}
if (gone.length && !process.env.AUDIT_READONLY) {
  writeFileSync(BASELINE, JSON.stringify(now, null, 2) + '\n');
  console.log(`[audit:imports] ${gone.length} crossing${gone.length === 1 ? '' : 's'} removed; baseline lowered, commit it.`);
}
console.log(`[audit:imports] passed: no new crossing (${now.length} frozen).`);
