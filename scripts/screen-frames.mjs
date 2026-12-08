#!/usr/bin/env node
// Screen frames: what really surrounds every case of every ticket, read from the running prototype.
// A Figma screen, a review or a Loom board must start from this, never from another Kit screen
// (docs/lessons.md 2026-12-01: the BMPCC-22395 dashboard was drawn in the claim-page shell).
//
//   node scripts/screen-frames.mjs capture [KEY ...] [--base http://localhost:4200]
//       Opens every built AC (?pt=KEY&ac=AC on its route) and records its frame into
//       docs/ux/screen-frames.json: the page it lands on, the side menu (claim or global), the
//       active menu item, the right strip, the stepper step, the page heading, an open dialog,
//       the persona. Without --base it starts its own dev server on port 4321 and stops it after.
//   node scripts/screen-frames.mjs journeys KEY
//       Every flow of the ticket's Flow map (docs/ux/<key>.md), each step with the frame of the
//       case it names: where each flow starts and what frame every step is in.
//   node scripts/screen-frames.mjs check
//       Every screen in scripts/figma-doc/specs.json must say which case it draws
//       ("case": "KEY:AC-nn") and which frame it was drawn in ("shell": { "menu", "active" });
//       both must match the recorded frame. Exit 1 on any mismatch or missing case.
//
// Reads the prototype only. Writes only docs/ux/screen-frames.json.
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import http from 'node:http';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const OUT = path.join(ROOT, 'docs', 'ux', 'screen-frames.json');
const args = process.argv.slice(2);
const cmd = args[0];
const flag = (n) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : null; };
const keys = args.slice(1).filter((a, i, all) => !a.startsWith('--') && all[i - 1] !== '--base').map((k) => k.toUpperCase());

const readJson = (p, fallback) => { try { return JSON.parse(readFileSync(p, 'utf8')); } catch { return fallback; } };
const tickets = () => readJson(path.join(ROOT, 'public', 'tickets', 'index.json'), { tickets: [] }).tickets;
const ticketFile = (ref) => readJson(path.join(ROOT, 'public', 'tickets', ref.file), null);

// ---- capture

/** Runs in the page: the frame around what the person sees, from the DOM, nothing inferred. */
const READ_FRAME = () => {
  const txt = (el) => (el?.textContent ?? '').replace(/\s+/g, ' ').trim();
  const side = document.querySelector('app-sidebar .sidebar-nav');
  const items = side ? [...side.querySelectorAll('.nav-item__label')].map(txt) : [];
  const claimMenu = !!document.querySelector('app-sidebar .nav-group') || items.some((l) => /overview|sections|financial/i.test(l));
  const active = side?.querySelector('.nav-item--active .nav-item__label, .nav-item.nav-item--active .nav-item__label');
  const group = side?.querySelector('.nav-group--active .nav-item__label, .nav-group--active button');
  const dialog = [...document.querySelectorAll('[role="dialog"], .nx-modal, nx-modal-container, .cdk-overlay-pane')].find((d) => d.getBoundingClientRect().height > 40);
  const dialogTitle = dialog ? txt(dialog.querySelector('h1, h2, h3, [nxHeadline], .nx-modal__title')) : null;
  const main = document.querySelector('main.main-content') ?? document.querySelector('main');
  const h1 = main?.querySelector('h1');
  const steps = [...document.querySelectorAll('[aria-current="step"]')].map(txt);
  // The top bar's own menu (Dashboard, Task manager, ...) and which one is on.
  const topItems = [...document.querySelectorAll('.app-header__nav-item')];
  const topOn = topItems.find((a) => /active/.test(a.className) || a.getAttribute('aria-current') === 'page');
  // A column to the right of the main content (the dashboard's Register a new claim / General search).
  const mw = main?.getBoundingClientRect();
  const rightColumn = mw ? [...main.querySelectorAll('h2, h3')].filter((h) => h.getBoundingClientRect().left > mw.left + mw.width * 0.68).map(txt).filter(Boolean).slice(0, 6) : [];
  return {
    topMenu: topItems.map(txt).filter(Boolean),
    topActive: topOn ? txt(topOn) : null,
    rightColumn,
    path: location.pathname.replace(/^\/claim-management-prototype/, ''),
    header: !!document.querySelector('app-navbar, .app-header'),
    menu: !side ? 'none' : claimMenu ? 'claim' : 'global',
    menuItems: items,
    active: txt(active) || txt(group) || null,
    rightStrip: !!document.querySelector('app-claim-right-strip'),
    step: steps[0] ?? null,
    heading: txt(h1) || null,
    sections: main ? [...main.querySelectorAll('h2')].slice(0, 8).map(txt).filter(Boolean) : [],
    dialog: dialogTitle,
    persona: localStorage.getItem('dashboard:persona'),
  };
};

