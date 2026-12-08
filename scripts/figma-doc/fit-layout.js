// Fits the Kit masters' layout and the Claim overview screen to what the prototype really renders.
// Runs inside use_figma, idempotent (run fit-text.js first, then this). Source of every number:
// docs/ux/measure/claim-overview.json, made by `node scripts/figma-verify.mjs measure "Claim overview"`.
// Verify afterwards: figma-verify.mjs figma-body, paste into use_figma, save, figma-verify.mjs diff.
// (ASSUMPTION FV-3: the prototype is right, the Kit follows.)
// Why these exist (found by the diff, 2026-12-08): the Kit was drawn from the NDBX library defaults and from
// memory. The prototype is narrower (cards 1056 wide, fields in a 182 px grid with a 24 px gap), denser
// (nav items 48 high, 32 px buttons, 56 px table rows) and has parts the Kit lacked (bell and grid, search button,
// side menu and right rail footers, a field with chip and link on one line).
// Known gaps this cannot close (the diff keeps listing them): see the CONVERSIONS.md entry 2026-12-08.
const KEYS = { 'Greyscale/200': '8acaf42937cea1756062cae691cd58eb32cca67c', 'Greyscale/White': '721338e17e2099ccc4bc543a63e0636368dd606f', 'Primary/Action/500': 'a1e02d89e309430626504ca9d466572b1ff6f435', 'Primary/Action/600': 'd3b9cfaaab0bea4963f6649115b51879908129be' };
const ICONS = { grid: '730abfc4c1dc75620f3005a40db5eb9cb34c3d79', 'bell-o': '3583d0bbaaae67fe01a234005a96da1e40164d6c', setting: '04cd8df5a858c1275c02cf21d2a17dbc0fc88e5e', 'chevron-left': 'b3805ebc2f63999b7d0fa771eb6587aa006447b0', 'chevron-right': '00e86009493ef81315a52544f9dbca17c1330466' };
const SCREEN = 'Claim overview / CLM-2024-001';
const log = [];
const isMaster = (n) => n.type === 'COMPONENT_SET' || (n.type === 'COMPONENT' && n.parent.type !== 'COMPONENT_SET');
const M = {};
for (const p of figma.root.children) { await p.loadAsync(); for (const n of p.findAll((x) => isMaster(x) && x.name.startsWith('CO/'))) M[n.name] = n; }
const vars = (m) => (m.type === 'COMPONENT_SET' ? m.children : [m]);
const sid = async (k) => (await figma.importStyleByKeyAsync(KEYS[k])).id;
const tryit = async (label, fn) => { try { await fn(); } catch (e) { log.push(label + ': ' + String(e).slice(0, 110)); } };
const loadFonts = async (t) => { for (const f of t.getRangeAllFontNames(0, Math.max(1, t.characters.length))) await figma.loadFontAsync(f); };
await figma.loadFontAsync({ family: 'Allianz Neo', style: 'SemiBold' });

// side menu item: 48 high, icon at x 16, label at x 52 (the NDBX item has its expand chevron on the left; the real one is on the right: gap)
for (const v of vars(M['CO/Nav Item'])) await tryit('nav ' + v.name, () => { const item = v.findOne((x) => x.name === '🧬 Item'); item.paddingTop = 12; item.paddingBottom = 12; item.paddingLeft = 16; item.paddingRight = 16; item.layoutSizingHorizontal = 'FILL'; const ex = v.findOne((x) => x.name === 'Expand Frame'); if (ex) ex.visible = false; v.resize(288, 48); });

// card: 1056 wide, header fills, header to body 25 (expanded) or 33 (collapsed)
for (const v of vars(M['CO/Card'])) await tryit('card ' + v.name, () => { v.resize(1056, v.height); v.findOne((x) => x.name === 'Header' && x.type === 'INSTANCE').layoutSizingHorizontal = 'FILL'; v.itemSpacing = v.name.includes('Expanded') ? 25 : 33; });

