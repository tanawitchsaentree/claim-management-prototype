// Builds the example for cookbook CC-17 (list and detail side by side). Runs inside use_figma; paste as
// is. Idempotent. Content width 1184 on the NDBX 12-column grid (gutter 32): list = 4 columns (373),
// detail = 8 columns (779). Everything is a Kit or NDBX instance; overrides are text, selection,
// visibility and width only.
for (const s of ['Regular', 'Bold', 'SemiBold']) await figma.loadFontAsync({ family: 'Allianz Neo', style: s });
const loadAll = async (n) => { for (const t of n.findAll((x) => x.type === 'TEXT')) for (const g of t.getStyledTextSegments(['fontName'])) await figma.loadFontAsync(g.fontName); };
const box = (dir, p = {}) => { const f = figma.createAutoLayout(dir, p); f.fills = []; return f; };
const sty = async (k) => (await figma.importStyleByKeyAsync(k)).id;
const WHITE = await sty('721338e17e2099ccc4bc543a63e0636368dd606f'), G200 = await sty('8acaf42937cea1756062cae691cd58eb32cca67c'), G500 = await sty('49b96d2f6324e1ab1d780715046fa847b32a61c4');
const TS = Object.fromEntries((await figma.getLocalTextStylesAsync()).map((s) => [s.name, s]));
const txt = (c, style) => { const t = figma.createText(); t.textStyleId = TS[style].id; t.fillStyleId = G500; t.characters = c; return t; };
const pk = (n, s) => (n.type === 'INSTANCE' ? Object.keys(n.componentProperties).find((k) => k.split('#')[0] === s) : undefined);
const created = [];

const org = figma.root.children.find((p) => p.name === '🧩 Organisms'); await org.loadAsync();
const mol = figma.root.children.find((p) => p.name === '🧬 Molecules'); await mol.loadAsync();
const taskTable = org.findOne((n) => n.type === 'COMPONENT' && n.name === 'CO/Body/Task table');
const FIELD = mol.findOne((n) => n.type === 'COMPONENT_SET' && n.name === 'CO/Field');
for (const n of taskTable.children.filter((x) => x.name.startsWith('CC-17'))) n.remove(); // leftovers of a failed run

// a one-or-more-column NDBX table cloned from the Kit's detached table
async function table(name, cols, rows, opts = {}) {
  const t = taskTable.children[0].clone(); t.name = name; await loadAll(t);
  const columns = t.children.find((n) => n.name === 'Columns');
  while (columns.children.length > cols.length) columns.children[columns.children.length - 1].remove();
  cols.forEach((c, ci) => {
    const col = columns.children[ci];
    const pos = cols.length === 1 ? 'First' : ci === 0 ? 'First' : ci === cols.length - 1 ? 'Last' : 'Between';
    const kp = pk(col, 'Position'); if (kp) col.setProperties({ [kp]: pos });
    col.resize(c.w, col.height);
    const head = col.children[0]; const sk = pk(head, 'Sortable'); if (sk) head.setProperties({ [sk]: 'False' });
    const hc = head.children.find((n) => n.name === 'Content'); const h = hc.findOne((n) => n.type === 'TEXT'); h.characters = c.head;
    if (c.right) { h.textAlignHorizontal = 'RIGHT'; hc.layoutSizingHorizontal = 'FILL'; hc.primaryAxisAlignItems = 'MAX'; }
    col.children.slice(1).forEach((cell, ri) => {
      if (ri >= rows.length) { cell.visible = false; return; }
      if (cell.type !== 'INSTANCE') return;
      const sel = pk(cell, 'Selected'); if (sel) cell.setProperties({ [sel]: opts.selected === ri ? 'True' : 'False' });
      // after a Selected swap the cell's children are rebuilt: find Content by name, not by position
      const content = cell.children.find((n) => n.name === 'Content') || cell.children[0]; const ck = pk(content, 'Content Type'); if (ck) content.setProperties({ [ck]: 'Text' });
      const tx = content.findOne((n) => n.type === 'TEXT'); if (!tx) return; tx.characters = rows[ri][ci];
      if (c.right) { tx.textAlignHorizontal = 'RIGHT'; content.primaryAxisAlignItems = 'MAX'; }
    });
  });
  return t;
}

const page = figma.root.children.find((p) => p.name === '📕 3 · Showing data'); await figma.setCurrentPageAsync(page);
for (const o of page.children.filter((n) => n.name === 'Examples · CC-17')) o.remove();
const prev = page.children.find((n) => n.name === 'Examples · CC-10 and CC-11');
const sec = figma.createSection(); sec.name = 'Examples · CC-17'; page.appendChild(sec); sec.x = 8160; sec.y = prev ? prev.y + prev.height + 160 : 640;

const frame = box('HORIZONTAL', { name: 'CC-17 / List and detail · Do', itemSpacing: 32, paddingLeft: 32, paddingRight: 32, paddingTop: 32, paddingBottom: 48 });
frame.fillStyleId = WHITE; frame.cornerRadius = 8;

