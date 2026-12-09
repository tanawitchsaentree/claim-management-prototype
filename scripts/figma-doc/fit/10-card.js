// Part 1: side menu item, card, field, card bodies.

// side menu item: 48 high, icon at x 16, label at x 52 (the NDBX item has its expand chevron on the left, the real one is on the right: see the overlay in 60-screen.js)
for (const v of vars(M['CO/Nav Item'])) await tryit('nav ' + v.name, () => {
  const item = v.findOne((x) => x.name === '🧬 Item');
  item.paddingTop = 12; item.paddingBottom = 12; item.paddingLeft = 16; item.paddingRight = 16; item.layoutSizingHorizontal = 'FILL';
  const ex = v.findOne((x) => x.name === 'Expand Frame'); if (ex) ex.visible = false;
  v.resize(288, 48);
});

// card: 1056 wide, header fills. Expanded: header to body 25. Collapsed with summary (measured 2026-12-09): title 29 below the top, summary at 81, card 123 high -> padding 26 / 22, gap 31
for (const v of vars(M['CO/Card'])) await tryit('card ' + v.name, () => {
  v.resize(1056, v.height);
  v.findOne((x) => x.name === 'Header' && x.type === 'INSTANCE').layoutSizingHorizontal = 'FILL';
  const open = v.name.includes('Expanded');
  v.itemSpacing = open ? 25 : 31;
  if (!open) { v.paddingTop = 26; v.paddingBottom = 22; }
});

// card header link ("Edit claim details"): the glyph cannot be made 14 px (nested instance), the text box is as wide as its words
await tryit('header link', async () => {
  for (const v of vars(M['CO/Card Header'])) for (const l of v.findAll((x) => x.type === 'INSTANCE' && x.name === '🧬 Link')) {
    const ic = l.findOne((x) => x.type === 'INSTANCE' && x.name === 'Icon'), lb = l.findOne((x) => x.type === 'TEXT');
    if (!ic) continue;
    l.itemSpacing = 6; if (lb) { await loadFonts(lb); lb.textAutoResize = 'WIDTH_AND_HEIGHT'; }
  }
});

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
const gi = mustFind('CO/Body/General information', M['CO/Body/General information']);
await tryit('gi', async () => {
  gi.resize(1006, gi.height); gi.itemSpacing = 22;
  for (const r of gi.children) {
    if (r.name === 'Row') { r.layoutSizingHorizontal = 'FILL'; r.itemSpacing = 24; for (const f of r.children) if (f.name.startsWith('Field /')) { f.layoutSizingHorizontal = 'FIXED'; f.resize(182, f.height); } }
    else if (r.name === 'Divider' || r.name.startsWith('Field /')) r.layoutSizingHorizontal = 'FILL';
  }
  const tk = gi.findAll((x) => x.type === 'TEXT' && x.characters === 'Take claim')[0]; await loadFonts(tk);
  tk.fontName = { family: 'Allianz Neo', style: 'SemiBold' }; tk.fontSize = 16; tk.lineHeight = { unit: 'PIXELS', value: 22 }; await tk.setFillStyleIdAsync(await sid('Primary/Action/600'));
});
for (const nm of ['CO/Body/Text + Button', 'CO/Body/Task table', 'CO/Slot']) await tryit(nm, () => M[nm].resize(1006, M[nm].height));
// no line height here: the text style `Claims/Prototype body` already carries 14/17, and setting it again detached the style (found 2026-12-09)
await tryit('tb', () => { M['CO/Body/Text + Button'].itemSpacing = 12; });
// 32 px buttons (the prototype uses the small NDBX button)
for (const nm of ['CO/Body/General information', 'CO/Body/Text + Button']) for (const b of M[nm].findAll((x) => x.type === 'INSTANCE' && x.name === '🧬 Button')) await tryit('btn', () => { b.paddingTop = 7; b.paddingBottom = 8; b.paddingLeft = 16; b.paddingRight = 16; });
