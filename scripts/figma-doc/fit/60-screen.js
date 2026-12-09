// Part 6: the Claim overview screen. Content 1056 wide, 17 between the table card's header and body, height = content + 128 (88 above, 40 below).
const sc = mustFind('page Screens', figma.root.children.find((p) => p.name === '📄 Screens'));
await figma.setCurrentPageAsync(sc);
const scr = mustFind('screen ' + SCREEN, sc.findAll((n) => n.type === 'FRAME' && n.name === SCREEN)[0]);
const content = mustFind('screen Content', scr.children.find((c) => c.name === 'Content'));
const card = (name) => mustFind(name, content.children.find((c) => c.name === name));
await tryit('content', () => { content.resize(1056, content.height); card('Card / All tasks done').itemSpacing = 17; });
// card copies that differ from their master: Heads-Up body has 16 between text and button (the others 12); Recent activities has no summary, its header row is 26 high (74 card)
await tryit('heads-up', () => { card('Card / Large loss Heads-Up').findOne((x) => x.name === 'Body' && x.type === 'INSTANCE').itemSpacing = 16; });
await tryit('recent', () => { const c = card('Card / Recent activities'); c.paddingTop = 24; c.paddingBottom = 26; });
// the Trade Sanctions summary is muted grey (#767676), the Recovery summary is body colour
await tryit('summary grey', async () => {
  let grey = null;
  for (const k of ['Greyscale/350', 'Greyscale/450', 'Greyscale/500']) { const s = await figma.importStyleByKeyAsync(KEYS[k]); const c = s.paints[0].color; if (Math.abs(c.r * 255 - 0x76) < 3 && Math.abs(c.g * 255 - 0x76) < 3) grey = s.id; }
  const t = mustFind('Trade Sanctions summary', content.findAll((x) => x.type === 'TEXT' && x.characters.startsWith('Exposure to trade sanctions'))[0]);
  await loadFonts(t); await t.setFillStyleIdAsync(mustFind('muted grey style', grey));
});
for (const b of content.findAll((x) => x.type === 'INSTANCE' && x.name === '🧬 Button')) await tryit('screen btn', () => { b.paddingTop = 7; b.paddingBottom = 8; b.paddingLeft = 16; b.paddingRight = 16; });
await tryit('screen btn text', async () => { for (const t of content.findAll((x) => x.type === 'TEXT' && x.fontSize === 16 && x.characters === 'Create Heads-Up')) { await loadFonts(t); t.fontName = { family: 'Allianz Neo', style: 'SemiBold' }; t.fontSize = 14; t.lineHeight = { unit: 'PIXELS', value: 17 }; } });

// Glyphs no Kit master can hold yet (audit exception in specs.json auditExceptions, ends 2027-01-31): the NDBX Link is plain text, a Field label sits inside an
// NDBX Data Display instance, Nav Item Group=Yes has its chevron on the left. Each is one NDBX icon instance named "Proto icon / ...", placed from the real
// node it belongs to (text box, measured word width, menu item), never from fixed screen numbers; removed and drawn again on every run.
const sb = scr.absoluteBoundingBox;
const box = (n) => { const b = n.absoluteBoundingBox; return { x: b.x - sb.x, y: b.y - sb.y, w: b.width, h: b.height }; };
const words = (s) => scr.findAll((x) => x.type === 'TEXT' && x.characters.startsWith(s));
// width of the words themselves: the label's own box is as wide as its field, so measure a copy that hugs its text
const wordWidth = async (t) => { await loadFonts(t); const c = t.clone(); /* placed: removed on the next line, never left on the page */ c.textAutoResize = 'WIDTH_AND_HEIGHT'; const w = c.width; c.remove(); return w; };
const put = (comp, name, x, y, size) => { const i = comp.createInstance(); i.name = 'Proto icon / ' + name; scr.appendChild(i); try { i.layoutPositioning = 'ABSOLUTE'; } catch (e) { /* frame is not auto-layout: already free */ } i.resize(size, size); i.x = x; i.y = y; };
for (const o of scr.children.filter((c) => c.name.startsWith('Proto icon /'))) o.remove();
await tryit('overlay icons', async () => {
  const get = (k) => figma.importComponentByKeyAsync(ICONS[k]);
  const launch = await get('launch'), refresh = await get('refresh'), down = await get('chevron-down');
  const infoSrc = mustFind('Icon / info-circle-o (right rail)', scr.findOne((x) => x.type === 'INSTANCE' && x.name === 'Icon / info-circle-o')), info = await infoSrc.getMainComponentAsync();
  // 14 px launch right after each task key, centred on its line
  const keys = words('TSK-'); if (!keys.length) throw new Error('no task keys found');
  for (const t of keys) { const b = box(t); put(launch, 'launch', b.x + b.w, b.y + (b.h - 14) / 2, 14); }
  // refresh 2 px after the "Risk score" words, 24 px centred on the line; info 4 px after the "Mass Event" words, 14 px centred
  const risk = mustFind('Risk score label', words('Risk score')[0]), rb = box(risk);
  put(refresh, 'refresh', rb.x + (await wordWidth(risk)) + 2, rb.y + (rb.h - 24) / 2, 24);
  const mass = mustFind('Mass Event label', words('Mass Event')[0]), mb = box(mass);
  put(info, 'info-circle-o', mb.x + (await wordWidth(mass)) + 4, mb.y + (mb.h - 14) / 2, 14);
  // chevron on the right of the "Financial" menu item, 41 px from the menu's right edge, 24 px centred in the 48 px item
  const fin = mustFind('Financial menu text', words('Financial')[0]); let item = fin; while (item && item.name !== '🧬 Item') item = item.parent;
  const side = mustFind('Side menu', scr.findOne((x) => x.name === 'Side menu')), ib = box(mustFind('Financial menu item', item)), sm = box(side);
  put(down, 'chevron-down', sm.x + sm.w - 41, ib.y + (ib.h - 24) / 2, 24);
});
const H = Math.round(88 + content.height + 40);
await tryit('height', () => { scr.children.find((c) => c.name === 'CO/App Shell').resize(1440, H); scr.resize(1440, H); });
const screenResult = { H, chips, cards: content.children.map((c) => Math.round(c.height)) };