// list: 4 columns. Title, one primary action, a one-column table, the open row selected
const list = box('VERTICAL', { name: 'List · 4 columns', itemSpacing: 24 }); frame.appendChild(list); list.resize(373, 10); list.primaryAxisSizingMode = 'AUTO'; list.counterAxisSizingMode = 'FIXED';
const lhead = box('HORIZONTAL', { name: 'List header', counterAxisAlignItems: 'CENTER', primaryAxisAlignItems: 'SPACE_BETWEEN' }); list.appendChild(lhead); lhead.layoutSizingHorizontal = 'FILL';
lhead.appendChild(txt('Damaged items', 'Claims/Card title'));
const BTN = await figma.importComponentSetByKeyAsync('163b75417dea9630e4bd7e591863b5889c519824');
const btnVar = (props) => BTN.children.find((v) => Object.entries(props).every(([k, val]) => v.name.includes(`${k}=${val}`)));
const add = btnVar({ Size: 'Small Medium 👔', Type: 'Secondary', State: 'Default', Icon: 'None' }).createInstance(); lhead.appendChild(add); await loadAll(add); add.findOne((n) => n.type === 'TEXT').characters = 'Add item';
const lt = await table('CC-17 list', [{ head: 'Damaged item', w: 373 }], [["Kaufmann's Warehouse"], ["Kaufmann's Vehicles"], ["Kaufmann's Container Ship"], ["Kaufmann's Barge"]], { selected: 0 });
list.appendChild(lt); lt.layoutSizingHorizontal = 'FILL';

// detail: 8 columns. Title = the selected row's name, close, summary box, tabs, the area's content
const det = box('VERTICAL', { name: 'Detail · 8 columns', itemSpacing: 24 }); frame.appendChild(det); det.resize(779, 10); det.primaryAxisSizingMode = 'AUTO'; det.counterAxisSizingMode = 'FIXED';
const dhead = box('HORIZONTAL', { name: 'Detail header', counterAxisAlignItems: 'CENTER', primaryAxisAlignItems: 'SPACE_BETWEEN' }); det.appendChild(dhead); dhead.layoutSizingHorizontal = 'FILL';
dhead.appendChild(txt("Kaufmann's Warehouse", 'Claims/Card title'));
const MODAL = await figma.importComponentSetByKeyAsync('baccd70d53057b72e624923b811287ae5da8009e');
const tmp = MODAL.defaultVariant.createInstance(); const closeBtn = tmp.findOne((n) => n.type === 'INSTANCE' && n.name === 'Button' && n.parent.name === 'Close');
const close = closeBtn.mainComponent.createInstance(); close.setProperties(Object.fromEntries(Object.entries(closeBtn.componentProperties).filter(([, v]) => v.type === 'VARIANT').map(([k, v]) => [k, v.value])));
// a fresh Button instance keeps its default glyph (Download): swap the glyph to the modal's Close
for (const g of closeBtn.findAll((n) => n.type === 'INSTANCE' && n.name === '🔗 Icon')) { const d = close.findOne((n) => n.type === 'INSTANCE' && n.name === '🔗 Icon'); if (d) d.swapComponent(g.mainComponent); }
tmp.remove(); dhead.appendChild(close); close.name = 'Close (back to the full table)';
// summary box: at most 4 facts, status first, money per CC-10
const sum = box('HORIZONTAL', { name: 'Summary', itemSpacing: 32, paddingLeft: 16, paddingRight: 16, paddingTop: 16, paddingBottom: 16 }); det.appendChild(sum); sum.layoutSizingHorizontal = 'FILL';
sum.strokes = [{ type: 'SOLID', color: { r: 0.8, g: 0.8, b: 0.8 } }]; sum.strokeStyleId = G200; sum.strokeWeight = 1; sum.cornerRadius = 4;
const fv = (kind) => FIELD.children.find((v) => v.name.includes('Kind=' + kind) && !/Action=True/.test(v.name)) || FIELD.defaultVariant;
const facts = [['Status', 'Status'], ['Text', 'Section', 'Section 001'], ['Text', 'Limit', 'EUR 50,000.00'], ['Text', 'Reserve', 'EUR 12,500.00']];
for (const f of facts) {
  const i = fv(f[0]).createInstance(); sum.appendChild(i); await loadAll(i);
  const ts = i.findAll((n) => n.type === 'TEXT' && !(n.parent && n.parent.type === 'INSTANCE' && n.parent.name.includes('Badge')));
  if (f[0] === 'Status') { if (ts[0]) ts[0].characters = 'Status'; } else { if (ts[0]) ts[0].characters = f[1]; if (ts[1]) ts[1].characters = f[2]; }
}
// tabs: the areas of work on this item
const TABS = await figma.importComponentSetByKeyAsync('c6cc348689863b90ccf78ffd9c0b0417cb514b25');
const tabs = (TABS.children.find((v) => v.name.includes('Overflow=None')) || TABS.defaultVariant).createInstance(); det.appendChild(tabs); await loadAll(tabs); tabs.layoutSizingHorizontal = 'FILL'; tabs.name = 'Areas tabs';
const labels = ['Damage', 'Assessment', 'Financials', 'Documents'];
const tabItems = tabs.findAll((n) => n.type === 'INSTANCE' && /Tab/.test(n.name) && n.findOne((x) => x.type === 'TEXT'));
const top = tabItems.filter((t) => !tabItems.some((o) => o !== t && o.findOne((x) => x === t)));
top.forEach((t, i) => { if (i < labels.length) t.findOne((x) => x.type === 'TEXT').characters = labels[i]; else t.visible = false; });
// the area's content
const body = await table('CC-17 body', [{ head: 'Item', w: 300 }, { head: 'Description', w: 319 }, { head: 'Documents', w: 160, right: true }], [['Roof', 'Storm damage, north side', '3'], ['Stock', 'Water in the ground floor store', '1']]);
det.appendChild(body); body.layoutSizingHorizontal = 'FILL'; body.name = 'Area content';

sec.appendChild(frame); frame.x = 80; frame.y = 80; created.push(frame.id);
sec.resizeWithoutConstraints(frame.width + 160, frame.height + 160);
return { created, section: sec.id, tabs: top.length };
