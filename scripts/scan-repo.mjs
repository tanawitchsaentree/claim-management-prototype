#!/usr/bin/env node
/**
 * npm run scan: the whole repo, on a schedule, not only what a commit touches.
 *
 * Why (2026-12-11): every check here ran only at commit time, on purpose of the commit. Nothing
 * looked at the repo as a whole between commits: work left uncommitted for days (RULE -2), files
 * creeping up to their size limit, checks that exist but are not in the gate, known vulnerable
 * packages. The scan finds those and writes a short work list, at most 5 items, so it never
 * floods anyone (a list of 40 gets ignored like a noisy alarm).
 *
 * It only reads. It writes nothing in the tree: report and history go to .scan/ (git-ignored),
 * and if any check changes a tracked file anyway, the scan says so as item 1.
 *
 *   npm run scan                  run now, print the list, write .scan/latest.md
 *   npm run scan -- --install     run every weekday at 09:00 (macOS launchd), with a notification
 *   npm run scan -- --uninstall   stop the schedule
 *
 * The list is for a person (or a Claude session they start) to act on; the scan never fixes,
 * commits or sends anything by itself.
 */
import { execSync, spawnSync } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, readFileSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url))); // the folder name has a space
process.chdir(ROOT);
const OUT = join(ROOT, '.scan');
const LABEL = 'com.claim-management.scan';
const PLIST = join(homedir(), 'Library/LaunchAgents', `${LABEL}.plist`);
const MAX_ITEMS = 5;

if (process.argv.includes('--install')) install();
else if (process.argv.includes('--uninstall')) uninstall();
else scan();

function sh(cmd, opts = {}) {
  return execSync(cmd, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], ...opts });
}

