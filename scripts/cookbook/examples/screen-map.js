// Screen map template: the Commercial Claims app shell and who owns what on a claim page.
// Runs inside use_figma; idempotent. Builds on the Start here page:
//   - two page-type thumbnails (claim page with the left menu; full-width page with hideSidebar)
//   - a greyscale claim page with only TWO zones: 1 the page (team of the open menu item), 2 the
//     side panel tools. Everything left grey is the app shell. Kept to two on purpose: 13 zones in
//     four colours was unreadable (user review 27-11-2026).
//   - beside it three short lists (page by menu item, side panel tools, shell parts), then the table of
//     production versus the team Figma file and the prototype
// Facts (read 27-11-2026 by the prototype session): CWB lc-underwriter-workbench branch
// integration/commercial-claims (workbench-fe header, sidebar-navigation, sidepanel) and
// foundation-helm application-shell-config preprod/dev/test. Team per repo = master deck
// domains (17-09-2025). The CHAMP shell (claim tabs, no left menu) is Retail.
const MENU = [ // preprod sidebar order and casing: label, team, ours
  ['Claim overview', 'Rangers, Ninja', true, 'claims-management'],
  ['Policy overview', 'Avenue', false, 'promise-manager'],
  ['Sections', 'Rangers', true, 'claims-management'],
  ['Parties', 'Pearl', false, 'involved-party-management'],
  ['Financial', 'Avatar, Titans', false, 'finance-service (4 sub-pages)'],
  ['Limits & Deductibles', 'Titans', false, 'finance-service policy-financial'],
  ['Recoveries', 'Opal', false, 'recovery'],
  ['Provider Management', 'Nova', false, 'instruction-management'],
  ['Risk Analysis and Investigation', 'Nova', false, 'fraud-management'],
  ['Litigation', 'Nova', false, 'litigation-manager'],
];
const TOOLS = [['Tasks', 'Avengers', 'wc-tm-sidebar'], ['Notes', 'Diamond', 'wc-notes-management-mfe'], ['Activity log', 'Diamond', 'wc-activity-log-mfe'], ['Documents', 'Diamond', 'mfe-fnd-product']];
const SHELL = [ // shell up close: layer in the skeleton, part, what production does, source
  ['Banner', 'Banner and alerts', 'System messages across the top of every page', 'foundation-helm banner config'],
  ['Header brand', 'Logo and app title', 'Commercial Claims on preprod; Claims VIA on dev, test and demo', 'header-config applicationTitle'],
  ['Header links', 'Task Manager, Approvals', 'Links out to two other apps: Task Manager (Avengers) and Approvals (finance)', 'shell-config header: /tm, /finance-approval-mfe'],
  ['Header search', 'Quick search', 'Search across claims. Owner not confirmed', 'wc-quick-search'],
  ['Header actions', 'Header actions', 'Notifications, important links, app switcher, user', 'header library, appLauncher config'],
  ['Toolbar', 'Toolbar row', 'The page may put its own actions here; collaborators and the side panel button sit on the right', 'nx-toolbar outlet'],
  ['Menu frame', 'Left menu', '325 wide, collapses to 64, collapse button only. Each item comes from its MFE’s navigation.json', 'sidebar-navigation'],
  ['Panel icons', 'Side panel icons', 'Four icons that open the side panel tools', 'shell-config sidePanel'],
  ['Chat assistant', 'Chat assistant', 'Floating button inside the page. Owner not confirmed', 'ava-assistant'],
];
const DIFFS = [ // what production does, and where the team Figma file or the prototype differ
  ['Header links', 'Task Manager, Approvals', 'Figma adds Administration (only a route in production, not a link)'],
  ['App title', 'Commercial Claims (preprod); Claims VIA on dev, test, demo', 'Figma and prototype: Commercial Claims'],
  ['Right side panel', 'Tasks, Notes, Activity log, Documents', 'Figma and prototype add Claim info and Quick actions (5 icons)'],
  ['Menu footer', 'Collapse button only', 'Figma adds a settings gear'],
  ['Menu width', '325, collapsed 64', 'Prototype 288, collapsed 56'],
  ['Menu labels', 'Limits & Deductibles, Provider Management, Risk Analysis and Investigation', 'Prototype: Limits and Deductibles, Provider management, Risk analysis and investigation'],
  ['Menu icons', 'Claim overview product-stock-data-graph, then one icon per item', 'Prototype shows each item with the next item’s icon (bug)'],
  ['Extra menu items', 'None', 'Prototype adds Dashboard and New Claim on top'],
  ['Chat assistant', 'Floating button inside the page (ava-assistant)', 'Figma shows an AI icon in the header'],
  ['Pages without the left menu', 'FNOL, Task Manager, search results, portfolio, skeleton claim tracker (hideSidebar)', 'Not drawn in Figma'],
];
const NOTES = [
  { type: 'Decision', title: 'The shell is CWB, owned by Diamond', body: 'Commercial Claims runs in the CWB workbench app shell. The CHAMP shell with claim tabs and no left menu is Retail: never use it as a reference.' },
  { type: 'Do', title: 'Copy the shell from production', body: 'The team Figma file and the prototype differ from production in ten places (table above). Draw the shell as production has it and spend design time on the page.' },
  { type: 'Do', title: 'Map another screen', body: 'Duplicate the map, put the screen in place of the skeleton and move the two zones. Anything not in a zone is shell.' },
];

