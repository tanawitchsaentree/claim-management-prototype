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

// One source for the site path: the production base href the deploy builds with (angular.json).
const SITE = JSON.parse(readFileSync('angular.json', 'utf8')).projects['claim-management'].architect.build.configurations.production.baseHref;

const DIST = 'dist/claim-management/browser';
const commit = execSync('git rev-parse --short HEAD', { encoding: 'utf8' }).trim();
const when = new Date().toLocaleString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Bangkok' }).replace(/\//g, '-').replace(',', '');

// Only the facts: the app's own Working copy stamp (shared/components/working-copy-stamp) shows them.
// A second, injected pill was tried first and sat next to it saying the same thing (2026-12-11).
const stamp = `<script>/* main link build, scripts/stamp-main.mjs */ window.__PROTO_BUILD__ = ${JSON.stringify({ commit, when })};</script>`;

// Why (2026-12-11, found on the second report "the link jumps to the main page"): GitHub Pages serves ONLY
// the root 404.html for an address that is not a real file. A frozen link with a page on the end, like
// /v/bmpcc-22350-v1/dashboard, has no file, so GitHub gave the MAIN build, which then opened the main
// prototype. The frozen folder's own 404.html is never used. This script, first in the root 404.html,
// sees the address is inside a frozen folder (v/ or ideas/), loads that folder's own index.html and
// shows it under the same address, so its router opens the page asked for. Nothing in the frozen build changes.
// A stopgap: it uses a synchronous request and document.write (browsers warn) and the page still answers 404.
// The clean fix is a copy of each frozen index.html at deploy time for the known routes, or a redirect page per folder.
// If the frozen file does not look right the script does nothing, so `npm run verify:live` opens a
// frozen link with a page on the end for every published version and fails if it lands on main.
const sitePattern = SITE.replace(/[.*+?^${}()|[\]\\\/]/g, '\\$&');
const handOver = `<script>/* frozen link with a page on the end, scripts/stamp-main.mjs */
(function () {
  // /v/<name> with no slash: add the slash, the folder's own index.html is there.
  var bare = location.pathname.match(/^(${sitePattern}(?:v|ideas)\\/[^\\/]+)$/);
  if (bare) { location.replace(bare[1] + '/' + location.search + location.hash); return; }
  var m = location.pathname.match(/^(${sitePattern}(?:v|ideas)\\/[^\\/]+\\/)(.+)$/);
  // A path that ends in a file name (.js, .css, .png ...) is a missing file, not a page: leave the 404.
  if (!m || /\\.[A-Za-z0-9]+$/.test(m[2])) return;
  try {
    var x = new XMLHttpRequest();
    x.open('GET', m[1] + 'index.html', false);
    x.send();
    if (x.status !== 200 || !/<base\\s[^>]*href=["']?/.test(x.responseText) || x.responseText.indexOf(m[1]) < 0) return;
    document.open();
    // Older frozen builds still carry the "Main link, working copy" stamp: hide it, a frozen link has its own.
    document.write(x.responseText.replace('<head>', function () { return '<head><style>app-working-copy-stamp{display:none!important}</style>'; }));
    document.close();
  } catch (e) {}
})();
</script>`;

let n = 0;
for (const f of ['index.html', '404.html']) {
  const p = join(DIST, f);
  if (!existsSync(p)) continue;
  const html = readFileSync(p, 'utf8');
  if (html.includes('scripts/stamp-main.mjs')) continue;
  writeFileSync(p, html.replace('<head>', () => `<head>\n${f === '404.html' ? handOver + '\n' : ''}${stamp}`));
  n++;
}
if (!n) { console.error('[stamp-main] no index.html in dist: build first.'); process.exit(1); }
console.log(`[stamp-main] main link stamped: ${when} · ${commit}`);
