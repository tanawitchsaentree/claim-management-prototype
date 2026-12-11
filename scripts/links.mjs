#!/usr/bin/env node
/**
 * npm run links - every prototype link for the team, each saying what it is, ready to paste.
 *
 * Why (2026-12-11): the designer sends links to the team and has to know which one is which: the main
 * link (changes with every update), a saved version (never changes; Presented / Final), or an idea (not
 * agreed). Reads public/workspace/versions.json and checks gh-pages (after a fetch), so a link that is
 * not published yet is listed as such instead of being handed out as a 404.
 *
 *   npm run links              all tickets
 *   npm run links -- BMPCC-22395   one ticket
 */
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const only = (process.argv[2] ?? '').toUpperCase();
const shared = JSON.parse(readFileSync('loom.project.json', 'utf8')).sharedLink.replace(/\/?$/, '/');
const data = JSON.parse(readFileSync('public/workspace/versions.json', 'utf8'));
const sh = c => { try { return execSync(c, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch { return ''; } };
sh('git fetch -q origin gh-pages');
const live = new Set(sh('git ls-tree -r --name-only origin/gh-pages').split('\n').filter(f => f.endsWith('/index.html')).map(f => f.replace(/index\.html$/, '')));
const deployed = sh('git log -1 --format=%cd --date=format:%d-%m-%Y origin/gh-pages').trim();
// The main deploy's commit message names the main commit it came from ("Deploy main <sha>", since
// 2026-12-11); older deploys did not, so they are counted by date.
const lastMain = sh("git log -1 --grep='^Deploy' --format='%s|%cI|%cd' --date=format:'%d-%m-%Y %H:%M' origin/gh-pages").trim().split('|');
const fromSha = lastMain[0]?.match(/^Deploy main ([0-9a-f]{7,})/)?.[1];
const behind = (fromSha ? sh(`git rev-list --count ${fromSha}..HEAD`) : sh(`git rev-list --count --since='${lastMain[1]}' HEAD`)).trim();
const mainAt = lastMain[2] || deployed;

const lines = [];
lines.push(`Main link (latest, changes with every update; last updated ${mainAt}):`);
lines.push(`  ${shared}`);
const tickets = [...new Set([...data.versions.map(v => v.ticket), ...data.proposals.map(p => p.ticket)])].filter(t => !only || t === only).sort();
for (const t of tickets) {
  lines.push('', t);
  for (const v of data.versions.filter(x => x.ticket === t).sort((a, b) => b.version - a.version)) {
    const on = live.has(v.path);
    const what = v.status === 'Final' ? 'agreed, build from this' : v.status === 'Presented' ? 'shown to the team, not agreed yet' : v.status === 'Superseded' ? 'replaced by a newer version' : v.status.toLowerCase();
    lines.push(`  v${v.version} · ${v.status} (${what}; never changes)${v.decidedBy ? ` · decided by ${v.decidedBy}` : ''}`);
    lines.push(`    ${on ? shared + v.path : 'not published yet'}`);
  }
  for (const p of data.proposals.filter(x => x.ticket === t && x.status === 'open')) {
    const on = live.has(p.ideasPath);
    lines.push(`  Idea ${p.id.replace(/^P-[A-Z]+-\d+-/, '')} · not agreed: ${p.title}`);
    lines.push(`    ${on ? shared + p.ideasPath : 'not published yet'}`);
  }
}
console.log(lines.join('\n'));
const unpublished = data.versions.filter(v => !live.has(v.path)).length + data.proposals.filter(p => p.status === 'open' && !live.has(p.ideasPath)).length;
console.error(`\n(${unpublished} not published${Number(behind) > 0 ? `; main is ${behind} commits ahead of the shared link: npm run ship updates it` : ''})`);
