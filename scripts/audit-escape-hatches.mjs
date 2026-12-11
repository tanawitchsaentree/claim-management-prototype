#!/usr/bin/env node
/**
 * audit:escape-hatches: counts every way past an audit, so none can grow quietly.
 *
 * Why (2026-12-11): the audits are only as strong as their exits. A `theme-exempt` comment,
 * an `audit-exempt` comment, an eslint-disable or a new entry in a baseline file each turn a
 * check off for one place, and nothing counted them: 65 theme-exempt, 47 audit-exempt, 7
 * eslint-disable and 50 baseline entries had piled up. An agent that wants a green gate takes
 * the exit (reward hacking); this makes taking it visible in the commit.
 *
 * Ratchet, like audit:file-size: a count may go down any time (the baseline is lowered for you),
 * going up fails. To add one on purpose, say why in the baseline:
 *   node scripts/audit-escape-hatches.mjs --accept "theme-exempt: container breakpoint in ws-compare"
 * That rewrites scripts/escape-hatch-baseline.json with the new counts and appends the reason
 * to its log, so the diff a person reviews says what was let through and why.
 *
 * AUDIT_READONLY=1 (set by npm run scan) never writes the baseline.
 *
 * Exit 0 = no count grew. Exit 1 = a count grew without --accept.
 */
import { execSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const BASELINE = 'scripts/escape-hatch-baseline.json';

/** Comment markers in tracked source. Each regex counts one hatch per match. */
const MARKERS = {
  'theme-exempt': /theme-exempt/g,
  'audit-exempt': /audit-exempt/g,
  'eslint-disable': /eslint-disable/g,
  'ts-ignore': /@ts-(?:ignore|expect-error|nocheck)/g,
  inverse: /\/\*\s*inverse:/g // audit:token-traps exit on dark surfaces
};

/** Baseline files of other audits: each frozen entry is a hatch too. */
const BASELINE_FILES = {
  'file-size baseline': 'scripts/file-size-baseline.json',
  'token-traps baseline': 'scripts/token-traps-baseline.json',
  'frozen-json baseline': 'scripts/frozen-json-baseline.json',
  'layers baseline': 'scripts/layers-baseline.json',
  'mock-refs baseline': 'scripts/mock-refs-baseline.json'
};

function trackedSources() {
  const out = execSync('git ls-files src', { encoding: 'utf8' });
  return out.split('\n').filter(f => /\.(ts|html|scss|css)$/.test(f) && existsSync(f));
}

function countNow() {
  const counts = Object.fromEntries(Object.keys(MARKERS).map(k => [k, 0]));
  const where = Object.fromEntries(Object.keys(MARKERS).map(k => [k, {}]));
  for (const f of trackedSources()) {
    const text = readFileSync(f, 'utf8');
    for (const [k, re] of Object.entries(MARKERS)) {
      const n = (text.match(re) || []).length;
      if (n) {
        counts[k] += n;
        where[k][f] = n;
      }
    }
  }
  for (const [k, f] of Object.entries(BASELINE_FILES)) {
    if (!existsSync(f)) continue;
    const j = JSON.parse(readFileSync(f, 'utf8'));
    counts[k] = Array.isArray(j) ? j.length : Object.keys(j).length;
  }
  return { counts, where };
}

const args = process.argv.slice(2);
const acceptAt = args.indexOf('--accept');
const reason = acceptAt >= 0 ? args[acceptAt + 1] : null;
const { counts, where } = countNow();
const base = existsSync(BASELINE) ? JSON.parse(readFileSync(BASELINE, 'utf8')) : { counts: {}, log: [] };

function save(note) {
  const log = [...(base.log ?? [])];
  if (note) log.push(`${new Date().toISOString().slice(0, 10)} ${note}`);
  writeFileSync(BASELINE, JSON.stringify({ counts, log }, null, 2) + '\n');
}

if (acceptAt >= 0) {
  if (!reason || reason.length < 10) {
    console.error('[audit:escape-hatches] --accept needs a reason of at least 10 characters.');
    process.exit(1);
  }
  save(reason);
  console.log(`[audit:escape-hatches] baseline updated: ${reason}`);
  process.exit(0);
}

const grew = Object.keys(counts).filter(k => counts[k] > (base.counts?.[k] ?? 0));
const fell = Object.keys(counts).filter(k => counts[k] < (base.counts?.[k] ?? 0));

if (grew.length) {
  console.log('[audit:escape-hatches] An exit past an audit was added:');
  for (const k of grew) {
    console.log(`  GREW ${k}: ${base.counts?.[k] ?? 0} -> ${counts[k]}`);
    const top = Object.entries(where[k] ?? {}).sort((a, b) => b[1] - a[1]).slice(0, 5);
    for (const [f, n] of top) console.log(`       ${n}  ${f}`);
  }
  console.log('Remove it and fix the cause, or, if it is right, record why:');
  console.log('  node scripts/audit-escape-hatches.mjs --accept "<kind>: <where and why>"');
  process.exit(1);
}

if (fell.length && !process.env.AUDIT_READONLY) {
  save(null);
  console.log(`[audit:escape-hatches] fewer exits (${fell.map(k => `${k} ${base.counts[k]} -> ${counts[k]}`).join(', ')}); baseline lowered, commit it.`);
}
const total = Object.values(counts).reduce((a, b) => a + b, 0);
console.log(`[audit:escape-hatches] passed: ${total} exits, none added (${Object.entries(counts).map(([k, v]) => `${k} ${v}`).join(', ')}).`);
