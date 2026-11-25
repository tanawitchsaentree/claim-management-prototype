/**
 * version-announce.mjs - tells Jira about a published prototype version, so dev,
 * QA and BA find it in the ticket they already work in (any timezone, no
 * meeting). Adds two things to the Jira ticket:
 *   1. a Web link "Prototype vN · Final" (Jira remote link, stable globalId,
 *      so re-running updates it instead of adding a second one);
 *   2. a comment: what vN shows, who agreed, what changed since the previous
 *      version (AC by AC from the Compare pictures), and the rule
 *      "dev builds from this link only".
 *
 *   node scripts/version-announce.mjs BMPCC-22666 2           # preview only (default)
 *   node scripts/version-announce.mjs BMPCC-22666 2 --send    # really post to Jira
 *
 * Posting is outward-facing (everyone on the ticket is notified): run --send
 * only after the designer has read the preview.
 */
import { execFileSync } from 'child_process';
import { readFileSync, existsSync } from 'fs';
import { homedir } from 'os';
import { join } from 'path';

const JIRA = 'https://jmp.allianz.net';
const SITE = 'https://tanawitchsaentree.github.io/claim-management-prototype/';
const [key, n] = [process.argv[2]?.toUpperCase(), Number(process.argv[3])];
const send = process.argv.includes('--send');
const reg = JSON.parse(readFileSync('public/workspace/versions.json', 'utf8'));
const v = reg.versions.find(x => x.ticket === key && x.version === n);
if (!v) {
  console.error(`version-announce: no ${key} v${n}`);
  process.exit(1);
}
if (!v.published && send) {
  console.error(`version-announce: ${key} v${n} is not published yet (node scripts/version-build.mjs ${key} ${n} --publish)`);
  process.exit(1);
}
const url = `${SITE}${v.path}`;
const prev = reg.versions.filter(x => x.ticket === key && x.version < n).sort((a, b) => b.version - a.version)[0];

/** AC-by-AC change list from the picture fingerprints (Compare tab data). */
function acChanges() {
  if (!prev) return null;
  const load = set => {
    const f = join('public/workspace/shots', key, set, 'shots.json');
    return existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')).acs : null;
  };
  const a = load(`v${prev.version}`);
  const b = load(`v${n}`);
  if (!a || !b) return null;
  const out = [];
  for (const s of b) {
    const o = a.find(x => x.ac === s.ac);
    if (!o) out.push(`${s.ac}: new in v${n}`);
    else if (o.flags?.length || s.flags?.length) out.push(`${s.ac}: check by eye (one version could not open it directly)`);
    else if (o.md5 !== s.md5) out.push(`${s.ac}: changed`);
  }
  for (const o of a) if (!b.find(x => x.ac === o.ac)) out.push(`${o.ac}: removed in v${n}`);
  return out;
}

const changes = acChanges();

/** Design notes as the ticket file was at this version (schema v2.8). */
function notesAtVersion() {
  try {
    const git = (...a) => execFileSync('git', a, { encoding: 'utf8' });
    const index = JSON.parse(git('show', `${v.commit}:public/tickets/index.json`)).tickets;
    const entry = index.find(t => t.id.toUpperCase() === key);
    return entry ? (JSON.parse(git('show', `${v.commit}:public/tickets/${entry.file}`)).designNotes ?? []) : [];
  } catch {
    return [];
  }
}
const notes = notesAtVersion();
const notesBlock = kind => {
  const list = notes.filter(n => n.kind === kind);
  const label = { assumed: 'Assumed (the ticket is unclear here)', added: 'Added (not asked for in the ticket)', open: 'Open questions' }[kind];
  return list.length
    ? `\n${label}:\n${list.map(n => `* ${n.id} ${n.text}${n.askWho ? ` (ask ${n.askWho})` : ''} [${n.status === 'waiting' ? 'waiting for your decision' : n.status}${n.decidedBy ? ` by ${n.decidedBy}` : ''}]`).join('\n')}`
    : '';
};
const merged = reg.proposals.filter(p => v.includes.includes(p.id));
const remoteLink = {
  globalId: `proto-version:${key}:v${n}`,
  object: {
    url,
    title: `Prototype v${n} · ${v.status}`,
    summary: v.summary,
    icon: { url16x16: `${SITE}favicon.ico`, title: 'Prototype' }
  }
};
const comment = [
  `*Prototype v${n} · ${v.status}* ${v.decidedBy ? `(agreed by ${v.decidedBy})` : ''}`,
  `[Open v${n}|${url}] · this link never changes.`,
  '',
  v.summary,
  merged.length ? `\nTaken in this version:\n${merged.map(p => `* ${p.id}: ${p.title}`).join('\n')}` : '',
  notesBlock('assumed'),
  notesBlock('added'),
  notesBlock('open'),
  changes ? `\nWhat looks different from v${prev.version}, AC by AC:\n${changes.length ? changes.map(c => `* ${c}`).join('\n') : '* nothing visible'}` : '',
  '',
  v.status === 'Final'
    ? `Dev builds from v${n} only. The working copy (main prototype link) changes daily and is not a reference.`
    : `This version is ${v.status}, not Final yet: please do not start building from it.`
]
  .join('\n')
  .replace(/\n{3,}/g, '\n\n')
  .trim();

console.log(`── Jira ${key}: web link ──\n${JSON.stringify(remoteLink, null, 2)}\n`);
console.log(`── Jira ${key}: comment ──\n${comment}\n`);
if (!send) {
  console.log('Preview only. Add --send to post to Jira.');
  process.exit(0);
}

const token = readFileSync(join(homedir(), '.jira_pat'), 'utf8').trim();
const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', Accept: 'application/json' };
const r1 = await fetch(`${JIRA}/rest/api/2/issue/${key}/remotelink`, { method: 'POST', headers, body: JSON.stringify(remoteLink) });
const r2 = await fetch(`${JIRA}/rest/api/2/issue/${key}/comment`, { method: 'POST', headers, body: JSON.stringify({ body: comment }) });
console.log(`web link: ${r1.status}, comment: ${r2.status}`);
if (!r1.ok || !r2.ok) process.exit(1);
