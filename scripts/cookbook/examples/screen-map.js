// Screen map template: the Commercial Claims app shell, who owns each part, and what we do with it.
// Runs inside use_figma; idempotent. Builds on the Start here page:
//   - two page-type thumbnails (claim page with the left menu; full-width page with hideSidebar)
//   - a greyscale skeleton of the claim page and its zoned map (Doc/Zone) with owner lists (Doc/Owner row)
//   - a table of what production does versus the team Figma file and the prototype (Doc/Prop Row)
// Facts (read 27-11-2026 by the prototype session): CWB lc-underwriter-workbench branch
// integration/commercial-claims (workbench-fe projects header, sidebar-navigation, sidepanel) and
// foundation-helm application-shell-config values preprod/dev/test. Team per repo = master deck
// domains (17-09-2025). Not confirmed = grey. The CHAMP shell (claim tabs, no left menu) is Retail.
const MENU = [ // preprod sidebar order and casing: label, owner group, team, repo, what we do
  ['Claim overview', 'Claims', 'Rangers, Ninja (us)', 'claims-management', 'We design'],
  ['Policy overview', 'Other team', 'Avenue (policy data)', 'promise-manager', 'We review'],
  ['Sections', 'Claims', 'Rangers (us)', 'claims-management', 'We design'],
  ['Parties', 'Other team', 'Pearl', 'involved-party-management', 'We review'],
  ['Financial', 'Other team', 'Avatar, Titans', 'finance-service: Financial Overview, Payments, Reserves, Recovery bookings', 'We review'],
  ['Limits & Deductibles', 'Other team', 'Titans', 'finance-service policy-financial', 'We review'],
  ['Recoveries', 'Other team', 'Opal', 'recovery', 'We review'],
  ['Provider Management', 'Other team', 'Nova', 'instruction-management', 'We review'],
  ['Risk Analysis and Investigation', 'Other team', 'Nova (fraud owner tbd)', 'fraud-management', 'We review'],
  ['Litigation', 'Other team', 'Nova', 'litigation-manager', 'We review'],
];
const PARTS = [
  { n: 1, owner: 'Shell', target: 'Banner', part: 'Banner and alerts', who: 'Diamond (app shell)', src: 'foundation-helm banner and alert config', we: 'Context' },
  { n: 2, owner: 'Shell', target: 'Header brand', part: 'Logo and app title', who: 'Diamond (app shell)', src: 'header-config applicationTitle; preprod Commercial Claims, dev/test/demo Claims VIA', we: 'Context' },
  { n: 3, owner: 'Other team', target: 'Header links', part: 'Task Manager, Approvals', who: 'Avengers (tasks), Finance (approvals)', src: 'shell-config header[]: /tm, /finance-approval-mfe', we: 'Context' },
  { n: 4, owner: 'Not confirmed', target: 'Header search', part: 'Quick search', who: 'Not confirmed', src: 'wc-quick-search', we: 'Context' },
  { n: 5, owner: 'Shell', target: 'Header actions', part: 'Notifications, important links, app switcher, user', who: 'Diamond (app shell)', src: 'header library; important links from appLauncher config', we: 'Context' },
  { n: 6, owner: 'Shell', target: 'Toolbar', part: 'Toolbar row', who: 'Diamond (app shell); the page fills the toolbar outlet', src: 'nx-toolbar: toolbar router outlet, collab awareness, side panel button', we: 'Context' },
  { n: 7, owner: 'Shell', target: 'Menu frame', part: 'Left menu frame and collapse', who: 'Diamond (app shell)', src: 'sidebar-navigation, nx-sidebar 325 wide, collapses to 64', we: 'Context' },
  { n: 8, owner: 'Claims', target: ['Menu 1', 'Menu 3'], part: 'Our menu items', who: 'Rangers, Ninja (us)', src: 'navigation.json of claims-management MFEs', we: 'We design' },
  { n: 9, owner: 'Other team', target: ['Menu 2', 'Menu 4-10'], part: 'Other teams’ menu items', who: 'See the menu list', src: 'navigation.json of each team’s MFE', we: 'We review' },
  { n: 10, owner: 'Claims', target: 'Page content', part: 'Claim overview page', who: 'Rangers, Ninja (us)', src: 'claims-management, Claim overview MFE', we: 'We design' },
  { n: 11, owner: 'Shell', target: 'Panel icons', part: 'Side panel frame and icons', who: 'Diamond (app shell)', src: 'shell-config sidePanel[], vertical tab group', we: 'Context' },
  { n: 12, owner: 'Other team', target: 'Panel content', part: 'Tasks, notes, activity log, documents', who: 'Avengers (tasks); Diamond (notes, activity log, documents)', src: 'wc-tm-sidebar, wc-notes-management-mfe, wc-activity-log-mfe, mfe-fnd-product', we: 'Context' },
  { n: 13, owner: 'Not confirmed', target: 'Chat assistant', part: 'Chat assistant (floating)', who: 'Not confirmed', src: 'ava-assistant, mounted in main; roles claimhandlerRead and Write', we: 'Context' },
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
  { type: 'Do', title: 'A page joins the menu through its MFE', body: 'Each left menu item comes from its MFE’s navigation.json, listed in the shell config. The shell team owns the frame, the page team owns the item.' },
  { type: 'Do', title: 'Copy the shell from production', body: 'The team Figma file and the prototype differ from production in ten places (table below). Draw the shell as production has it.' },
  { type: 'Note', title: 'Not confirmed yet', body: 'Team per repo is the master deck domain list (17-09-2025). Quick search and chat assistant owners, the dashboard layout and the panel collapse arrow are unknown.' },
  { type: 'Do', title: 'Map another screen', body: 'Duplicate the map, put the screen in place of the skeleton, drag Doc/Zone over each part, and fill one Doc/Owner row per number.' },
];

