/**
 * proto-version.mjs - the only writer of public/workspace/versions.json.
 * Works like git for the team's prototype: a proposal is a branch waiting to
 * merge, a version is a tag that never moves.
 *
 *   npm run proto:version -- list [KEY]
 *   npm run proto:version -- propose KEY "What changes" --source "Comment by X, 24-11"
 *   npm run proto:version -- merge P-KEY-1            (accepted: goes into the next version)
 *   npm run proto:version -- reject P-KEY-1 --reason "Not in scope"
 *   npm run proto:version -- freeze KEY --summary "What this version shows" [--status Draft|Presented|Final] [--decided-by "BA name"] [--commit SHA]
 *   npm run proto:version -- set KEY 2 Final --decided-by "BA name"
 *
 * Rules (docs/ux/prototype-versions.md):
 *   - freeze creates an annotated git tag proto/KEY/vN on the commit and
 *     records it; the tag is the proof of what vN looked like.
 *   - Final needs --decided-by (the BA who agreed, decision D1).
 *   - When a newer version of a ticket becomes Presented or Final, older
 *     Presented/Final versions become Superseded. Nothing is ever deleted.
 *   - Merged proposals are listed in the next frozen version ("includes").
 * After every change the workspace data is rebuilt (offline, no Jira call).
 */
import { execFileSync } from 'child_process';
import { readFileSync, writeFileSync } from 'fs';

const FILE = 'public/workspace/versions.json';
const STATUSES = ['Draft', 'Presented', 'Final', 'Superseded'];
const git = (...a) => execFileSync('git', a, { encoding: 'utf8' }).trim();

const [cmd, ...rest] = process.argv.slice(2);
const flags = {};
const pos = [];
for (let i = 0; i < rest.length; i++) {
  if (rest[i].startsWith('--')) flags[rest[i].slice(2)] = rest[++i];
  else pos.push(rest[i]);
}
const fail = msg => {
  console.error(`proto:version: ${msg}`);
  process.exit(1);
};
const reg = JSON.parse(readFileSync(FILE, 'utf8'));
const save = () => {
  writeFileSync(FILE, JSON.stringify(reg, null, 1) + '\n');
  execFileSync('node', ['scripts/workspace-sync.mjs', '--offline'], { stdio: 'inherit' });
};
const today = () => new Date().toISOString();
const keyOf = k => (k ?? '').toUpperCase();
const slug = (key, n) => `${key.toLowerCase()}-v${n}`;

function supersedeOlder(key, n) {
  for (const v of reg.versions) {
    if (v.ticket === key && v.version < n && (v.status === 'Presented' || v.status === 'Final')) {
      v.status = 'Superseded';
      v.supersededBy = n;
    }
  }
}

switch (cmd) {
  case 'list': {
    const key = keyOf(pos[0]);
    const vs = reg.versions.filter(v => !key || v.ticket === key);
    const ps = reg.proposals.filter(p => !key || p.ticket === key);
    vs.forEach(v => console.log(`${v.ticket} v${v.version}  ${v.status.padEnd(10)} ${v.commit.slice(0, 8)}  ${v.summary}`));
    ps.forEach(p => console.log(`${p.id}  ${p.status.padEnd(8)} ${p.title}`));
    if (!vs.length && !ps.length) console.log('nothing recorded');
    break;
  }
  case 'propose': {
    const key = keyOf(pos[0]);
    if (!key || !pos[1]) fail('propose KEY "title" --source "..."');
    const n = reg.proposals.filter(p => p.ticket === key).length + 1;
    reg.proposals.push({
      id: `P-${key}-${n}`,
      ticket: key,
      title: pos[1],
      source: flags.source ?? null,
      status: 'open',
      createdAt: today(),
      decidedAt: null,
      decidedBy: null,
      reason: null,
      mergedInto: null
    });
    save();
    console.log(`proposal P-${key}-${n} opened`);
    break;
  }
  case 'merge':
  case 'reject': {
    const p = reg.proposals.find(x => x.id === pos[0]);
    if (!p) fail(`no proposal ${pos[0]}`);
    if (p.status !== 'open') fail(`${p.id} is already ${p.status}`);
    p.status = cmd === 'merge' ? 'merged' : 'rejected';
    p.decidedAt = today();
    p.decidedBy = flags['decided-by'] ?? null;
    p.reason = flags.reason ?? null;
    save();
    console.log(`${p.id} ${p.status}`);
    break;
  }
  case 'freeze': {
    const key = keyOf(pos[0]);
    if (!key || !flags.summary) fail('freeze KEY --summary "..."');
    const status = flags.status ?? 'Draft';
    if (!STATUSES.includes(status) || status === 'Superseded') fail(`status must be Draft, Presented or Final`);
    if (status === 'Final' && !flags['decided-by']) fail('Final needs --decided-by "BA name"');
    const commit = git('rev-parse', flags.commit ?? 'HEAD');
    const n = Math.max(0, ...reg.versions.filter(v => v.ticket === key).map(v => v.version)) + 1;
    const tag = `proto/${key}/v${n}`;
    git('tag', '-a', tag, commit, '-m', `${key} v${n} (${status}): ${flags.summary}`);
    const includes = reg.proposals.filter(p => p.ticket === key && p.status === 'merged' && p.mergedInto === null);
    includes.forEach(p => (p.mergedInto = n));
    if (status !== 'Draft') supersedeOlder(key, n);
    reg.versions.push({
      ticket: key,
      version: n,
      status,
      summary: flags.summary,
      commit,
      tag,
      date: git('show', '-s', '--format=%aI', commit),
      frozenAt: today(),
      decidedBy: flags['decided-by'] ?? null,
      path: `v/${slug(key, n)}/`,
      published: false,
      includes: includes.map(p => p.id),
      supersededBy: null
    });
    save();
    console.log(`${key} v${n} frozen at ${commit.slice(0, 8)} (tag ${tag}). Build + publish: node scripts/version-build.mjs ${key} ${n}`);
    break;
  }
  case 'set': {
    const key = keyOf(pos[0]);
    const v = reg.versions.find(x => x.ticket === key && x.version === Number(pos[1]));
    const status = pos[2];
    if (!v) fail(`no ${key} v${pos[1]}`);
    if (!STATUSES.includes(status)) fail(`status must be one of ${STATUSES.join(', ')}`);
    if (status === 'Final' && !flags['decided-by'] && !v.decidedBy) fail('Final needs --decided-by "BA name"');
    v.status = status;
    if (flags['decided-by']) v.decidedBy = flags['decided-by'];
    if (status === 'Presented' || status === 'Final') supersedeOlder(key, v.version);
    save();
    console.log(`${key} v${v.version} is now ${status}`);
    break;
  }
  default:
    fail('commands: list, propose, merge, reject, freeze, set');
}