for (const s of ['Regular', 'Bold', 'SemiBold']) await figma.loadFontAsync({ family: 'Allianz Neo', style: s });
const kit = figma.root.children.find((p) => p.name === '🛠 Doc kit'); await kit.loadAsync();
const set = (name) => kit.findOne((n) => n.type === 'COMPONENT_SET' && n.name === name);
const ZONE = set('Doc/Zone'), NOTE = set('Doc/Note');
const K = { white: '721338e17e2099ccc4bc543a63e0636368dd606f', g025: '29ec02d5ef8b480988098b226899390a6ec62507', g050: '4c5813cb3fbd5f12f4b302fac3324c7457a48503', g200: '8acaf42937cea1756062cae691cd58eb32cca67c', g350: '625784790a9a97a576c7dcd5fc2875e1f912ba1d', g500: '49b96d2f6324e1ab1d780715046fa847b32a61c4' };
const SC = {}; const st = async (k) => (SC[k] ||= await figma.importStyleByKeyAsync(K[k])).id;
const TS = Object.fromEntries((await figma.getLocalTextStylesAsync()).map((s) => [s.name, s]));
const T = async (c, style, paint = 'g500', w) => { const t = figma.createText(); t.textStyleId = TS[style].id; t.characters = c; t.fillStyleId = await st(paint); if (w) { t.resize(w, t.height); t.textAutoResize = 'HEIGHT'; } return t; };
const box = (dir, p = {}) => { const f = figma.createAutoLayout(dir, p); f.fills = []; return f; };
const pk = (n, s) => Object.keys(n.componentProperties).find((k) => k.split('#')[0] === s);
const line = async (node, side) => { node.strokes = [{ type: 'SOLID', color: { r: 0, g: 0, b: 0 } }]; node.strokeStyleId = await st('g200'); for (const s of ['Top', 'Left', 'Right', 'Bottom']) node['stroke' + s + 'Weight'] = s === side ? 1 : 0; };
const blk = async (name, parent, x, y, w, h, fill) => { const b = figma.createFrame(); b.name = name; parent.appendChild(b); b.x = x; b.y = y; b.resize(w, h); if (fill) b.fillStyleId = await st(fill); else b.fills = []; return b; };
const dot = async (parent, x, y, d, fill, name) => { const c = figma.createEllipse(); parent.appendChild(c); c.resize(d, d); c.x = x; c.y = y; c.fillStyleId = await st(fill); if (name) c.name = name; return c; };

const page = figma.root.children.find((p) => p.name === '📕 Cookbook · Start here'); await figma.setCurrentPageAsync(page);
const prev = page.children.find((n) => n.name === 'Screen map · Claim page' || n.name === 'Screen map · Commercial Claims shell'); const keep = prev ? { x: prev.x, y: prev.y } : null;
for (const o of page.children.filter((n) => /^Screen map/.test(n.name))) o.remove();

