#!/usr/bin/env node
// Runs a list of `npm run <name>` audit scripts unconditionally — no `&&` short-circuiting.
// Every check runs and reports; the aggregate exits non-zero if ANY check failed.
// 2026-12-11: the checks run side by side (at most one per CPU), so the gate costs about the
// slowest check instead of the sum; a slow gate is what tempts --no-verify. Results keep the
// order they were asked in, and the summary prints the total time so slowdowns show up.
import { exec } from 'node:child_process';
import { availableParallelism } from 'node:os';

const started = Date.now();
const names = process.argv.slice(2);
if (names.length === 0) {
  console.error('Usage: node scripts/run-audits.mjs <npm-script-name> [more...]');
  process.exit(1);
}

const run = name =>
  new Promise(done =>
    exec(`npm run --silent ${name}`, { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 }, (err, stdout, stderr) =>
      done({ name, passed: !err, output: (err ? (stdout || '') + (stderr || '') : stdout || '').trim() })
    )
  );

const results = new Array(names.length);
let next = 0;
const worker = async () => {
  while (next < names.length) {
    const i = next++;
    results[i] = await run(names[i]);
  }
};
await Promise.all(Array.from({ length: Math.min(availableParallelism(), names.length) }, worker));

console.log('\n─────────────────────────────────────────────');
console.log(' AUDIT SUMMARY');
console.log('─────────────────────────────────────────────');
for (const r of results) {
  const violationLines = r.output ? r.output.split('\n').filter(Boolean).length : 0;
  const status = r.passed
    ? '✅ PASS'
    : `❌ FAIL (${violationLines} line${violationLines === 1 ? '' : 's'})`;
  console.log(`${status.padEnd(22)} ${r.name}`);
}
console.log('─────────────────────────────────────────────');

const failed = results.filter(r => !r.passed);
for (const r of failed) {
  console.log(`\n── ${r.name} ──`);
  console.log(r.output || '(no output)');
}

const passedCount = results.length - failed.length;
console.log(`\n${passedCount}/${results.length} checks passed in ${((Date.now() - started) / 1000).toFixed(1)} s.`);

process.exit(failed.length > 0 ? 1 : 0);
