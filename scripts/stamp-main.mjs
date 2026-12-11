#!/usr/bin/env node
/**
 * stamp-main.mjs - the main link says it is the main link.
 *
 * Why (2026-12-11): saved versions and ideas carried a stamp (scripts/version-build.mjs) but the main
 * link carried none, so a screenshot or a link in a chat could not say which one it was. Runs in
 * `npm run deploy` after the build: puts the same kind of stamp, bottom left, into index.html and
 * 404.html of dist: "Main · latest, changes with every update · updated <date> · <commit>", with links
 * to the ticket's workspace page and to all versions. × hides it for the session (for screenshots).
 */
import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const DIST = 'dist/claim-management/browser';
const BASE = '/claim-management-prototype/';
const commit = execSync('git rev-parse --short HEAD', { encoding: 'utf8' }).trim();
const when = new Date().toLocaleString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Bangkok' }).replace(/\//g, '-').replace(',', '');

const stamp = `<script>/* main link stamp, scripts/stamp-main.mjs */
(function () {
  var M = ${JSON.stringify({ commit, when })}, ROOT = '${BASE}';
  window.addEventListener('load', function () {
    if (sessionStorage.getItem('proto-stamp-hidden')) return;
    var el = document.createElement('div');
    el.id = 'proto-version-stamp';
    el.setAttribute('role', 'note');
    el.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:2147483647;display:flex;gap:8px;align-items:center;' +
      'padding:6px 10px;border-radius:999px;background:#1b1f24;color:#fff;font:600 12px/1.4 -apple-system,Segoe UI,Arial,sans-serif;' +
      'box-shadow:0 2px 8px rgba(0,0,0,.25)';
    var t = new URLSearchParams(location.search).get('pt') || '';
    el.innerHTML = '<span>Main · latest, changes with every update · ' + M.when + ' · ' + M.commit + '</span>' +
      '<a style="color:#9ec5ff" href="' + ROOT + 'workspace' + (t ? '?t=' + t : '') + '">All versions</a>' +
      '<button type="button" aria-label="Hide" style="all:unset;cursor:pointer;opacity:.6;padding:0 2px">×</button>';
    el.querySelector('button').onclick = function () { sessionStorage.setItem('proto-stamp-hidden', '1'); el.remove(); };
    document.body.appendChild(el);
  });
})();
</script>`;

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