// 1. skeleton of a claim page, greys only, production sizes (menu 325, toolbar under the header)
const W = 1440, H = 900, BN = 32, HD = 60, TB = 48, SB = 325, SP = 360, TOP = BN + HD + TB;
const sk = figma.createFrame(); sk.name = 'Screen map / Claim page skeleton'; sk.resize(W, H); sk.fillStyleId = await st('white'); sk.cornerRadius = 8; sk.clipsContent = true;
sk.strokes = [{ type: 'SOLID', color: { r: 0, g: 0, b: 0 } }]; sk.strokeStyleId = await st('g200'); sk.strokeWeight = 1;
const ban = await blk('Banner', sk, 0, 0, W, BN, 'g050'); const bt = await T('Banner and alerts', 'Doc/Caption', 'g350'); ban.appendChild(bt); bt.x = 16; bt.y = (BN - bt.height) / 2;
const hd = await blk('Header', sk, 0, BN, W, HD, 'white'); await line(hd, 'Bottom');
const hb = await blk('Header brand', hd, 0, 0, 300, HD, null); await dot(hb, 24, 16, 28, 'g200'); const tt = await T('Commercial Claims', 'Doc/Body strong', 'g500'); hb.appendChild(tt); tt.x = 64; tt.y = (HD - tt.height) / 2;
const hl = await blk('Header links', hd, 300, 0, 240, HD, null); let lx = 16; for (const l of ['Task Manager', 'Approvals']) { const t = await T(l, 'Doc/Body', 'g500'); hl.appendChild(t); t.x = lx; t.y = (HD - t.height) / 2; lx += t.width + 32; }
const hs = await blk('Header search', hd, W - 560, 12, 320, 36, 'g025'); hs.cornerRadius = 4; const sx = await T('Search', 'Doc/Caption', 'g350'); hs.appendChild(sx); sx.x = 12; sx.y = (36 - sx.height) / 2;
const ha = await blk('Header actions', hd, W - 216, 0, 200, HD, null); for (let i = 0; i < 4; i++) await dot(ha, 8 + i * 48, 16, 28, i === 3 ? 'g200' : 'g050');
const tb = await blk('Toolbar', sk, 0, BN + HD, W, TB, 'g025'); await line(tb, 'Bottom'); const tbt = await T('Toolbar', 'Doc/Caption', 'g350'); tb.appendChild(tbt); tbt.x = SB + 32; tbt.y = (TB - tbt.height) / 2;
const mf = await blk('Menu frame', sk, 0, TOP, SB, H - TOP, 'g025'); await line(mf, 'Right');
for (let i = 0; i < MENU.length; i++) {
  const it = await blk(`Menu ${i + 1}`, mf, 8, 16 + i * 48, SB - 16, 44, i === 0 ? 'white' : null); it.cornerRadius = 4;
  await dot(it, 12, 12, 20, 'g200');
  const t = await T(MENU[i][0], i === 0 ? 'Doc/Body strong' : 'Doc/Body', 'g500'); it.appendChild(t); t.x = 44; t.y = (44 - t.height) / 2;
  if (MENU[i][0] === 'Financial') { const ch = await T('›', 'Doc/Body', 'g350'); it.appendChild(ch); ch.x = SB - 48; ch.y = (44 - ch.height) / 2; }
}
await dot(mf, SB - 44, mf.height - 44, 24, 'g200', 'Collapse');
const pc = await blk('Page content', sk, SB + 32, TOP + 32, W - SB - SP - 64, H - TOP - 64, null);
const pt = await T('Claim overview', 'Doc/Title', 'g500'); pc.appendChild(pt);
const cw = pc.width, half = (cw - 16) / 2, ch = pc.height;
for (const [n, x, y, w, h] of [['General information', 0, 64, cw, 160], ['Tasks', 0, 240, half, ch - 240], ['Recent activities', half + 16, 240, half, ch - 240]]) {
  const c = await blk(n, pc, x, y, w, h, 'g025'); c.cornerRadius = 4; const t = await T(n, 'Doc/Caption', 'g350'); c.appendChild(t); t.x = 16; t.y = 14; }
const chat = await dot(sk, W - SP - 72, H - 72, 48, 'g200', 'Chat assistant');
const side = await blk('Side panel', sk, W - SP, TOP, SP, H - TOP, 'white'); await line(side, 'Left');
const pi = await blk('Panel icons', side, 0, 0, 56, side.height, 'g025'); for (let i = 0; i < 4; i++) await dot(pi, 14, 20 + i * 44, 28, i === 0 ? 'g350' : 'g200');
const pcn = await blk('Panel content', side, 56, 0, SP - 56, side.height, null); const tk = await T('Tasks', 'Doc/Heading', 'g500'); pcn.appendChild(tk); tk.x = 24; tk.y = 24;
for (let i = 0; i < 4; i++) { const l = figma.createRectangle(); pcn.appendChild(l); l.resize(SP - 104 - (i % 2) * 60, 10); l.x = 24; l.y = 72 + i * 22; l.cornerRadius = 5; l.fillStyleId = await st('g050'); }

