/**
 * version-build.mjs - builds one frozen prototype version from its git tag (or
 * one proposal from its idea branch) and, with --publish, puts it on its own
 * link that later deploys never touch.
 *
 *   node scripts/version-build.mjs BMPCC-22666 1            # build only, prints where
 *   node scripts/version-build.mjs BMPCC-22666 1 --publish  # build + publish to v/<ticket>-v1/
 *   node scripts/version-build.mjs P-BMPCC-22666-1 --publish # idea branch -> ideas/p-bmpcc-22666-1/
 *
 * How:
 *   1. git worktree of the version's tag in ../.proto-builds/<slug> (the repo
 *      itself is untouched). node_modules: linked from this repo when the
 *      tag's package-lock.json is identical, else `npm ci` in the worktree
 *      (older versions keep their own library versions).
 *   2. ng build --configuration production with base href
 *      /claim-management-prototype/v/<slug>/.
 *   3. A small script is put at the top of index.html / 404.html:
 *      - every localStorage key gets a "v:<slug>:" prefix (the password
 *        key stays shared), so a frozen version never reads mock data left
 *        by the main link or another version;
 *      - a stamp, bottom left: "<ticket> · v<n> · <status>", a link to the
 *        workspace, and "newer version vN" when the main link's
 *        workspace/data.json lists one.
 *   4. jira.json is removed (company data, see workspace-sync.mjs), and
 *      every AC of the version is photographed (review-shots.mjs --from-dir)
 *      into public/workspace/shots/<KEY>/v<n>/ for the Compare tab.
 *   5. --publish: gh-pages --dest v/<slug> --add, then the registry marks the
 *      version published. Publishing is outward-facing: run it only when the
 *      designer asked for it.
 */
