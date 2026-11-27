// Screen map template: who owns which part of a Commercial Claims screen, and what we do with it.
// Runs inside use_figma; idempotent. Builds a greyscale skeleton of the Commercial Claims app shell
// (CWB workbench-fe, Diamond team: banner, header, LEFT menu from each MFE's navigation.json,
// content, right side panel) and the board 'Screen map · Claim page' on the Start here page, using
// Doc/Zone and Doc/Owner row from the Doc kit. Facts: CWB lc-underwriter-workbench
// integration/commercial-claims and foundation-helm application-shell-config preprod (read
// 27-11-2026 by the prototype session); team per repo = master deck domains (17-09-2025).
// Not confirmed = grey. Correction 27-11: the CHAMP shell (claim tabs, no left menu) is Retail.
const MENU = [ // preprod sidebar order: label, owner group, team (master deck domain), repo, what we do
  ['Claim overview', 'Claims', 'Rangers, Ninja (us)', 'claims-management', 'We design'],
  ['Policy overview', 'Other team', 'Avenue (policy data)', 'promise-manager', 'We review'],
  ['Sections', 'Claims', 'Rangers (us)', 'claims-management', 'We design'],
  ['Parties', 'Other team', 'Pearl', 'involved-party-management', 'We review'],
  ['Financial', 'Other team', 'Avatar, Titans', 'finance-service: overview, payments, reserves, recovery bookings', 'We review'],
  ['Limits & Deductibles', 'Other team', 'Titans', 'finance-service policy-financial', 'We review'],
  ['Recoveries', 'Other team', 'Opal', 'recovery', 'We review'],
  ['Provider Management', 'Other team', 'Nova', 'instruction-management', 'We review'],
  ['Risk Analysis and Investigation', 'Other team', 'Nova (fraud owner tbd)', 'fraud-management', 'We review'],
  ['Litigation', 'Other team', 'Nova', 'litigation-manager', 'We review'],
];
const PARTS = [
  { n: 1, owner: 'Shell', target: 'Banner', part: 'Banner and alerts', who: 'Diamond (app shell)', src: 'foundation-helm banner and alert config', we: 'Context' },
  { n: 2, owner: 'Shell', target: 'Header title', part: 'Header and title', who: 'Diamond (app shell)', src: 'header-config.json, applicationTitle', we: 'Context' },
  { n: 3, owner: 'Other team', target: 'Header links', part: 'Task Manager, Approvals links', who: 'Avengers (tasks), Finance (approvals)', src: 'header-config links: /tm, finance-approval-mfe', we: 'Context' },
  { n: 4, owner: 'Not confirmed', target: 'Header search', part: 'Quick search', who: 'Not confirmed', src: 'wc-quick-search in header-config', we: 'Context' },
  { n: 5, owner: 'Shell', target: 'Menu frame', part: 'Left menu frame', who: 'Diamond (app shell)', src: 'sidebar-navigation library; items listed in shell-config sidebar[]', we: 'Context' },
  { n: 6, owner: 'Claims', target: ['Menu 1', 'Menu 3'], part: 'Our menu items', who: 'Rangers, Ninja (us)', src: 'navigation.json of claims-management MFEs', we: 'We design' },
  { n: 7, owner: 'Other team', target: ['Menu 2', 'Menu 4-10'], part: 'Other teams’ menu items', who: 'See the menu list', src: 'navigation.json of each team’s MFE', we: 'We review' },
  { n: 8, owner: 'Claims', target: 'Page content', part: 'Claim overview page', who: 'Rangers, Ninja (us)', src: 'claims-management, Claim overview MFE', we: 'We design' },
  { n: 9, owner: 'Shell', target: 'Panel icons', part: 'Side panel frame and icons', who: 'Diamond (app shell)', src: 'shell-config sidePanel', we: 'Context' },
  { n: 10, owner: 'Other team', target: 'Panel content', part: 'Tasks, notes, activity log, documents', who: 'Avengers (tasks); Diamond (notes, activity log, documents)', src: 'wc-tm-sidebar, wc-notes-management-mfe, wc-activity-log-mfe, mfe-fnd-product', we: 'Context' },
];
const NOTES = [
  { type: 'Decision', title: 'The shell is CWB, owned by Diamond', body: 'Commercial Claims runs in the CWB workbench app shell. The CHAMP shell with claim tabs and no left menu is Retail: never use it as a reference.' },
  { type: 'Do', title: 'A page joins the menu through its MFE', body: 'Each left menu item comes from its MFE’s navigation.json, listed in the shell config. The shell team owns the frame, the page team owns the item.' },
  { type: "Don't", title: 'Do not copy the prototype extras', body: 'The prototype’s left menu matches production. Its DEV banner and persona switch do not exist there, so they never go into a design.' },
  { type: 'Note', title: 'Not confirmed yet', body: 'Team per repo is the master deck domain list (17-09-2025), not a written owner. Quick search, chat assistant and app launcher owners are unknown.' },
  { type: 'Do', title: 'Map another screen', body: 'Duplicate this board, put the screen in place of the skeleton, drag Doc/Zone over each part, and fill one Doc/Owner row per number.' },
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

const page = figma.root.children.find((p) => p.name === '📕 Cookbook · Start here'); await figma.setCurrentPageAsync(page);
const prev = page.children.find((n) => n.name === 'Screen map · Claim page'); const keep = prev ? { x: prev.x, y: prev.y } : null;
for (const o of page.children.filter((n) => n.name === 'Screen map · Claim page' || n.name === 'Screen map / Claim page skeleton')) o.remove();

// 1. skeleton of the Commercial Claims shell, greys only
const W = 1440, H = 900, HD = 60, BN = 32, SB = 288, SP = 360;
const sk = figma.createFrame(); sk.name = 'Screen map / Claim page skeleton'; sk.resize(W, H); sk.fillStyleId = await st('white'); sk.cornerRadius = 8; sk.clipsContent = true;
sk.strokes = [{ type: 'SOLID', color: { r: 0, g: 0, b: 0 } }]; sk.strokeStyleId = await st('g200'); sk.strokeWeight = 1;
const blk = async (name, parent, x, y, w, h, fill) => { const b = figma.createFrame(); b.name = name; parent.appendChild(b); b.x = x; b.y = y; b.resize(w, h); if (fill) b.fillStyleId = await st(fill); else b.fills = []; return b; };
const ban = await blk('Banner', sk, 0, 0, W, BN, 'g050'); const bt = await T('Banner and alerts', 'Doc/Caption', 'g350'); ban.appendChild(bt); bt.x = 16; bt.y = (BN - bt.height) / 2;
const hd = await blk('Header', sk, 0, BN, W, HD, 'white'); await line(hd, 'Bottom');
const ht = await blk('Header title', hd, 0, 0, 360, HD, null); const lg = figma.createEllipse(); ht.appendChild(lg); lg.resize(28, 28); lg.x = 24; lg.y = 16; lg.fillStyleId = await st('g200');
const tt = await T('Commercial Claims', 'Doc/Body strong', 'g500'); ht.appendChild(tt); tt.x = 64; tt.y = (HD - tt.height) / 2;
const hl = await blk('Header links', hd, 360, 0, 260, HD, null); let lx = 16; for (const l of ['Task Manager', 'Approvals']) { const t = await T(l, 'Doc/Body', 'g500'); hl.appendChild(t); t.x = lx; t.y = (HD - t.height) / 2; lx += t.width + 32; }
const hs = await blk('Header search', hd, W - 640, 12, 360, 36, 'g025'); hs.cornerRadius = 4; const sx = await T('Search', 'Doc/Caption', 'g350'); hs.appendChild(sx); sx.x = 12; sx.y = (36 - sx.height) / 2;
for (let i = 0; i < 4; i++) { const c = figma.createEllipse(); hd.appendChild(c); c.resize(28, 28); c.x = W - 56 - i * 44; c.y = 16; c.fillStyleId = await st('g050'); c.name = 'Header action'; }
const mf = await blk('Menu frame', sk, 0, BN + HD, SB, H - BN - HD, 'g025'); await line(mf, 'Right');
for (let i = 0; i < MENU.length; i++) {
  const it = await blk(`Menu ${i + 1}`, mf, 8, 16 + i * 48, SB - 16, 44, i === 0 ? 'white' : null); it.cornerRadius = 4;
  const ic = figma.createEllipse(); it.appendChild(ic); ic.resize(20, 20); ic.x = 12; ic.y = 12; ic.fillStyleId = await st('g200');
  const t = await T(MENU[i][0], i === 0 ? 'Doc/Body strong' : 'Doc/Body', 'g500'); it.appendChild(t); t.x = 44; t.y = (44 - t.height) / 2;
}
// one target for menu items 4 to 10 (they sit together)
const m4 = mf.findOne((n) => n.name === 'Menu 4'); const m10 = mf.findOne((n) => n.name === 'Menu 10');
const grp = await blk('Menu 4-10', mf, 8, m4.y, SB - 16, m10.y + m10.height - m4.y, null); mf.insertChild(0, grp);
const pc = await blk('Page content', sk, SB + 32, BN + HD + 32, W - SB - SP - 64, H - BN - HD - 64, null);
const pt = await T('Claim overview', 'Doc/Title', 'g500'); pc.appendChild(pt); pt.x = 0; pt.y = 0;
const cw = pc.width, half = (cw - 16) / 2;
for (const [n, x, y, w, h] of [['General information', 0, 64, cw, 180], ['Tasks', 0, 260, half, 220], ['Recent activities', half + 16, 260, half, 220], ['Card', 0, 496, cw, H - BN - HD - 64 - 496]]) {
  const c = await blk(n, pc, x, y, w, h, 'g025'); c.cornerRadius = 4; const t = await T(n, 'Doc/Caption', 'g350'); c.appendChild(t); t.x = 16; t.y = 14; }
const side = await blk('Side panel', sk, W - SP, BN + HD, SP, H - BN - HD, 'white'); await line(side, 'Left');
const pi = await blk('Panel icons', side, 0, 0, 56, side.height, 'g025'); for (let i = 0; i < 4; i++) { const c = figma.createEllipse(); pi.appendChild(c); c.resize(28, 28); c.x = 14; c.y = 20 + i * 44; c.fillStyleId = await st(i === 0 ? 'g350' : 'g200'); }
const pcn = await blk('Panel content', side, 56, 0, SP - 56, side.height, null); const tk = await T('Tasks', 'Doc/Heading', 'g500'); pcn.appendChild(tk); tk.x = 24; tk.y = 24;
for (let i = 0; i < 4; i++) { const l = figma.createRectangle(); pcn.appendChild(l); l.resize(SP - 104 - (i % 2) * 60, 10); l.x = 24; l.y = 72 + i * 22; l.cornerRadius = 5; l.fillStyleId = await st('g050'); }

// 2. the board
const board = box('VERTICAL', { name: 'Screen map · Claim page', itemSpacing: 48, paddingLeft: 80, paddingRight: 80, paddingTop: 64, paddingBottom: 80 }); board.fillStyleId = await st('white'); board.cornerRadius = 8;
const head = box('VERTICAL', { name: 'Header', itemSpacing: 12 }); board.appendChild(head);
head.appendChild(await T('SCREEN MAP', 'Doc/Label', 'g350'));
head.appendChild(await T('Claim page: who owns what', 'Doc/Title'));
head.appendChild(await T('Every part of a Commercial Claims page, the team that builds it, and what we do with it. Blue is the app shell (Diamond), green is us, yellow is another Commercial team, grey is not confirmed yet.', 'Doc/Lead', 'g500', 1120));
head.appendChild(await T('Sources: CWB lc-underwriter-workbench, branch integration/commercial-claims (workbench-fe) and foundation-helm application-shell-config, preprod, read 27-11-2026; team per repo from the Commercial Claims master deck, 17-09-2025.', 'Doc/Caption', 'g350', 1120));
const row = box('HORIZONTAL', { name: 'Map and owners', itemSpacing: 64 }); board.appendChild(row);
const canvas = figma.createFrame(); canvas.name = 'Screen'; canvas.fills = []; canvas.clipsContent = false; row.appendChild(canvas);
const shot = sk.clone(); canvas.appendChild(shot); shot.x = 16; shot.y = 16; canvas.resize(W + 32, H + 32);
const o = shot.absoluteBoundingBox;
for (const p of PARTS) {
  for (const t of [].concat(p.target)) { const n = shot.findOne((x) => x.name === t); if (!n) continue; const bb = n.absoluteBoundingBox;
    const z = ZONE.children.find((v) => v.name === 'Owner=' + p.owner).createInstance(); canvas.appendChild(z);
    const pad = 4; z.x = bb.x - o.x + 16 + pad; z.y = bb.y - o.y + 16 + pad; z.resize(bb.width - 2 * pad, bb.height - 2 * pad);
    z.setProperties({ [pk(z, 'Number')]: String(p.n) }); z.name = `Zone ${p.n} · ${p.part}`; }
}
const col = box('VERTICAL', { name: 'Owners', itemSpacing: 40 }); row.appendChild(col);
const owner = async (g, n, part, who, src, we) => { const r = ROWC.children.find((v) => v.name === 'Owner=' + g).createInstance(); r.setProperties({ [pk(r, 'Number')]: n, [pk(r, 'Part')]: part, [pk(r, 'Owner')]: who, [pk(r, 'Source')]: src, [pk(r, 'We')]: we }); return r; };
const parts = box('VERTICAL', { name: 'Parts', itemSpacing: 0 }); col.appendChild(parts); parts.appendChild(await T('Parts of the page', 'Doc/Heading', 'g500'));
for (const p of PARTS) parts.appendChild(await owner(p.owner, String(p.n), p.part, p.who, p.src, p.we));
const menu = box('VERTICAL', { name: 'Left menu', itemSpacing: 0 }); col.appendChild(menu); menu.appendChild(await T('Left menu, item by item', 'Doc/Heading', 'g500'));
const L = 'ABCDEFGHIJ';
for (let i = 0; i < MENU.length; i++) { const [label, g, who, repo, we] = MENU[i]; menu.appendChild(await owner(g, L[i], label, who, repo, we)); }
const nr = box('HORIZONTAL', { name: 'Read this first', itemSpacing: 24, layoutWrap: 'WRAP', counterAxisSpacing: 24 }); board.appendChild(nr);
for (const n of NOTES) { const i = NOTE.children.find((v) => v.name === 'Type=' + n.type).createInstance(); i.setProperties({ [pk(i, 'Title')]: n.title, [pk(i, 'Body')]: n.body }); nr.appendChild(i); }
nr.resize(row.width, nr.height);
page.appendChild(board); if (keep) { board.x = keep.x; board.y = keep.y; } else { board.x = 0; board.y = 3105; }
page.appendChild(sk); sk.x = board.x - W - 400; sk.y = board.y; // the skeleton is the source, parked to the left
await board.screenshot({ scale: 0.4 });
return { board: board.id, skeleton: sk.id };