for (const s of ['Regular', 'Bold', 'SemiBold']) await figma.loadFontAsync({ family: 'Allianz Neo', style: s });
const kit = figma.root.children.find((p) => p.name === '🛠 Doc kit'); await kit.loadAsync();
const set = (name) => kit.findOne((n) => n.type === 'COMPONENT_SET' && n.name === name);
const ZONE = set('Doc/Zone'), ROWC = set('Doc/Owner row'), NOTE = set('Doc/Note');
for (const s of [ZONE, ROWC]) for (const v of s.children) if (v.name === 'Owner=Platform') v.name = 'Owner=Not confirmed';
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
const tb = await blk('Toolbar', sk, 0, BN + HD, W, TB, 'g025'); await line(tb, 'Bottom'); const tbt = await T('Toolbar: page outlet, collab awareness, side panel button', 'Doc/Caption', 'g350'); tb.appendChild(tbt); tbt.x = SB + 32; tbt.y = (TB - tbt.height) / 2;
const mf = await blk('Menu frame', sk, 0, TOP, SB, H - TOP, 'g025'); await line(mf, 'Right');
for (let i = 0; i < MENU.length; i++) {
  const it = await blk(`Menu ${i + 1}`, mf, 8, 16 + i * 48, SB - 16, 44, i === 0 ? 'white' : null); it.cornerRadius = 4;
  await dot(it, 12, 12, 20, 'g200');
  const t = await T(MENU[i][0], i === 0 ? 'Doc/Body strong' : 'Doc/Body', 'g500'); it.appendChild(t); t.x = 44; t.y = (44 - t.height) / 2;
  if (MENU[i][0] === 'Financial') { const ch = await T('›', 'Doc/Body', 'g350'); it.appendChild(ch); ch.x = SB - 48; ch.y = (44 - ch.height) / 2; }
}
const m4 = mf.findOne((n) => n.name === 'Menu 4'); const m10 = mf.findOne((n) => n.name === 'Menu 10');
const grp = await blk('Menu 4-10', mf, 8, m4.y, SB - 16, m10.y + m10.height - m4.y, null); mf.insertChild(0, grp);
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
  return f;
}

