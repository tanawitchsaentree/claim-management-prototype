#!/usr/bin/env node
// One runner for the "fit the Kit to the prototype" scripts, so their order cannot be gotten wrong by hand.
//
//   node scripts/figma-doc/fit-run.mjs            print ONE use_figma body: fit-text, then the layout parts (fit/*.js, in file order), then fit-text again
//   node scripts/figma-doc/fit-run.mjs --check    build it, check that it parses and fits the 50,000 character limit of use_figma,
//                                                 and that the skills name this runner (not the parts) as the way to run it (npm run audit:figma-fit)
//
// Why text, layout, text: fit-text creates the two local text styles that the layout parts rely on and re-applies them last.
// Why one body: a part that fails writes to `log`; the layout tail then throws, so use_figma shows an error instead of a quiet result.
// Idempotent: running it twice changes nothing the second time.
import { readFileSync, readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { writeFileSync, mkdtempSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(DIR, '..', '..');
const read = (...p) => readFileSync(path.join(DIR, ...p), 'utf8');
const parts = readdirSync(path.join(DIR, 'fit')).filter((f) => /^\d\d-.*\.js$/.test(f)).sort();
const text = read('fit-text.js');
const layout = parts.map((f) => `// ---- fit/${f}\n${read('fit', f)}`).join('\n');

const body = `const T1 = await (async () => {\n${text}\n})();\nconst L = await (async () => {\n${layout}\n})();\nconst T2 = await (async () => {\n${text}\n})();\n` +
  `const textLog = [...T1.log, ...T2.log];\nif (textLog.length) throw new Error('fit-text: ' + textLog.length + ' step(s) failed:\\n' + textLog.join('\\n'));\n` +
  `return { ok: true, textRuns: [T1.texts, T2.texts], layout: L };\n`;

if (!process.argv.includes('--check')) { process.stdout.write(body); process.exit(0); }

const problems = [];
if (body.length > 50000) problems.push(`the use_figma body is ${body.length} characters, the limit is 50000: split a part`);
const tmp = path.join(mkdtempSync(path.join(os.tmpdir(), 'fit-run-')), 'body.mjs');
writeFileSync(tmp, `export default async function run() {\n${body}\n}\n`);
const syn = spawnSync(process.execPath, ['--check', tmp], { encoding: 'utf8' });
if (syn.status !== 0) problems.push('the assembled script does not parse:\n' + syn.stderr.split('\n').slice(0, 6).join('\n'));
if (!/throw new Error\('fit-layout/.test(read('fit', '90-tail.js'))) problems.push('fit/90-tail.js must throw when `log` is not empty');
for (const f of ['.claude/skills/figma-doc/SKILL.md', '.claude/skills/figma-pipeline/SKILL.md']) {
  const s = readFileSync(path.join(ROOT, f), 'utf8');
  if (!s.includes('fit-run.mjs')) problems.push(`${f} does not name scripts/figma-doc/fit-run.mjs`);
  if (/then `fit-layout\.js`|run (it )?after fit-layout/.test(s)) problems.push(`${f} still tells people to run fit-text and fit-layout by hand`);
}
if (problems.length) { console.error('fit-run check FAILED:\n- ' + problems.join('\n- ')); process.exit(1); }
console.log(`OK fit-run: ${parts.length} parts, body ${body.length} characters, skills point at the runner`);