// field: 182 wide, 4 between label and value, chip and link of the badge kind on one line
for (const v of vars(M['CO/Field'])) {
  await tryit('field ' + v.name, () => { v.resize(182, v.height); for (const d of v.findAll((x) => x.name === 'NDBX Data Display')) d.itemSpacing = 4; });
  await tryit('chip row ' + v.name, () => {
    const chip = v.children.find((c) => c.type === 'INSTANCE' && /status|badge/i.test(c.name)), link = v.children.find((c) => c.name === 'NDBX Link (action)');
    if (!chip || !link || v.children.some((c) => c.name === 'Chip row')) return;
    const row = figma.createFrame(); row.name = 'Chip row'; row.fills = []; row.layoutMode = 'HORIZONTAL'; row.itemSpacing = 8; row.counterAxisAlignItems = 'CENTER'; row.primaryAxisSizingMode = 'AUTO'; row.counterAxisSizingMode = 'AUTO';
    v.insertChild(v.children.indexOf(chip), row); row.appendChild(chip); row.appendChild(link);
  });
}

// bodies: 1006 wide, rows fill, 24 between columns, 22 between rows, 12 between text and button
const gi = M['CO/Body/General information'];
await tryit('gi', async () => {
  gi.resize(1006, gi.height); gi.itemSpacing = 22;
  for (const r of gi.children) { if (r.name === 'Row') { r.layoutSizingHorizontal = 'FILL'; r.itemSpacing = 24; for (const f of r.children) if (f.name.startsWith('Field /')) { f.layoutSizingHorizontal = 'FIXED'; f.resize(182, f.height); } } else if (r.name === 'Divider' || r.name.startsWith('Field /')) r.layoutSizingHorizontal = 'FILL'; }
  const tk = gi.findAll((x) => x.type === 'TEXT' && x.characters === 'Take claim')[0]; await loadFonts(tk);
  tk.fontName = { family: 'Allianz Neo', style: 'SemiBold' }; tk.fontSize = 16; tk.lineHeight = { unit: 'PIXELS', value: 22 }; await tk.setFillStyleIdAsync(await sid('Primary/Action/600'));
});
for (const nm of ['CO/Body/Text + Button', 'CO/Body/Task table', 'CO/Slot']) await tryit(nm, () => M[nm].resize(1006, M[nm].height));
const tb = M['CO/Body/Text + Button'];
await tryit('tb', async () => { for (const t of tb.findAll((x) => x.type === 'TEXT' && x.name === 'Body text')) { await loadFonts(t); t.lineHeight = { unit: 'PIXELS', value: 17 }; } tb.itemSpacing = 12; });
// 32 px buttons (the prototype uses the small NDBX button)
for (const nm of ['CO/Body/General information', 'CO/Body/Text + Button']) for (const b of M[nm].findAll((x) => x.type === 'INSTANCE' && x.name === '🧬 Button')) await tryit('btn', () => { b.paddingTop = 7; b.paddingBottom = 8; b.paddingLeft = 16; b.paddingRight = 16; });

// task table: columns 108, 366, 97, 103, 114, 127, 91; header 47; cells 56
const tt = M['CO/Body/Task table'];
const W = [108, 366, 97, 103, 114, 127, 91];
tt.findAll((x) => x.name === 'Column').slice(0, 7).forEach((c, i) => { try { c.resize(W[i], c.height); } catch (e) { log.push('col ' + i); } });
for (const h of tt.findAll((x) => x.name === 'Header' && x.type === 'INSTANCE')) await tryit('th', () => { const ct = h.findOne((x) => x.name === 'Content'); const icon = ct.findOne((x) => x.name === 'Icon' && x.visible !== false); ct.paddingTop = icon ? 11 : 16; ct.paddingBottom = icon ? 10 : 16; });
for (const c of tt.findAll((x) => x.name === 'Cell' && x.type === 'INSTANCE')) await tryit('cell', () => { const ct = c.findOne((x) => x.name === 'Content'); if (ct) { const badge = !!ct.findOne((x) => /badge/i.test(x.name)); ct.paddingTop = badge ? 16 : 20; ct.paddingBottom = badge ? 16 : 19; } if (Math.round(c.height) !== 56) { c.layoutSizingVertical = 'FIXED'; c.resize(c.width, 56); } });

