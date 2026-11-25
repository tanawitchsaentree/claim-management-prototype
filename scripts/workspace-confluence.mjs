/**
 * workspace-confluence.mjs - the BA-facing overview as a Confluence page
 * (inside the company login, so Jira data is fine there): per PI, one row per
 * feature (epic) with its design ticket, the agreed prototype version and its
 * link, the feature state, build progress and proposals waiting. Plus the
 * three kinds of link and the one rule, at the top.
 *
 *   node scripts/workspace-confluence.mjs                      # preview: review/confluence-preview.html
 *   node scripts/workspace-confluence.mjs --pi "PI 2026.5 CM"  # another PI
 *   node scripts/workspace-confluence.mjs --send --parent <pageId>   # create the page
 *   node scripts/workspace-confluence.mjs --send --page <pageId>     # update it (next runs)
 *
 * Same rules as the workspace page (role, design an epic follows, feature
 * state); keep them in step with features/workspace/workspace-data.service.ts.
 * Sending is outward-facing: only after the designer read the preview.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs';
import { homedir } from 'os';
import { join } from 'path';

const CONF = 'https://cmp.allianz.net';
const SPACE = 'BMPC';
const SITE = 'https://tanawitchsaentree.github.io/claim-management-prototype/';
const arg = f => (process.argv.includes(f) ? process.argv[process.argv.indexOf(f) + 1] : null);
const send = process.argv.includes('--send');

const data = JSON.parse(readFileSync('public/workspace/data.json', 'utf8'));
if (!existsSync('public/workspace/jira.json')) {
  console.error('No Jira snapshot. Run npm run workspace:sync first.');
  process.exit(1);
}
const jira = JSON.parse(readFileSync('public/workspace/jira.json', 'utf8'));
const issues = new Map(jira.issues.map(i => [i.key, i]));
const isTicket = i => !['Epic', 'Sub-Task', 'Portfolio Epic'].includes(i.type);
const role = k => (data.repo[k]?.prototype || /\b(UX\s*\/\s*UI|UI\s*\/\s*UX|Figma)\b/i.test(issues.get(k)?.title ?? '') ? 'design' : 'build');
const current = k => {
  const vs = data.versions.filter(v => v.ticket === k).sort((a, b) => b.version - a.version);
  return vs.find(v => v.status === 'Final') ?? vs.find(v => v.status === 'Presented') ?? null;
};
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const jiraMacro = k => `<ac:structured-macro ac:name="jira"><ac:parameter ac:name="key">${esc(k)}</ac:parameter></ac:structured-macro>`;
const status = (colour, text) =>
  `<ac:structured-macro ac:name="status"><ac:parameter ac:name="colour">${colour}</ac:parameter><ac:parameter ac:name="title">${esc(text)}</ac:parameter></ac:structured-macro>`;

// PI: --pi, else the one with most tickets in an active sprint.
const piCount = new Map();
for (const i of issues.values()) if (isTicket(i) && i.sprints.some(s => s.state === 'ACTIVE')) i.pis.forEach(p => piCount.set(p, (piCount.get(p) ?? 0) + 1));
const pi = arg('--pi') ?? [...piCount.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
const tickets = [...issues.values()].filter(i => isTicket(i) && i.pis.includes(pi));

const byEpic = new Map();
for (const t of tickets) {
  const e = t.epic ?? '(no epic)';
  byEpic.set(e, [...(byEpic.get(e) ?? []), t]);
}
const rows = [];
for (const [epic, list] of byEpic) {
  const designs = [...issues.values()].filter(i => i.epic === epic && isTicket(i) && role(i.key) === 'design');
  const withProto = designs.filter(d => data.repo[d.key]?.prototype);
  if (!withProto.length) continue; // features with no prototype: nothing to refer to here
  const d = [...withProto].sort((a, b) => (current(b.key) ? 1 : 0) - (current(a.key) ? 1 : 0))[0];
  const v = current(d.key);
  const builds = list.filter(t => role(t.key) === 'build');
  const started = builds.some(b => b.statusCategory !== 'new');
  const state = v ? status('Green', `Agreed v${v.version} ${v.status}`) : started ? status('Red', 'Dev started, design not agreed') : status('Yellow', 'No saved version');
  const open = data.proposals.filter(p => p.ticket === d.key && p.status === 'open').length;
  const dn = data.repo[d.key]?.prototype?.designNotes ?? [];
  const toDecide = dn.filter(n => n.kind !== 'added' && n.status === 'waiting');
  const added = dn.filter(n => n.kind === 'added').length;
  rows.push(`<tr>
<td><strong>${esc(issues.get(epic)?.title ?? epic)}</strong><br/>${epic.startsWith('(') ? '' : jiraMacro(epic)}</td>
<td>${jiraMacro(d.key)}</td>
<td>${v && v.published ? `<a href="${esc(SITE + v.path)}">v${v.version} ${esc(v.status)}</a>${v.decidedBy ? `<br/>agreed by ${esc(v.decidedBy)}` : ''}` : v ? `v${v.version} ${esc(v.status)} (not published)` : 'none'}</td>
<td>${state}</td>
<td>${toDecide.length ? `${toDecide.length} waiting: ${toDecide.map(n => esc(n.id)).join(', ')}` : '-'}${added ? `<br/>${added} added by design` : ''}</td>
<td>${builds.length ? `${builds.filter(b => b.statusCategory === 'done').length} of ${builds.length} done` : 'no build tickets'}</td>
<td>${open ? `${open} waiting` : '-'}</td>
</tr>`);
}

const body = `
<ac:structured-macro ac:name="info"><ac:rich-text-body>
<p><strong>Dev builds from the "Agreed version" link only.</strong> This page is generated from Jira and the prototype repo (${esc(new Date(jira.takenAt).toISOString().slice(0, 16).replace('T', ' '))}); do not edit by hand, comment instead.</p>
</ac:rich-text-body></ac:structured-macro>
<h2>Three kinds of prototype link</h2>
<ul>
<li><strong>Working copy</strong>: <a href="${SITE}">${SITE}</a>. The prototype as it is today. Changes every day. For looking and commenting, never the reference for dev.</li>
<li><strong>Ideas</strong>: one link per proposal (comments and ideas not decided yet). Taken ideas go into the next agreed version.</li>
<li><strong>Agreed version</strong>: one saved link per design ticket version (v1, v2, …). Never changes. Dev, QA and BA refer to this.</li>
</ul>
<h2>${esc(pi)}: features with a prototype</h2>
<table><tbody>
<tr><th>Feature (epic)</th><th>Design ticket</th><th>Agreed version</th><th>State</th><th>To decide</th><th>Build</th><th>Proposals</th></tr>
${rows.join('\n')}
</tbody></table>`;

mkdirSync('review', { recursive: true });
writeFileSync('review/confluence-preview.html', `<!doctype html><meta charset="utf-8"><title>Preview</title><body style="font:14px sans-serif;max-width:1100px;margin:24px auto">${body}</body>`);
console.log(`${pi}: ${rows.length} features with a prototype. Preview: review/confluence-preview.html`);
if (!send) {
  console.log('Preview only. Add --send --parent <pageId> (first time) or --send --page <pageId> to post.');
  process.exit(0);
}

const token = readFileSync(join(homedir(), '.confluence_pat'), 'utf8').trim();
const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', Accept: 'application/json' };
const title = `Prototype versions - ${pi}`;
const pageId = arg('--page');
let res;
if (pageId) {
  const cur = await (await fetch(`${CONF}/rest/api/content/${pageId}?expand=version`, { headers })).json();
  res = await fetch(`${CONF}/rest/api/content/${pageId}`, {
    method: 'PUT',
    headers,
    body: JSON.stringify({ type: 'page', title, version: { number: cur.version.number + 1 }, body: { storage: { value: body, representation: 'storage' } } })
  });
} else {
  const parent = arg('--parent');
  if (!parent) {
    console.error('--send needs --parent <pageId> (create) or --page <pageId> (update)');
    process.exit(1);
  }
  res = await fetch(`${CONF}/rest/api/content`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ type: 'page', title, space: { key: SPACE }, ancestors: [{ id: parent }], body: { storage: { value: body, representation: 'storage' } } })
  });
}
const out = await res.json();
console.log(res.ok ? `Confluence page ${out.id}: ${CONF}/pages/viewpage.action?pageId=${out.id}` : `Confluence ${res.status}: ${JSON.stringify(out).slice(0, 300)}`);
if (!res.ok) process.exit(1);
