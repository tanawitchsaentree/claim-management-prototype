// Part 3: app shell. Brand, nav, search 240 at x 1036 with its 32 px button, bell and grid, avatar at 1368, rail rhythm, white main area, footers.
const sh = mustFind('CO/App Shell', M['CO/App Shell']);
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
// resize() does not stick on this nested NDBX instance (found 2026-12-09): hug + 4 px padding gives the 32 px button, the field around it 4 / 5 / 4 / 13; placeholder centred in the 32 px row
await tryit('postfix', async () => {
  const p = sh.findOne((x) => x.name === 'Postfix'); await p.setFillStyleIdAsync(await sid('Primary/Action/500'));
  p.layoutSizingHorizontal = 'HUG'; p.layoutSizingVertical = 'HUG'; p.paddingLeft = 4; p.paddingRight = 4; p.paddingTop = 4; p.paddingBottom = 4;
  const fld = p.parent; fld.paddingTop = 4; fld.paddingBottom = 4; fld.paddingRight = 5; fld.paddingLeft = 13; fld.counterAxisAlignItems = 'CENTER';
  fld.children.find((c) => c.name === 'Input').counterAxisAlignItems = 'CENTER';
  for (const c of p.findAll((x) => x.name === 'Color')) await c.setFillStyleIdAsync(await sid('Greyscale/White'));
});
// the main area between side menu and right rail is white in the prototype (main.main-content, 1104 wide from y 64); the shell behind it is grey
await tryit('main white', async () => {
  for (const o of sh.children.filter((c) => c.name === 'Main content')) o.remove();
  let g = sh.findOne((x) => x.name === 'Content area (guide)'); while (g.parent !== sh) g = g.parent;
  const r = figma.createRectangle(); r.name = 'Main content'; sh.insertChild(sh.children.indexOf(g), r);
  try { r.layoutPositioning = 'ABSOLUTE'; } catch (e) { /* shell is not auto-layout */ }
  r.resize(1104, sh.height - 64); r.x = 288; r.y = 64; r.constraints = { horizontal: 'MIN', vertical: 'STRETCH' }; await r.setFillStyleIdAsync(await sid('Greyscale/White'));
});
const footer = async (parent, w, items) => {
  const old = parent.children.find((x) => x.name === 'Footer'); if (old) old.remove();
  const f = figma.createFrame(); f.name = 'Footer'; f.resize(w, 49); f.fills = [];
  const rule = figma.createRectangle(); rule.name = 'Border Top'; rule.resize(w, 1); await rule.setFillStyleIdAsync(await sid('Greyscale/200')); f.appendChild(rule);
  for (const [key, x] of items) { const i = (await figma.importComponentByKeyAsync(ICONS[key])).createInstance(); f.appendChild(i); i.x = x; i.y = 13; }
  parent.appendChild(f); f.layoutPositioning = 'ABSOLUTE'; f.x = 0; f.y = parent.height - 49; f.constraints = { horizontal: 'STRETCH', vertical: 'MAX' };
};
await tryit('side footer', () => footer(sh.findOne((x) => x.name === 'Side menu'), 288, [['setting', 16], ['chevron-left', 247]]));
await tryit('rail footer', () => footer(sh.findOne((x) => x.name === 'Right rail'), 48, [['chevron-right', 12]]));
