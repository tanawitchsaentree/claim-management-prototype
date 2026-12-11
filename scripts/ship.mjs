#!/usr/bin/env node
/**
 * npm run ship - the whole way to the team, the same every time (there is no CI: the @allianz packages
 * live on Nexus, which GitHub's runners cannot reach, see CONTRIBUTING.md).
 *
 *   1. the tree is committed (deploy-guard), the commit gate passes
 *   2. every saved version and every open idea that has no link yet is published (version-build.mjs),
 *      and the "published" marks it writes are committed
 *   3. main goes to origin
 *   4. the main link is built, stamped ("Main · ..."), deployed and checked (npm run deploy, verify:live),
 *      last, so its workspace page already knows every new link
 *   5. the links, each saying what it is, are printed to paste to the team (npm run links)
 *
 * Stops at the first step that fails and says which. Every step leaves this machine except 1 and 5.
 *   npm run ship                 everything
 *   npm run ship -- --no-ideas   main and saved versions only
 */
import { execSync, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const noIdeas = process.argv.includes('--no-ideas');
const step = (name, cmd, args) => {
  console.log(`\n── ${name} ──`);
  const r = spawnSync(cmd, args, { stdio: 'inherit', shell: false });
  if (r.status !== 0) { console.log(`\nship stopped at: ${name}. Nothing after it ran.`); process.exit(1); }
};
const sh = c => { try { return execSync(c, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch { return ''; } };

step('1. everything committed', 'node', ['scripts/deploy-guard.mjs']);
step('1. commit gate', 'npm', ['run', '--silent', 'pre-commit']);
sh('git fetch -q origin gh-pages');
const live = new Set(sh('git ls-tree -r --name-only origin/gh-pages').split('\n').filter(f => f.endsWith('/index.html')).map(f => f.replace(/index\.html$/, '')));
const data = JSON.parse(readFileSync('public/workspace/versions.json', 'utf8'));
const todo = [
  ...data.versions.filter(v => !live.has(v.path)).map(v => [`${v.ticket} v${v.version}`, [v.ticket, String(v.version)]]),
  ...(noIdeas ? [] : data.proposals.filter(p => p.status === 'open' && !live.has(p.ideasPath)).map(p => [`${p.id}`, [p.id]]))
];
if (!todo.length) console.log('\n── 2. versions and ideas: all already have a link ──');
for (const [label, args] of todo) step(`2. publish ${label}`, 'node', ['scripts/version-build.mjs', ...args, '--publish']);
if (sh('git status --porcelain')) {
  step('2. commit the published marks', 'git', ['add', 'public/workspace']);
  step('2. commit the published marks', 'git', ['commit', '-q', '-m', `chore: published links (${todo.map(t => t[0]).join(', ')}), marked by version-build. Pre-build: not UI.`]);
}
step('3. main to origin', 'git', ['push', 'origin', 'main']);
step('4. main link (build, stamp, deploy, verify)', 'npm', ['run', '--silent', 'deploy']);

console.log('\n── 5. links for the team ──\n');
spawnSync('node', ['scripts/links.mjs'], { stdio: 'inherit' });
