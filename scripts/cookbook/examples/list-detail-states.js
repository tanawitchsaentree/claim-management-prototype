// Builds the five behaviour states of cookbook CC-17 from the Do frame made by list-detail.js
// (run that first). Runs inside use_figma; idempotent. Frames: 'CC-17 / 1 Full table',
// '... / 2 Item open' (the Do frame itself), '3 Editing', '4 Switching with changes', '5 Narrow screen'.
for (const s of ['Regular', 'Bold', 'SemiBold']) await figma.loadFontAsync({ family: 'Allianz Neo', style: s });
const loadAll = async (n) => { for (const t of n.findAll((x) => x.type === 'TEXT')) for (const g of t.getStyledTextSegments(['fontName'])) await figma.loadFontAsync(g.fontName); };
const box = (dir, p = {}) => { const f = figma.createAutoLayout(dir, p); f.fills = []; return f; };
const sty = async (k) => (await figma.importStyleByKeyAsync(k)).id;
const WHITE = await sty('721338e17e2099ccc4bc543a63e0636368dd606f'), G500 = await sty('49b96d2f6324e1ab1d780715046fa847b32a61c4'), A600 = await sty('d3b9cfaaab0bea4963f6649115b51879908129be');
const TS = Object.fromEntries((await figma.getLocalTextStylesAsync()).map((s) => [s.name, s]));
const txt = (c, style, fill = G500) => { const t = figma.createText(); t.textStyleId = TS[style].id; t.fillStyleId = fill; t.characters = c; return t; };
const pk = (n, s) => (n.type === 'INSTANCE' ? Object.keys(n.componentProperties).find((k) => k.split('#')[0] === s) : undefined);
const BTN = await figma.importComponentSetByKeyAsync('163b75417dea9630e4bd7e591863b5889c519824');
const btn = async (type, label) => { const v = BTN.children.find((c) => ['Size=Small Medium 👔', 'Type=' + type, 'State=Default', 'Icon=None'].every((p) => c.name.includes(p)) && c.name.includes('Danger=False')); const b = v.createInstance(); await loadAll(b); b.findOne((n) => n.type === 'TEXT').characters = label; return b; };

const page = figma.root.children.find((p) => p.name === '📕 3 · Showing data'); await figma.setCurrentPageAsync(page);
const sec = page.children.find((n) => n.name === 'Examples · CC-17');
const open = sec.children.find((n) => n.name === 'CC-17 / List and detail · Do');
for (const n of sec.children.filter((x) => /^CC-17 \/ [13-5] /.test(x.name))) n.remove();
const created = [];
const place = (f, i) => { sec.appendChild(f); f.x = 80 + i * (open.width + 120); f.y = open.y + open.height + 200; created.push(f.id); };

// 1 Full table: the list before a row is opened, all columns
const org = figma.root.children.find((p) => p.name === '🧩 Organisms'); await org.loadAsync();
const taskTable = org.findOne((n) => n.type === 'COMPONENT' && n.name === 'CO/Body/Task table');
for (const n of taskTable.children.filter((x) => x.name.startsWith('CC-17'))) n.remove();
const full = box('VERTICAL', { name: 'CC-17 / 1 Full table', itemSpacing: 24, paddingLeft: 32, paddingRight: 32, paddingTop: 32, paddingBottom: 48 }); full.fillStyleId = WHITE; full.cornerRadius = 8;
const fh = box('HORIZONTAL', { name: 'List header', primaryAxisAlignItems: 'SPACE_BETWEEN', counterAxisAlignItems: 'CENTER' }); full.appendChild(fh); fh.resize(1184, 10); fh.counterAxisSizingMode = 'AUTO';
fh.appendChild(txt('Damaged items', 'Claims/Card title')); fh.appendChild(await btn('Secondary', 'Add item'));
const t = taskTable.children[0].clone(); t.name = 'CC-17 full table'; await loadAll(t);
const cols = [{ h: 'Damaged item', w: 344 }, { h: 'Section', w: 200 }, { h: 'Status', w: 240 }, { h: 'Reserve, EUR', w: 200, r: true }, { h: 'Paid, EUR', w: 200, r: true }];
const rows = [["Kaufmann's Warehouse", 'Section 001', 'Open', '12,500.00', '4,000.00'], ["Kaufmann's Vehicles", 'Section 001', 'Open', '8,000.00', '0.00'], ["Kaufmann's Container Ship", 'Section 002', 'Open', '30,000.00', '-'], ["Kaufmann's Barge", 'Section 002', 'Closed', '0.00', '2,500.00']];
const columns = t.children.find((n) => n.name === 'Columns');
while (columns.children.length > cols.length) columns.children[columns.children.length - 1].remove();
cols.forEach((c, ci) => {
  const col = columns.children[ci]; const kp = pk(col, 'Position'); if (kp) col.setProperties({ [kp]: ci === 0 ? 'First' : ci === cols.length - 1 ? 'Last' : 'Between' }); col.resize(c.w, col.height);
  const head = col.children[0]; const sk = pk(head, 'Sortable'); if (sk) head.setProperties({ [sk]: 'False' });
  const hc = head.children.find((n) => n.name === 'Content'); const h = hc.findOne((n) => n.type === 'TEXT'); h.characters = c.h; if (c.r) { h.textAlignHorizontal = 'RIGHT'; hc.layoutSizingHorizontal = 'FILL'; hc.primaryAxisAlignItems = 'MAX'; }
  col.children.slice(1).forEach((cell, ri) => {
    if (ri >= rows.length) { cell.visible = false; return; } if (cell.type !== 'INSTANCE') return;
    const content = cell.children.find((n) => n.name === 'Content') || cell.children[0]; const ck = pk(content, 'Content Type'); if (ck) content.setProperties({ [ck]: 'Text' });
    const tx = content.findOne((n) => n.type === 'TEXT'); if (!tx) return; tx.characters = rows[ri][ci]; if (c.r) { tx.textAlignHorizontal = 'RIGHT'; content.primaryAxisAlignItems = 'MAX'; }
  });
});
full.appendChild(t); place(full, 0);