import { execFileSync } from 'child_process';
import { existsSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'fs';
import { join, resolve } from 'path';

// Target: a frozen version (KEY N) or a proposal's idea branch (P-KEY-n).
const isIdea = /^P-/i.test(process.argv[2] ?? '');
const publish = process.argv.includes('--publish');
const BASE = '/claim-management-prototype/';
const REG = 'public/workspace/versions.json';
const run = (cmd, args, opts = {}) => execFileSync(cmd, args, { stdio: 'inherit', ...opts });
const out = (cmd, args, opts = {}) => execFileSync(cmd, args, { encoding: 'utf8', ...opts }).trim();

const reg = JSON.parse(readFileSync(REG, 'utf8'));
let key, n, v, ref, slug, destPath, stampInfo;
if (isIdea) {
  v = reg.proposals.find(x => x.id.toUpperCase() === process.argv[2].toUpperCase());
  if (!v?.branch) {
    console.error(`version-build: no proposal ${process.argv[2]} with a branch in ${REG}`);
    process.exit(1);
  }
  key = v.ticket;
  ref = v.branch;
  destPath = v.ideasPath;
  slug = destPath.replace(/^ideas\//, '').replace(/\/$/, '');
  stampInfo = { ticket: key, label: `Idea ${v.id}`, status: 'not decided', newerCheck: false };
} else {
  key = process.argv[2]?.toUpperCase();
  n = Number(process.argv[3]);
  v = reg.versions.find(x => x.ticket === key && x.version === n);
  if (!v) {
    console.error(`version-build: no ${key} v${n} in ${REG}`);
    process.exit(1);
  }
  ref = v.tag;
  slug = `${key.toLowerCase()}-v${n}`;
  destPath = `v/${slug}/`;
  stampInfo = { ticket: key, label: `v${n}`, status: v.status, version: n, newerCheck: true };
}
const repo = resolve('.');
const tree = resolve('..', '.proto-builds', slug);
const dist = join(tree, 'dist', 'claim-management', 'browser');

// 1. worktree at the tag
if (existsSync(tree)) run('git', ['worktree', 'remove', '--force', tree]);
run('git', ['worktree', 'add', '--detach', tree, ref]);
const sameLock = out('git', ['show', `${ref}:package-lock.json`]) === readFileSync('package-lock.json', 'utf8').trim();
if (sameLock) symlinkSync(join(repo, 'node_modules'), join(tree, 'node_modules'), 'dir');
else run('npm', ['ci', '--no-audit', '--no-fund'], { cwd: tree });

// 2. build
const href = `${BASE}${destPath}`;
run('npx', ['ng', 'build', '--configuration', 'production', '--base-href', href], { cwd: tree });

// 3. storage prefix + stamp
const stamp = `<style>app-working-copy-stamp{display:none!important}</style>
<script>/* frozen prototype version, scripts/version-build.mjs */
(function () {
  var P = '${isIdea ? 'idea' : 'v'}:${slug}:', KEEP = { 'app:access-granted': 1 }, S = Storage.prototype;
  var g = S.getItem, s = S.setItem, r = S.removeItem, c = S.clear;
  function k(x) { return KEEP[x] ? x : P + x; }
  S.getItem = function (x) { return this === window.localStorage ? g.call(this, k(x)) : g.call(this, x); };
  S.setItem = function (x, y) { return this === window.localStorage ? s.call(this, k(x), y) : s.call(this, x, y); };
  S.removeItem = function (x) { return this === window.localStorage ? r.call(this, k(x)) : r.call(this, x); };
  S.clear = function () {
    if (this !== window.localStorage) return c.call(this);
    for (var i = this.length - 1; i >= 0; i--) { var n = this.key(i); if (n && n.indexOf(P) === 0) r.call(this, n); }
  };
  var V = ${JSON.stringify(stampInfo)};
  var ROOT = '${BASE}';
  window.addEventListener('load', function () {
    var el = document.createElement('div');
    el.id = 'proto-version-stamp';
    el.setAttribute('role', 'note');
    el.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:2147483647;display:flex;gap:8px;align-items:center;' +
      'padding:6px 10px;border-radius:999px;background:#1b1f24;color:#fff;font:600 12px/1.4 -apple-system,Segoe UI,Arial,sans-serif;' +
      'box-shadow:0 2px 8px rgba(0,0,0,.25)';
    el.innerHTML = '<span>' + V.ticket + ' · ' + V.label + ' · ' + V.status + (V.newerCheck ? ' · saved version, never changes' : ' · idea, not agreed') + '</span>' +
      '<a style="color:#9ec5ff" href="' + ROOT + 'workspace?t=' + V.ticket + '">Workspace</a>';
    document.body.appendChild(el);
    if (!V.newerCheck) return;
    fetch(ROOT + 'workspace/data.json', { cache: 'no-store' }).then(function (res) { return res.ok ? res.json() : null; }).then(function (d) {
      if (!d) return;
      var newer = d.versions.filter(function (x) { return x.ticket === V.ticket && x.version > V.version && (x.status === 'Final' || x.status === 'Presented'); });
      if (!newer.length) return;
      var top = newer.sort(function (a, b) { return b.version - a.version; })[0];
      var a = document.createElement('a');
      a.style.cssText = 'color:#ffd36b';
      a.href = ROOT + top.path;
      a.textContent = 'Newer: v' + top.version + ' (' + top.status + ')';
      el.appendChild(a);
    }).catch(function () {});
  });
})();
</script>`;
for (const f of ['index.html']) {
  const p = join(dist, f);
  writeFileSync(p, readFileSync(p, 'utf8').replace('<head>', `<head>\n${stamp}`));
}
writeFileSync(join(dist, '404.html'), readFileSync(join(dist, 'index.html'), 'utf8'));
rmSync(join(dist, 'workspace', 'jira.json'), { force: true });
console.log(`\n[version-build] ${key} ${stampInfo.label} built from ${ref} -> ${dist}`);

// 4b. pictures of every AC in this version, for the workspace Compare tab.
// Kept in the main repo (public/workspace/shots/<KEY>/v<n>/, git-ignored) so
// the working copy's deploy carries them. A flagged AC does not stop the build.
const shotsDir = join(repo, 'public', 'workspace', 'shots', key, isIdea ? v.id.toLowerCase() : `v${n}`);
try {
  run('node', ['scripts/review-shots.mjs', key, '--from-dir', dist, '--out', shotsDir], { env: { ...process.env, NO_OPEN: '1' } });
} catch {
  console.log('[version-build] some ACs were flagged in the pictures; see the list above.');
}

// 5. publish
if (publish) {
  run('npx', ['gh-pages', '-d', dist, '-b', 'gh-pages', '--dest', destPath.replace(/\/$/, ''), '--add', '-m', `Publish ${key} ${stampInfo.label}`]);
  v.published = true;
  writeFileSync(REG, JSON.stringify(reg, null, 1) + '\n');
  run('node', ['scripts/workspace-sync.mjs', '--offline']);
  console.log(`[version-build] published: ${BASE}${destPath}`);
} else {
  console.log('[version-build] not published (add --publish when the designer asks for it).');
}