// 2. page-type thumbnails, drawn at the same proportions as the skeleton
async function thumb(name, withMenu) {
  const f = figma.createFrame(); f.name = name; f.resize(480, 300); f.fillStyleId = await st('white'); f.cornerRadius = 6; f.clipsContent = true;
  f.strokes = [{ type: 'SOLID', color: { r: 0, g: 0, b: 0 } }]; f.strokeStyleId = await st('g200'); f.strokeWeight = 1;
  const k = 480 / W, top = Math.round(TOP * k);
  await blk('Header', f, 0, 0, 480, Math.round((BN + HD) * k), 'g050'); await blk('Toolbar', f, 0, Math.round((BN + HD) * k), 480, Math.round(TB * k), 'g025');
  const mw = withMenu ? Math.round(SB * k) : 0; if (withMenu) await blk('Menu', f, 0, top, mw, 300 - top, 'g025');
  const pw = Math.round(56 * k); await blk('Side panel icons', f, 480 - pw, top, pw, 300 - top, 'g025');
  const c = await blk('Content', f, mw + 12, top + 12, 480 - mw - pw - 24, 300 - top - 24, 'g050'); c.cornerRadius = 4;
  const lab = async (txt, x, y) => { const t = await T(txt, 'Doc/Caption', 'g350'); f.appendChild(t); t.x = x; t.y = y; };
  await lab('Header and toolbar', 12, 8); if (withMenu) await lab('Menu', 12, top + 12); await lab('Page', mw + 24, top + 24);
  return f;
}

// 3. the board
const board = box('VERTICAL', { name: 'Screen map · Commercial Claims shell', itemSpacing: 56, paddingLeft: 80, paddingRight: 80, paddingTop: 64, paddingBottom: 80 }); board.fillStyleId = await st('white'); board.cornerRadius = 8;
const head = box('VERTICAL', { name: 'Header', itemSpacing: 12 }); board.appendChild(head);
head.appendChild(await T('SCREEN MAP', 'Doc/Label', 'g350'));
head.appendChild(await T('Commercial Claims shell: who owns what', 'Doc/Title'));
head.appendChild(await T('Every claim page has three owners. The page in the middle belongs to the team of the open menu item. The side panel tools belong to other teams. Everything else is the app shell: the same on every page, owned by Diamond.', 'Doc/Lead', 'g500', 1120));
head.appendChild(await T('Sources: CWB lc-underwriter-workbench, branch integration/commercial-claims (workbench-fe) and foundation-helm application-shell-config preprod, dev and test, read 27-11-2026; team per repo from the Commercial Claims master deck, 17-09-2025.', 'Doc/Caption', 'g350', 1120));
// page types
const types = box('VERTICAL', { name: 'Page types', itemSpacing: 24 }); board.appendChild(types); types.appendChild(await T('Two page types', 'Doc/Heading', 'g500'));
const trow = box('HORIZONTAL', { name: 'Types', itemSpacing: 64 }); types.appendChild(trow);
for (const [nm, menuOn, used] of [['Claim page', true, 'Claim overview, Sections, Parties, Financial and every other left menu item.'], ['Full-width page', false, 'FNOL, Task Manager, search results, claims portfolio, skeleton claim tracker (hideSidebar). The header, toolbar and side panel stay.']]) {
  const c = box('VERTICAL', { name: nm, itemSpacing: 12 }); trow.appendChild(c); c.appendChild(await thumb(nm, menuOn)); c.appendChild(await T(nm, 'Doc/Body strong', 'g500')); c.appendChild(await T(used, 'Doc/Body', 'g500', 480));
}
// the map: two zones only, everything else stays grey (= shell)
const mapT = box('VERTICAL', { name: 'Claim page map', itemSpacing: 24 }); board.appendChild(mapT); mapT.appendChild(await T('Who owns what on a claim page', 'Doc/Heading', 'g500'));
const row = box('HORIZONTAL', { name: 'Map and owners', itemSpacing: 80 }); mapT.appendChild(row);
const canvas = figma.createFrame(); canvas.name = 'Screen'; canvas.fills = []; canvas.clipsContent = false; row.appendChild(canvas);
const shot = sk.clone(); canvas.appendChild(shot); shot.x = 16; shot.y = 16; canvas.resize(W + 32, H + 32);
const o = shot.absoluteBoundingBox;
const zone = (owner, n, parent) => { const z = ZONE.children.find((v) => v.name === 'Owner=' + owner).createInstance(); parent.appendChild(z); z.setProperties({ [pk(z, 'Number')]: n }); return z; };
for (const [t, owner, n] of [['Page content', 'Claims', '1'], ['Panel content', 'Other team', '2']]) {
  const bb = shot.findOne((x) => x.name === t).absoluteBoundingBox; const z = zone(owner, n, canvas); z.name = 'Zone ' + n + ' · ' + t;
  z.x = bb.x - o.x + 16 + 4; z.y = bb.y - o.y + 16 + 4; z.resize(bb.width - 8, bb.height - 8); }
