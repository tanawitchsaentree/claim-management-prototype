#!/usr/bin/env node
/**
 * npm run where -- <word>: every screen the word could mean, in this prototype AND in Loom.
 *
 * Why (2026-12-11): "หน้า compare พัง" was fixed on the prototype's /workspace Compare tab while
 * the designer meant Loom's Compare page. Every check passed; the target was wrong. Before
 * touching a screen named by one word, run this: one hit = go; several = name them back
 * (with a screenshot) and confirm which one, unless the message already says.
 *
 * Looks at: route paths (src/app/**\/*.routes.ts, app.routes.ts), tab and heading labels in
 * templates, Loom pages (console/src/app/screens/*.ts and the titles in content.ts).
 * Loom is found at $LOOM_DIR or ../../loom from this repo.
 */
import { execSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

const word = process.argv.slice(2).join(' ').trim();
if (!word) {
  console.error('Usage: npm run where -- <word>   (for example: npm run where -- compare)');
  process.exit(1);
}
const re = new RegExp(word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
const hits = [];

// 1. Prototype routes.
const routeFiles = execSync('git ls-files "src/app/*.routes.ts" "src/app/**/*.routes.ts"', { encoding: 'utf8' })
  .split('\n')
  .filter(Boolean);
for (const f of routeFiles) {
  const text = readFileSync(f, 'utf8');
  for (const m of text.matchAll(/path:\s*'([^']*)'[\s\S]{0,300}?(?:import\('([^']+)'\)|redirectTo:\s*'([^']*)')/g)) {
    const [, path, target, redirect] = m;
    if (re.test(path) || (target && re.test(target))) {
      const dir = target ? dirname(join(dirname(f), target)) : null;
      hits.push({ app: 'Prototype', what: `route /${path}`, where: redirect ? `redirects to /${redirect}` : target ? join(dirname(f), target) : f, dir });
    }
  }
}

// 2. Prototype tabs and headings (visible labels, not every word in a template).
// The DEV banners name every step as a shortcut; nobody means them by a page name.
const templates = execSync('git ls-files "src/app/**/*.html"', { encoding: 'utf8' })
  .split('\n')
  .filter(f => f && !/dev-(helper-)?banner/.test(f));
for (const f of templates) {
  const text = readFileSync(f, 'utf8');
  const labels = [
    ...text.matchAll(/<h[1-3][^>]*>([^<{]+)</g),
    ...text.matchAll(/label:\s*'([^']+)'/g),
    ...text.matchAll(/role="tab"[^>]*>\s*([^<{]+)/g),
    ...text.matchAll(/@case \('([^']+)'\)/g)
  ].map(m => m[1].trim());
  const found = [...new Set(labels.filter(l => re.test(l)))];
  // A label inside a route's own folder is that route's screen, not another place.
  if (found.length && !hits.some(h => h.dir && f.startsWith(h.dir + '/'))) {
    hits.push({ app: 'Prototype', what: `"${found.slice(0, 3).join('", "')}"`, where: f });
  }
}

// 3. Loom pages.
const loom = resolve(process.env.LOOM_DIR ?? join(process.cwd(), '..', '..', 'loom'));
const screens = join(loom, 'console/src/app/screens');
if (existsSync(screens)) {
  for (const f of readdirSync(screens).filter(n => n.endsWith('.ts'))) {
    if (re.test(f)) hits.push({ app: 'Loom', what: `page ${f.replace('.ts', '')}`, where: join('loom/console/src/app/screens', f) });
  }
  const content = join(loom, 'console/src/app/content.ts');
  if (existsSync(content)) {
    for (const m of readFileSync(content, 'utf8').matchAll(/^\s{2}(\w+): \{\s*\n\s*title: '([^']+)'/gm)) {
      if (re.test(m[2]) && !hits.some(h => h.app === 'Loom' && h.what === `page ${m[1]}`)) {
        hits.push({ app: 'Loom', what: `"${m[2]}" (${m[1]})`, where: 'loom/console/src/app/content.ts' });
      }
    }
  }
} else {
  console.log(`(Loom not found at ${loom}; set LOOM_DIR to include it)`);
}

if (!hits.length) {
  console.log(`No screen matches "${word}". Ask which screen is meant, with a screenshot.`);
  process.exit(0);
}
const apps = new Set(hits.map(h => h.app));
console.log(`"${word}" could mean ${hits.length} place${hits.length === 1 ? '' : 's'}${apps.size > 1 ? ', in BOTH the prototype and Loom' : ''}:`);
for (const h of hits) console.log(`  ${h.app.padEnd(9)} ${h.what}  ->  ${h.where}`);
console.log(
  hits.length === 1
    ? 'One match: go.'
    : 'More than one: unless the message says which, name them back and confirm before editing.'
);