// 3. the board
const board = box('VERTICAL', { name: 'Screen map · Commercial Claims shell', itemSpacing: 56, paddingLeft: 80, paddingRight: 80, paddingTop: 64, paddingBottom: 80 }); board.fillStyleId = await st('white'); board.cornerRadius = 8;
const head = box('VERTICAL', { name: 'Header', itemSpacing: 12 }); board.appendChild(head);
head.appendChild(await T('SCREEN MAP', 'Doc/Label', 'g350'));
head.appendChild(await T('Commercial Claims shell: who owns what', 'Doc/Title'));
head.appendChild(await T('The app shell every Commercial Claims page sits in, the team behind each part, and what we do with it. Blue is the app shell (Diamond), green is us, yellow is another Commercial team, grey is not confirmed yet.', 'Doc/Lead', 'g500', 1120));
head.appendChild(await T('Sources: CWB lc-underwriter-workbench, branch integration/commercial-claims (workbench-fe) and foundation-helm application-shell-config preprod, dev and test, read 27-11-2026; team per repo from the Commercial Claims master deck, 17-09-2025.', 'Doc/Caption', 'g350', 1120));
// page types
const types = box('VERTICAL', { name: 'Page types', itemSpacing: 24 }); board.appendChild(types); types.appendChild(await T('Two page types', 'Doc/Heading', 'g500'));
const trow = box('HORIZONTAL', { name: 'Types', itemSpacing: 64 }); types.appendChild(trow);
for (const [nm, menuOn, used] of [['Claim page', true, 'Claim overview, Sections, Parties, Financial and every other left menu item.'], ['Full-width page', false, 'FNOL, Task Manager, search results, claims portfolio, skeleton claim tracker (hideSidebar). The header, toolbar and side panel stay.']]) {
  const c = box('VERTICAL', { name: nm, itemSpacing: 12 }); trow.appendChild(c); c.appendChild(await thumb(nm, menuOn)); c.appendChild(await T(nm, 'Doc/Body strong', 'g500')); c.appendChild(await T(used, 'Doc/Body', 'g500', 480));
}
// the detailed map
const mapT = box('VERTICAL', { name: 'Claim page map', itemSpacing: 24 }); board.appendChild(mapT); mapT.appendChild(await T('Claim page, part by part', 'Doc/Heading', 'g500'));
const row = box('HORIZONTAL', { name: 'Map and owners', itemSpacing: 64 }); mapT.appendChild(row);
const canvas = figma.createFrame(); canvas.name = 'Screen'; canvas.fills = []; canvas.clipsContent = false; row.appendChild(canvas);
const shot = sk.clone(); canvas.appendChild(shot); shot.x = 16; shot.y = 16; canvas.resize(W + 32, H + 32);
const o = shot.absoluteBoundingBox;
for (const p of PARTS) for (const t of [].concat(p.target)) { const n = shot.findOne((x) => x.name === t); if (!n) continue; const bb = n.absoluteBoundingBox;
  const z = ZONE.children.find((v) => v.name === 'Owner=' + p.owner).createInstance(); canvas.appendChild(z);
  const pad = 4; z.x = bb.x - o.x + 16 + pad; z.y = bb.y - o.y + 16 + pad; z.resize(Math.max(bb.width - 2 * pad, 16), Math.max(bb.height - 2 * pad, 16));
  z.setProperties({ [pk(z, 'Number')]: String(p.n) }); z.name = `Zone ${p.n} · ${p.part}`; }
const col = box('VERTICAL', { name: 'Owners', itemSpacing: 40 }); row.appendChild(col);
const owner = async (g, n, part, who, src, we) => { const r = ROWC.children.find((v) => v.name === 'Owner=' + g).createInstance(); r.setProperties({ [pk(r, 'Number')]: n, [pk(r, 'Part')]: part, [pk(r, 'Owner')]: who, [pk(r, 'Source')]: src, [pk(r, 'We')]: we }); return r; };
const parts = box('VERTICAL', { name: 'Parts', itemSpacing: 0 }); col.appendChild(parts); parts.appendChild(await T('Parts of the page', 'Doc/Heading', 'g500'));
for (const p of PARTS) parts.appendChild(await owner(p.owner, String(p.n), p.part, p.who, p.src, p.we));
const menu = box('VERTICAL', { name: 'Left menu', itemSpacing: 0 }); col.appendChild(menu); menu.appendChild(await T('Left menu, item by item', 'Doc/Heading', 'g500'));
const L = 'ABCDEFGHIJ'; for (let i = 0; i < MENU.length; i++) { const [label, g, who, repo, we] = MENU[i]; menu.appendChild(await owner(g, L[i], label, who, repo, we)); }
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