const col = box('VERTICAL', { name: 'Owners', itemSpacing: 56 }); row.appendChild(col);
const CW = [232, 150, 250, 72]; const CWT = CW.reduce((a, b) => a + b, 0) + 16 * (CW.length - 1);
const trow2 = async (parent, cells, styles, paints) => { const r = box('HORIZONTAL', { name: 'Row ' + cells[0], itemSpacing: 16, paddingTop: 10, paddingBottom: 10 }); parent.appendChild(r); await line(r, 'Bottom');
  for (let i = 0; i < cells.length; i++) r.appendChild(await T(cells[i], styles[i], paints[i], CW[i])); };
const group = async (name, swatch, title, sentence, headCells, rows) => {
  const g = box('VERTICAL', { name, itemSpacing: 0 }); col.appendChild(g);
  const hr = box('HORIZONTAL', { name: 'Title', itemSpacing: 16, counterAxisAlignItems: 'CENTER', paddingBottom: 8 }); g.appendChild(hr);
  hr.appendChild(swatch); hr.appendChild(await T(title, 'Doc/Heading', 'g500'));
  const s = await T(sentence, 'Doc/Body', 'g500', CWT); g.appendChild(s);
  const gap = figma.createFrame(); gap.fills = []; gap.resize(10, 16); g.appendChild(gap);
  if (!headCells.length) { gap.remove(); return; }
  await trow2(g, headCells, headCells.map(() => 'Doc/Label'), headCells.map(() => 'g350'));
  for (const r of rows) await trow2(g, r.cells, r.styles, ['g500', 'g500', 'g350', 'g350']);
};
const sw = async (owner, n) => { const f = figma.createFrame(); f.name = 'Swatch'; f.fills = []; f.clipsContent = false; f.resize(48, 32);
  if (owner) { const z = zone(owner, n, f); z.x = 8; z.y = 8; z.resize(40, 24); }
  else { const r = figma.createRectangle(); f.appendChild(r); r.x = 8; r.y = 8; r.resize(40, 24); r.cornerRadius = 4; r.fillStyleId = await st('g025');
    r.strokes = [{ type: 'SOLID', color: { r: 0, g: 0, b: 0 } }]; r.strokeStyleId = await st('g200'); r.strokeWeight = 1; }
  return f; };
await group('1 The page', await sw('Claims', '1'), 'The page', 'Changes with the left menu: the team of the open item owns the page. Here Claim overview is open, which is ours.',
  ['MENU ITEM', 'TEAM', 'REPO', 'WE'], MENU.map(([l, t, ours, repo]) => ({ cells: [l, ours ? t + ' (us)' : t, repo, ours ? 'Design' : 'Review'], styles: ours ? ['Doc/Body strong', 'Doc/Body strong', 'Doc/Caption', 'Doc/Body strong'] : ['Doc/Body', 'Doc/Body', 'Doc/Caption', 'Doc/Body'] })));
await group('2 Side panel tools', await sw('Other team', '2'), 'Side panel tools', 'Open beside every claim page. Other teams build them; we design around them.',
  ['TOOL', 'TEAM', 'REPO', 'WE'], TOOLS.map(([l, t, repo]) => ({ cells: [l, t, repo, 'Context'], styles: ['Doc/Body', 'Doc/Body', 'Doc/Caption', 'Doc/Body'] })));