const up = (url) => new Promise((resolve) => { const r = http.get(url, (res) => { res.resume(); resolve(true); }); r.on('error', () => resolve(false)); r.setTimeout(1500, () => { r.destroy(); resolve(false); }); });

async function capture() {
  let base = flag('base');
  let server = null;
  if (!base) {
    base = 'http://localhost:4321';
    if (!(await up(base))) {
      console.log('starting the prototype on port 4321 (the first build takes a while)');
      server = spawn(path.join(ROOT, 'node_modules', '.bin', 'ng'), ['serve', '--port', '4321', '--host', '127.0.0.1'], { cwd: ROOT, stdio: 'ignore', env: { ...process.env, NG_CLI_ANALYTICS: 'false' } });
      for (let i = 0; i < 240 && !(await up(base)); i++) await new Promise((r) => setTimeout(r, 1000));
      if (!(await up(base))) { server.kill(); throw new Error('The prototype did not start on port 4321'); }
    }
  }
  const { chromium } = createRequire(path.join(ROOT, 'package.json'))('playwright');
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await ctx.addInitScript(() => localStorage.setItem('app:access-granted', '1'));
  const page = await ctx.newPage();
  const store = readJson(OUT, { _note: '', made: null, cases: {} });
  const refs = tickets().filter((t) => !keys.length || keys.includes(t.id.toUpperCase()));
  let n = 0;
  for (const ref of refs) {
    const t = ticketFile(ref);
    if (!t) continue;
    for (const ac of t.acceptanceCriteria ?? []) {
      const route = ac.howToTest?.route;
      if (ac.buildStatus === 'todo' || !route) continue;
      const r = route.startsWith('/') ? route : `/${route}`;
      const url = `${base}${r}${r.includes('?') ? '&' : '?'}pt=${encodeURIComponent(ref.id)}&ac=${encodeURIComponent(ac.id)}`;
      try {
        await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });
        await page.waitForTimeout(800);
        store.cases[`${ref.id}:${ac.id}`] = { route: r, ...(await page.evaluate(READ_FRAME)) };
        n++;
      } catch (e) {
        store.cases[`${ref.id}:${ac.id}`] = { route: r, error: String(e.message ?? e).split('\n')[0] };
      }
    }
    console.log(`${ref.id}: ${(t.acceptanceCriteria ?? []).filter((a) => a.buildStatus !== 'todo').length} cases`);
  }
  // A Kit screen that is not one ticket's case names its route ("route": "/claims/CLM-2024-001/overview").
  for (const sc of readJson(path.join(ROOT, 'scripts', 'figma-doc', 'specs.json'), { screens: [] }).screens ?? []) {
    if (!sc.route) continue;
    try {
      await page.goto(`${base}${sc.route}`, { waitUntil: 'networkidle', timeout: 30000 });
      await page.waitForTimeout(800);
      store.cases[`route:${sc.route}`] = { route: sc.route, ...(await page.evaluate(READ_FRAME)) };
      n++;
    } catch (e) { store.cases[`route:${sc.route}`] = { route: sc.route, error: String(e.message ?? e).split('\n')[0] }; }
  }
  await browser.close();
  server?.kill();
  store._note = 'Made by scripts/screen-frames.mjs capture from the running prototype. Do not edit by hand: run it again.';
  store.made = new Date().toISOString();
  store.cases = Object.fromEntries(Object.entries(store.cases).sort(([a], [b]) => a.localeCompare(b)));
  writeFileSync(OUT, JSON.stringify(store, null, 1) + '\n');
  console.log(`OK ${n} cases recorded -> ${path.relative(ROOT, OUT)}`);
}

// ---- journeys (Flow map: subgraph = flow, nodes name their AC)