function scan() {
  mkdirSync(OUT, { recursive: true });
  const items = []; // { weight, title, detail, ask }
  const notes = [];
  const before = sh('git status --porcelain');

  // 1. Every audit:* in package.json, including the ones not in the commit gate.
  const scripts = JSON.parse(readFileSync('package.json', 'utf8')).scripts;
  const gate = scripts['pre-commit'] ?? '';
  const audits = Object.keys(scripts).filter(k => k.startsWith('audit:') && !['audit:all', 'audit:design'].includes(k) && !k.endsWith('-raw'));
  const failed = [];
  for (const name of audits) {
    const r = spawnSync('npm', ['run', '--silent', name], { encoding: 'utf8', env: { ...process.env, AUDIT_READONLY: '1' }, timeout: 180_000 });
    if (r.status !== 0) failed.push({ name, inGate: gate.includes(name + ' ') || gate.endsWith(name), out: ((r.stdout || '') + (r.stderr || '')).trim().split('\n').slice(0, 3).join(' / ') });
  }
  for (const f of failed) {
    items.push({
      weight: f.inGate ? 90 : 60,
      title: `${f.name} fails${f.inGate ? ' (it is in the commit gate, so the next commit will stop)' : ' (not in the commit gate, so nothing stops it)'}`,
      detail: f.out.slice(0, 300),
      ask: `Run npm run ${f.name}, fix what it reports${f.inGate ? '' : ', then say whether it should join pre-commit'}.`
    });
  }
  notes.push(`${audits.length} audits run, ${failed.length} failing.`);

  // 2. Work left uncommitted (RULE -2): untracked or modified files older than a day.
  const DAY = 24 * 3600 * 1000;
  const stale = before
    .split('\n')
    .filter(Boolean)
    .map(l => l.slice(3).replace(/^"|"$/g, ''))
    .filter(f => existsSync(f) && Date.now() - statSync(f).mtimeMs > DAY);
  if (stale.length) {
    items.push({
      weight: 80,
      title: `${stale.length} file${stale.length === 1 ? '' : 's'} left uncommitted for more than a day`,
      detail: stale.slice(0, 6).join(', ') + (stale.length > 6 ? ', ...' : ''),
      ask: 'Look at each uncommitted file: commit it with its feature, or delete it if it is scaffolding (RULE -2).'
    });
  }

  // 3. Files about to break their size limit (at 90% or more, not already frozen).
  const LIMIT = { ts: 300, html: 200, scss: 250 };
  const frozen = existsSync('scripts/file-size-baseline.json') ? JSON.parse(readFileSync('scripts/file-size-baseline.json', 'utf8')) : {};
  const near = sh('git ls-files src/app')
    .split('\n')
    .filter(f => /\.(ts|html|scss)$/.test(f) && !f.endsWith('.spec.ts') && !(f in frozen) && existsSync(f))
    .map(f => ({ f, n: readFileSync(f, 'utf8').split('\n').length, max: LIMIT[f.split('.').pop()] }))
    .filter(x => x.n >= x.max * 0.9 && x.n <= x.max)
    .sort((a, b) => b.n / b.max - a.n / a.max);
  if (near.length) {
    items.push({
      weight: 40,
      title: `${near.length} file${near.length === 1 ? '' : 's'} at 90% of the size limit`,
      detail: near.slice(0, 5).map(x => `${x.f} ${x.n}/${x.max}`).join(', '),
      ask: 'Split the fullest file before the next feature lands in it (CLAUDE.md file size limits).'
    });
  }

  // 4. Scratch files in the repo root.
  const scratch = sh('ls -1A').split('\n').filter(f => /\.tmp\.mjs$|^_.*\.tmp\./.test(f) || f.includes('${'));
  if (scratch.length) {
    items.push({
      weight: 30,
      title: `${scratch.length} scratch file${scratch.length === 1 ? '' : 's'} in the repo root`,
      detail: scratch.join(', '),
      ask: 'Delete the scratch files in the repo root that no script uses (check with grep first).'
    });
  }

  // 5. Known vulnerabilities in what ships (registry may be unreachable: then say so, do not fail).
  try {
    const r = spawnSync('npm', ['audit', '--omit=dev', '--json'], { encoding: 'utf8', timeout: 90_000 });
    const meta = JSON.parse(r.stdout || '{}').metadata?.vulnerabilities;
    if (meta) {
      const bad = (meta.high ?? 0) + (meta.critical ?? 0);
      notes.push(`npm audit: ${meta.critical ?? 0} critical, ${meta.high ?? 0} high, ${meta.moderate ?? 0} moderate.`);
      if (bad) items.push({ weight: 70, title: `${bad} high or critical vulnerabilit${bad === 1 ? 'y' : 'ies'} in shipped packages`, detail: 'npm audit --omit=dev', ask: 'Run npm audit --omit=dev and update what can be updated without a breaking change; list the rest.' });
    } else notes.push('npm audit: no answer from the registry.');
  } catch {
    notes.push('npm audit: could not run.');
  }

  // 6. Exits past audits, as a trend against the last scan.
  try {
    const counts = JSON.parse(readFileSync('scripts/escape-hatch-baseline.json', 'utf8')).counts;
    const total = Object.values(counts).reduce((a, b) => a + b, 0);
    const last = lastScan()?.hatches;
    notes.push(`Exits past audits: ${total}${last !== undefined ? ` (last scan ${last})` : ''}.`);
    var hatches = total;
  } catch {
    /* no baseline yet */
  }

  // Safety net: the scan must not have changed the tree.
  const after = sh('git status --porcelain');
  if (after !== before) {
    items.push({ weight: 100, title: 'A check changed files while the scan ran', detail: 'git status differs before and after', ask: 'Run git status and git diff: a check wrote to the tree; make it read-only under AUDIT_READONLY.' });
  }

  items.sort((a, b) => b.weight - a.weight);
  const shown = items.slice(0, MAX_ITEMS);
  const when = new Date();
  const md = [
    `# Repo scan ${when.toISOString().slice(0, 16).replace('T', ' ')}`,
    '',
    shown.length ? `${items.length} thing${items.length === 1 ? '' : 's'} to look at${items.length > MAX_ITEMS ? ` (top ${MAX_ITEMS} shown)` : ''}:` : 'Nothing to look at.',
    '',
    ...shown.flatMap((x, i) => [`${i + 1}. **${x.title}**`, `   ${x.detail}`, `   Ask Claude: "${x.ask}"`, '']),
    '## Notes',
    ...notes.map(n => `- ${n}`),
    ''
  ].join('\n');
  writeFileSync(join(OUT, 'latest.md'), md);
  // The same list for Loom's Today page (one shape with Loom's own scan: t, d, a).
  writeFileSync(join(OUT, 'latest.json'), JSON.stringify({ at: when.toISOString(), total: items.length, items: shown.map(x => ({ t: x.title, d: x.detail, a: x.ask })), notes }, null, 2) + '\n');
  appendFileSync(join(OUT, 'history.jsonl'), JSON.stringify({ at: when.toISOString(), items: items.map(x => x.title), hatches }) + '\n');
  console.log(md);

  if (process.argv.includes('--notify') && shown.length) {
    const msg = `${items.length} thing${items.length === 1 ? '' : 's'} to look at. Top: ${shown[0].title}`.replace(/"/g, "'");
    spawnSync('osascript', ['-e', `display notification "${msg}" with title "Claim prototype scan" subtitle "Open .scan/latest.md"`]);
  }
}

function lastScan() {
  const f = join(OUT, 'history.jsonl');
  if (!existsSync(f)) return null;
  const lines = readFileSync(f, 'utf8').trim().split('\n');
  try {
    return JSON.parse(lines[lines.length - 1]);
  } catch {
    return null;
  }
}

function install() {
  const node = process.execPath;
  const path = [join(node, '..'), '/usr/local/bin', '/opt/homebrew/bin', '/usr/bin', '/bin'].join(':');
  const days = [1, 2, 3, 4, 5].map(d => `<dict><key>Weekday</key><integer>${d}</integer><key>Hour</key><integer>9</integer><key>Minute</key><integer>0</integer></dict>`).join('');
  const plist = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>Label</key><string>${LABEL}</string>
<key>ProgramArguments</key><array><string>${node}</string><string>${join(ROOT, 'scripts/scan-repo.mjs')}</string><string>--notify</string></array>
<key>WorkingDirectory</key><string>${ROOT}</string>
<key>EnvironmentVariables</key><dict><key>PATH</key><string>${path}</string></dict>
<key>StartCalendarInterval</key><array>${days}</array>
<key>StandardOutPath</key><string>${join(OUT, 'launchd.log')}</string>
<key>StandardErrorPath</key><string>${join(OUT, 'launchd.log')}</string>
</dict></plist>
`;
  mkdirSync(OUT, { recursive: true });
  mkdirSync(join(homedir(), 'Library/LaunchAgents'), { recursive: true });
  spawnSync('launchctl', ['unload', PLIST]);
  writeFileSync(PLIST, plist);
  const r = spawnSync('launchctl', ['load', PLIST], { encoding: 'utf8' });
  console.log(r.status === 0 ? `Scheduled: every weekday at 09:00 (${PLIST}). Stop with npm run scan -- --uninstall.` : `launchctl load failed: ${r.stderr}`);
}

function uninstall() {
  if (!existsSync(PLIST)) return console.log('No schedule installed.');
  spawnSync('launchctl', ['unload', PLIST]);
  unlinkSync(PLIST);
  console.log('Schedule removed.');
}
