#!/usr/bin/env node
/**
 * stamp-main.mjs - the main link says it is the main link.
 *
 * Why (2026-12-11): saved versions and ideas carried a stamp (scripts/version-build.mjs) but the main
 * link carried none, so a screenshot or a link in a chat could not say which one it was. Runs in
 * `npm run deploy` after the build: writes when it was built and from which commit into index.html and
 * 404.html of dist (window.__PROTO_BUILD__); the app's Working copy stamp, bottom right, shows them:
 * "Main link, working copy · changes daily, not a reference for dev · updated <date> · <commit>".
 */
import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const DIST = 'dist/claim-management/browser';
const commit = execSync('git rev-parse --short HEAD', { encoding: 'utf8' }).trim();
const when = new Date().toLocaleString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Bangkok' }).replace(/\//g, '-').replace(',', '');

// Only the facts: the app's own Working copy stamp (shared/components/working-copy-stamp) shows them.
// A second, injected pill was tried first and sat next to it saying the same thing (2026-12-11).
const stamp = `<script>/* main link build, scripts/stamp-main.mjs */ window.__PROTO_BUILD__ = ${JSON.stringify({ commit, when })};</script>`;

let n = 0;
for (const f of ['index.html', '404.html']) {
  const p = join(DIST, f);
  if (!existsSync(p)) continue;
  const html = readFileSync(p, 'utf8');
  if (html.includes('scripts/stamp-main.mjs')) continue;
  writeFileSync(p, html.replace('<head>', `<head>\n${stamp}`));
  n++;
}
if (!n) { console.error('[stamp-main] no index.html in dist: build first.'); process.exit(1); }
console.log(`[stamp-main] main link stamped: ${when} · ${commit}`);