// 3 Editing: Cancel and Save appear in the detail header once something changed
const edit = open.clone(); edit.name = 'CC-17 / 3 Editing';
const eh = edit.findOne((n) => n.name === 'Detail header'); const close = eh.findOne((n) => n.name.startsWith('Close'));
const acts = box('HORIZONTAL', { name: 'Detail actions', itemSpacing: 16, counterAxisAlignItems: 'CENTER' }); eh.insertChild(eh.children.indexOf(close), acts);
acts.appendChild(await btn('Secondary', 'Cancel')); acts.appendChild(await btn('Primary', 'Save')); acts.appendChild(close);
place(edit, 1);

// 4 Switching with changes: the CC-2 dialog over the page
const sw = edit.clone(); sw.name = 'CC-17 / 4 Switching with changes';
const BG = await figma.importComponentByKeyAsync('5c81fc9683deae83818d2972fc73c0a343e5ab6e');
const scrim = BG.createInstance(); sw.appendChild(scrim); scrim.layoutPositioning = 'ABSOLUTE'; scrim.x = 0; scrim.y = 0; scrim.resize(sw.width, sw.height); scrim.name = 'Scrim';
for (const c of scrim.children) if (c.type === 'INSTANCE') c.visible = false; // NDBX Modal Background ships with a placeholder modal inside
const confirmSet = org.findOne((n) => n.type === 'COMPONENT_SET' && n.name === 'CO/Confirm Dialog');
const dlg = confirmSet.children.find((v) => v.name === 'Tone=Routine').createInstance(); sw.appendChild(dlg); dlg.layoutPositioning = 'ABSOLUTE'; dlg.name = 'CC-2 dialog'; await loadAll(dlg);
const dt = dlg.findAll((n) => n.type === 'TEXT');
const set = (old, val) => { const n = dt.find((x) => x.characters === old); if (n) n.characters = val; };
set('Save changes', 'Discard changes'); set('The loss information of claim CL-2026-0142 will be updated.', "Your changes to Kaufmann's Warehouse will be lost.");
const bts = dlg.findAll((n) => n.type === 'INSTANCE' && n.name === 'Button' && n.parent && n.parent.name === 'Content' && n.parent.parent && n.parent.parent.name === '🧬 Footer');
if (bts[0]) bts[0].findOne((n) => n.type === 'TEXT').characters = 'Keep editing'; if (bts[1]) bts[1].findOne((n) => n.type === 'TEXT').characters = 'Discard';
dlg.x = Math.round((sw.width - dlg.width) / 2); dlg.y = Math.round((sw.height - dlg.height) / 2);
place(sw, 2);

// 5 Narrow screen: below Large the detail takes the width, a link replaces the list
const narrow = box('VERTICAL', { name: 'CC-17 / 5 Narrow screen', itemSpacing: 24, paddingLeft: 32, paddingRight: 32, paddingTop: 32, paddingBottom: 48 }); narrow.fillStyleId = WHITE; narrow.cornerRadius = 8;
narrow.appendChild(txt('Back to all damaged items (4)', 'Claims/Body strong', A600));
const det = open.findOne((n) => n.name === 'Detail · 8 columns').clone(); narrow.appendChild(det);
place(narrow, 3);

sec.resizeWithoutConstraints(Math.max(...sec.children.map((n) => n.x + n.width)) + 80, Math.max(...sec.children.map((n) => n.y + n.height)) + 80);
return { created, section: sec.id };