function flowMap(key) {
  const md = (() => { try { return readFileSync(path.join(ROOT, 'docs', 'ux', `${key.toLowerCase()}.md`), 'utf8'); } catch { return ''; } })();
  const block = /```mermaid\s*\n([\s\S]*?)```/.exec(md)?.[1];
  if (!block) return null;
  const flows = [];
  let cur = { id: '(big picture)', title: 'Big picture', nodes: [] };
  flows.push(cur);
  for (const raw of block.split('\n')) {
    const line = raw.replace(/%%.*$/, '').trim();
    const sg = /^subgraph\s+(\w+)\s*\[(.*)\]/.exec(line);
    if (sg) { cur = { id: sg[1], title: sg[2], nodes: [] }; flows.push(cur); continue; }
    if (line === 'end') { cur = flows[0]; continue; }
    for (const m of line.matchAll(/(\w+)\s*(\(\[|\[|\{)([^\]\}]*?)(\]\)|\]|\})/g)) cur.nodes.push({ id: m[1], text: m[3], acs: m[3].match(/AC-\d+/g) ?? [] });
  }
  return flows;
}

function journeys(key) {
  const flows = flowMap(key);
  const frames = readJson(OUT, { cases: {} }).cases;
  if (!flows) { console.log(`${key}: no Flow map in docs/ux/${key.toLowerCase()}.md`); return; }
  const show = (f) => (f ? f.error ? `NOT OPENED (${f.error})` : `${f.path} · side menu ${f.menu}${f.active ? ` (${f.active})` : ''}${f.topActive ? ` · top ${f.topActive}` : ''}${f.rightColumn?.length ? ' · right column' : ''}${f.rightStrip ? ' · right strip' : ''}${f.step ? ` · step ${f.step}` : ''}${f.dialog ? ` · dialog "${f.dialog}"` : ''}${f.heading ? ` · "${f.heading}"` : ''}` : 'no frame recorded: run capture');
  for (const fl of flows) {
    if (!fl.nodes.length) continue;
    console.log(`\n${fl.id} ${fl.title}`);
    let entry = null;
    for (const n of fl.nodes) {
      const ac = n.acs[0];
      const f = ac ? frames[`${key}:${ac}`] : null;
      if (f && !entry) entry = f;
      console.log(`  ${n.id.padEnd(6)} ${n.text.slice(0, 60).padEnd(60)} ${ac ? `${ac} -> ${show(f)}` : '(no case named)'}`);
    }
    console.log(`  entry: ${entry ? show(entry) : 'no step names a case, so where this flow starts is not known'}`);
  }
}

// ---- check Figma screens against the recorded frames

function check() {
  const specs = readJson(path.join(ROOT, 'scripts', 'figma-doc', 'specs.json'), { screens: [] });
  const frames = readJson(OUT, { cases: {} }).cases;
  const bad = [];
  for (const s of specs.screens ?? []) {
    const key = s.case ?? (s.route ? `route:${s.route}` : null);
    if (!key) { bad.push(`${s.name}: no "case" (KEY:AC-nn) or "route" saying which page of the prototype it draws`); continue; }
    const f = frames[key];
    if (!f) { bad.push(`${s.name}: ${key} has no recorded frame (run capture)`); continue; }
    if (!s.shell) { bad.push(`${s.name}: no "shell" saying which menu it was drawn with`); continue; }
    const real = `${key} (${f.path}): side menu ${f.menu}${f.active ? ` with "${f.active}" on` : ''}${f.topActive ? `, top menu "${f.topActive}"` : ''}${f.rightColumn?.length ? `, right column ${f.rightColumn.join(' / ')}` : ''}`;
    if (s.shell.menu !== f.menu) bad.push(`${s.name}: drawn with side menu ${s.shell.menu}, but the real page is ${real}`);
    else if ((s.shell.active ?? null) !== (f.active ?? null)) bad.push(`${s.name}: active side menu item "${s.shell.active}", but the real page is ${real}`);
  }
  if (bad.length) { console.log(`FAIL ${bad.length} screen frame problem(s):\n- ${bad.join('\n- ')}`); process.exit(1); }
  console.log(`OK ${specs.screens?.length ?? 0} screens match their prototype frame`);
}

if (cmd === 'capture') await capture();
else if (cmd === 'journeys') journeys(keys[0] ?? '');
else if (cmd === 'check') check();
else { console.log('usage: capture [KEY ...] [--base URL] | journeys KEY | check'); process.exit(2); }