// app shell: brand, nav, search 240 at x 1036, bell and grid, avatar at 1368, rail rhythm, footers
const sh = M['CO/App Shell'];
await tryit('brand', () => { const hb = sh.findOne((x) => x.name === 'Header Brand'); hb.itemSpacing = 8; hb.paddingRight = 62; });
await tryit('search', () => { const s = sh.findOne((x) => x.name === 'Search field' && x.type === 'INSTANCE'); s.resize(240, 40); s.x = 1036; });
await tryit('avatar', () => { sh.findOne((x) => x.name === 'Avatar (NDBX)').x = 1368; });
await tryit('guide', () => { const g = sh.findOne((x) => x.name === 'Content area (guide)'); g.resize(1056, g.height); });
await tryit('rail', () => { const r = sh.findOne((x) => x.name === 'Right rail'); r.itemSpacing = 22; r.paddingTop = 18; });
await tryit('actions', async () => {
  const hdr = sh.findOne((x) => x.name === 'Header (NDBX)'), act = hdr.findOne((x) => x.name === 'Actions');
  act.itemSpacing = 12; act.paddingLeft = 0; hdr.paddingRight = 88;
  const glyph = async (inst, key) => { const g = inst.findOne((x) => x.type === 'INSTANCE' && x.name === '🔗 Icon'); if (g) g.swapComponent(await figma.importComponentByKeyAsync(ICONS[key])); };
  await glyph(act.children[0], 'bell-o'); await glyph(act.children[1], 'grid');
});
await tryit('postfix', async () => { const p = sh.findOne((x) => x.name === 'Postfix'); await p.setFillStyleIdAsync(await sid('Primary/Action/500')); p.resize(32, 32); for (const c of p.findAll((x) => x.name === 'Color')) await c.setFillStyleIdAsync(await sid('Greyscale/White')); });
const footer = async (parent, w, items) => {
  const old = parent.children.find((x) => x.name === 'Footer'); if (old) old.remove();
  const f = figma.createFrame(); f.name = 'Footer'; f.resize(w, 49); f.fills = [];
  const rule = figma.createRectangle(); rule.name = 'Border Top'; rule.resize(w, 1); await rule.setFillStyleIdAsync(await sid('Greyscale/200')); f.appendChild(rule);
  for (const [key, x] of items) { const i = (await figma.importComponentByKeyAsync(ICONS[key])).createInstance(); f.appendChild(i); i.x = x; i.y = 13; }
  parent.appendChild(f); f.layoutPositioning = 'ABSOLUTE'; f.x = 0; f.y = parent.height - 49; f.constraints = { horizontal: 'STRETCH', vertical: 'MAX' };
};
await tryit('side footer', () => footer(sh.findOne((x) => x.name === 'Side menu'), 288, [['setting', 16], ['chevron-left', 247]]));
await tryit('rail footer', () => footer(sh.findOne((x) => x.name === 'Right rail'), 48, [['chevron-right', 12]]));

// the screen: content 1056 wide, 17 between the table card's header and body, buttons of the card with its own copy, height = content + 128 (88 above, 40 below)
const sc = figma.root.children.find((p) => p.name === '📄 Screens');
await figma.setCurrentPageAsync(sc);
const scr = sc.findAll((n) => n.type === 'FRAME' && n.name === SCREEN)[0];
const content = scr.children.find((c) => c.name === 'Content');
await tryit('content', () => { content.resize(1056, content.height); content.children.find((c) => c.name === 'Card / All tasks done').itemSpacing = 17; });
for (const b of content.findAll((x) => x.type === 'INSTANCE' && x.name === '🧬 Button')) await tryit('screen btn', () => { b.paddingTop = 7; b.paddingBottom = 8; b.paddingLeft = 16; b.paddingRight = 16; });
await tryit('screen btn text', async () => { for (const t of content.findAll((x) => x.type === 'TEXT' && x.fontSize === 16 && x.characters === 'Create Heads-Up')) { await loadFonts(t); t.fontName = { family: 'Allianz Neo', style: 'SemiBold' }; t.fontSize = 14; t.lineHeight = { unit: 'PIXELS', value: 17 }; } });
const H = Math.round(88 + content.height + 40);
await tryit('height', () => { scr.children.find((c) => c.name === 'CO/App Shell').resize(1440, H); scr.resize(1440, H); });
return { H, cards: content.children.map((c) => Math.round(c.height)), log };