await group('The shell', await sw(null), 'The shell', 'Everything left grey: Diamond, the same on every page. We copy it from production and never redraw it. Part by part below.', [], []);
col.appendChild(await T('Not confirmed yet: who owns quick search and the floating chat assistant. Teams are the master deck domains of 17-09-2025.', 'Doc/Caption', 'g350', CWT));
// the shell up close: same skeleton, shell parts marked in one grey only, no colour
const upT = box('VERTICAL', { name: 'Shell up close', itemSpacing: 24 }); board.appendChild(upT); upT.appendChild(await T('The shell, part by part', 'Doc/Heading', 'g500'));
const up = box('HORIZONTAL', { name: 'Map and parts', itemSpacing: 80 }); upT.appendChild(up);
const c2 = figma.createFrame(); c2.name = 'Screen'; c2.fills = []; c2.clipsContent = false; up.appendChild(c2);
const shot2 = sk.clone(); c2.appendChild(shot2); shot2.x = 16; shot2.y = 16; c2.resize(W + 32, H + 32); const o2 = shot2.absoluteBoundingBox;
for (let i = 0; i < SHELL.length; i++) { const bb = shot2.findOne((x) => x.name === SHELL[i][0]).absoluteBoundingBox; const z = zone('Not confirmed', String(i + 1), c2); z.name = 'Shell ' + (i + 1) + ' · ' + SHELL[i][1];
  z.x = bb.x - o2.x + 16 + 4; z.y = bb.y - o2.y + 16 + 4; z.resize(Math.max(bb.width - 8, 16), Math.max(bb.height - 8, 16)); }
const sl = box('VERTICAL', { name: 'Shell parts', itemSpacing: 0 }); up.appendChild(sl);
const SW = [32, 168, 300, 204];
const srow = async (cells, styles, paints) => { const r = box('HORIZONTAL', { name: 'Row ' + cells[1], itemSpacing: 16, paddingTop: 10, paddingBottom: 10 }); sl.appendChild(r); await line(r, 'Bottom');
  for (let i = 0; i < cells.length; i++) r.appendChild(await T(cells[i], styles[i], paints[i], SW[i])); };
await srow(['#', 'PART', 'WHAT PRODUCTION DOES', 'SOURCE'], ['Doc/Label', 'Doc/Label', 'Doc/Label', 'Doc/Label'], ['g350', 'g350', 'g350', 'g350']);
for (let i = 0; i < SHELL.length; i++) await srow([String(i + 1), SHELL[i][1], SHELL[i][2], SHELL[i][3]], ['Doc/Body strong', 'Doc/Body strong', 'Doc/Body', 'Doc/Caption'], ['g500', 'g500', 'g500', 'g350']);
// production versus Figma and the prototype
const diff = box('VERTICAL', { name: 'Production versus Figma and prototype', itemSpacing: 0 }); board.appendChild(diff);
diff.appendChild(await T('Production versus the team Figma file and the prototype', 'Doc/Heading', 'g500')); diff.itemSpacing = 0;
// three columns, production and the copy side by side at the same width
const mk = async (h, a, b, c) => { const r = box('HORIZONTAL', { name: h ? 'Head' : 'Row ' + a, itemSpacing: 32, paddingTop: 12, paddingBottom: 12 }); diff.appendChild(r); await line(r, 'Bottom');
  r.appendChild(await T(a, h ? 'Doc/Label' : 'Doc/Body strong', h ? 'g350' : 'g500', 240)); r.appendChild(await T(b, h ? 'Doc/Label' : 'Doc/Body', h ? 'g350' : 'g500', 520)); r.appendChild(await T(c, h ? 'Doc/Label' : 'Doc/Body', 'g350', 520)); };
await mk(true, 'PART', 'PRODUCTION (FOLLOW THIS)', 'TEAM FIGMA FILE OR PROTOTYPE');
for (const [a, b, c] of DIFFS) await mk(false, a, b, c);
// read this first
const nr = box('HORIZONTAL', { name: 'Read this first', itemSpacing: 24, layoutWrap: 'WRAP', counterAxisSpacing: 24 }); board.appendChild(nr);
for (const n of NOTES) { const i = NOTE.children.find((v) => v.name === 'Type=' + n.type).createInstance(); i.setProperties({ [pk(i, 'Title')]: n.title, [pk(i, 'Body')]: n.body }); nr.appendChild(i); }
nr.resize(row.width, nr.height);
page.appendChild(board); if (keep) { board.x = keep.x; board.y = keep.y; } else { board.x = 0; board.y = 3105; }
page.appendChild(sk); sk.x = board.x - W - 400; sk.y = board.y;
return { board: board.id, skeleton: sk.id };
