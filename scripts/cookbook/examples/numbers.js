// Builds the Kit pieces for cookbook CC-10 (numbers, empty values) and CC-11 (tables). Runs inside
// use_figma; paste as is. Idempotent: removes what it built before. Everything is a library or Kit
// instance; the only overrides are text, alignment, width and visibility (what the NDBX docs allow).
//   1. master CO/Summary Row (Molecules): Kind = Text | Amount | Total, built on NDBX Data Display
//      Horizontal Column; Amount and Total right-align the value, Total adds a divider and bold.
//   2. examples on DATA.page (the CC-10 page), section 'Examples · CC-10 and CC-11', frames named
//      'CC-10 / ...' and 'CC-11 / ...' that recipes.json refers to.
// Content lives in numbers.data.json (reviewed text); this script is the generator. Print with: node scripts/cookbook/cli.mjs example numbers
const DATA = __DATA__;
const DD_KEY = '7bc7072b2d461faca9a6483d6a5e44086f047844';
const SK = { g200: '8acaf42937cea1756062cae691cd58eb32cca67c', white: '721338e17e2099ccc4bc543a63e0636368dd606f' };
const SC = {}; const st = async (k) => (SC[k] ||= await figma.importStyleByKeyAsync(SK[k])).id;
for (const s of ['Regular', 'Bold', 'SemiBold']) await figma.loadFontAsync({ family: 'Allianz Neo', style: s });
const loadAll = async (n) => { for (const t of n.findAll ? n.findAll((x) => x.type === 'TEXT') : []) for (const g of t.getStyledTextSegments(['fontName'])) await figma.loadFontAsync(g.fontName); };
const setText = (t, s) => { t.characters = s; };
const box = (dir, p = {}) => { const f = figma.createAutoLayout(dir, p); f.fills = []; return f; };
const created = [];

// 1. CO/Summary Row
const mol = figma.root.children.find((p) => p.name === '🧬 Molecules'); await figma.setCurrentPageAsync(mol);
const molSec = mol.children.find((n) => n.type === 'SECTION' && n.name.startsWith('Masters'));
const oldRow = molSec.children.find((n) => n.name === 'CO/Summary Row'); if (oldRow) oldRow.remove();
const dd = await figma.importComponentSetByKeyAsync(DD_KEY);
const ddCol = dd.children.find((c) => c.name === 'Condensed=False, Layout=Horizontal Column, Content=Text');
const KINDS = DATA.kinds;
// NDBX Data Display (Horizontal Column) locks its label at 78 px in Figma ("cannot be overridden in an
// instance"), which cuts labels like "Paid to date:". The row is therefore built from the Kit text styles
// (Claims/Body, Claims/Body strong) and NDBX paint styles, like the other Kit masters. Code: nx-data-display.
const TS = Object.fromEntries((await figma.getLocalTextStylesAsync()).map((s) => [s.name, s]));
const g500 = await figma.importStyleByKeyAsync('49b96d2f6324e1ab1d780715046fa847b32a61c4');
const txt = (chars, style) => { const t = figma.createText(); t.textStyleId = TS[style].id; t.fillStyleId = g500.id; t.characters = chars; return t; };
const variants = [];
for (const K of KINDS) {
  const c = figma.createComponent(); c.name = 'Kind=' + K.kind; c.layoutMode = 'VERTICAL'; c.itemSpacing = 8; c.fills = [];
  c.resize(480, 10); c.counterAxisSizingMode = 'FIXED'; c.primaryAxisSizingMode = 'AUTO';
  if (K.total) { const line = figma.createFrame(); line.name = 'Divider'; line.resize(480, 1); line.fillStyleId = await st('g200'); c.appendChild(line); line.layoutSizingHorizontal = 'FILL'; }
  const row = box('HORIZONTAL', { name: 'Row', itemSpacing: 16 }); c.appendChild(row); row.layoutSizingHorizontal = 'FILL';
  const label = txt(K.label, 'Claims/Body strong'); label.name = 'Label'; row.appendChild(label); label.resize(200, label.height); label.textAutoResize = 'HEIGHT';
  const value = txt(K.value, K.total ? 'Claims/Body strong' : 'Claims/Body'); value.name = 'Value'; row.appendChild(value); value.layoutSizingHorizontal = 'FILL'; value.textAutoResize = 'HEIGHT';
  value.textAlignHorizontal = K.right ? 'RIGHT' : 'LEFT';
  const lp = c.addComponentProperty('Label', 'TEXT', K.label); label.componentPropertyReferences = { characters: lp };
  const vp = c.addComponentProperty('Value', 'TEXT', K.value); value.componentPropertyReferences = { characters: vp };
  variants.push(c);
}
const rowSet = figma.combineAsVariants(variants, molSec); rowSet.name = 'CO/Summary Row';
rowSet.layoutMode = 'VERTICAL'; rowSet.itemSpacing = 24; rowSet.paddingLeft = rowSet.paddingRight = rowSet.paddingTop = rowSet.paddingBottom = 32;
rowSet.primaryAxisSizingMode = 'AUTO'; rowSet.counterAxisSizingMode = 'AUTO';
for (const v of rowSet.children) { v.primaryAxisSizingMode = 'AUTO'; v.counterAxisSizingMode = 'FIXED'; }
rowSet.description = 'One label and value on one line (cookbook CC-10). Kind: Text = value left; Amount = value right-aligned, money as EUR 12,500.00; Total = divider above, bold, right-aligned. Label column 200, row at most 480 wide. Code: nx-data-display horizontal-columns.';
const molOthers = molSec.children.filter((n) => n.id !== rowSet.id);
rowSet.x = Math.max(...molOthers.map((n) => n.x + n.width)) + 80; rowSet.y = Math.min(...molOthers.map((n) => n.y));
if (rowSet.x + rowSet.width + 80 > molSec.width) molSec.resizeWithoutConstraints(rowSet.x + rowSet.width + 80, Math.max(molSec.height, rowSet.y + rowSet.height + 80));
created.push(rowSet.id);
const ROW = Object.fromEntries(rowSet.children.map((v) => [v.name.split('=')[1], v]));
const FIELD = (() => { const s = mol.findOne((n) => n.type === 'COMPONENT_SET' && n.name === 'CO/Field'); return s; })();

// 2. examples page and section
const page = figma.root.children.find((p) => p.name === DATA.page); await figma.setCurrentPageAsync(page);
const oldSec = page.children.find((n) => n.name === 'Examples · CC-10 and CC-11'); if (oldSec) oldSec.remove();
const sec = figma.createSection(); sec.name = 'Examples · CC-10 and CC-11'; page.appendChild(sec); const rec = page.children.find((n) => n.name.startsWith('Recipe')); sec.x = rec ? rec.x + rec.width + 160 : 1600; sec.y = 640;
let cursorY = 80;
const place = (f) => { sec.appendChild(f); f.x = 80; f.y = cursorY; cursorY += f.height + 120; created.push(f.id); };
const panel = async (name) => { const f = box('VERTICAL', { name, itemSpacing: 0, paddingLeft: 32, paddingRight: 32, paddingTop: 32, paddingBottom: 32 }); f.fillStyleId = await st('white'); f.cornerRadius = 8; return f; };

// summary rows: Do
const sumDo = await panel('CC-10 / Summary rows · Do'); sumDo.itemSpacing = 16;
// one block = one kind of value, and the amounts above a total must add up to it (12,500.00 - 4,000.00 - 250.00 = 8,250.00)
const sumRows = DATA.summaryDo;
for (const [k, l, v] of sumRows) { const r = ROW[k].createInstance(); sumDo.appendChild(r); const pk = (n) => Object.keys(r.componentProperties).find((x) => x.split('#')[0] === n); r.setProperties({ [pk('Label')]: l, [pk('Value')]: v }); }
place(sumDo);

// summary rows: Don't (values follow the label, mixed formats, as the apps do today)
const sumNo = await panel("CC-10 / Summary rows · Don't"); sumNo.itemSpacing = 16;
const ddInline = dd.children.find((c) => c.name === 'Condensed=False, Layout=Horizontal Inline, Content=Text');
for (const [l, v] of DATA.summaryDont) { // mixed kinds, no line up, total does not add up
  const r = ddInline.createInstance(); sumNo.appendChild(r); await loadAll(r);
  r.findOne((n) => n.type === 'TEXT' && n.name === 'Label').characters = l; r.findOne((n) => n.type === 'TEXT' && n.name === 'Value').characters = v;
}
place(sumNo);

// stacked fields: Do (everything left, ids are text)
if (FIELD) {
  const grid = await panel('CC-10 / Stacked fields · Do'); grid.layoutMode = 'HORIZONTAL'; grid.layoutWrap = 'WRAP'; grid.itemSpacing = 48; grid.counterAxisSpacing = 24; grid.resize(720, 10); grid.primaryAxisSizingMode = 'FIXED'; grid.counterAxisSizingMode = 'AUTO';
  const textVar = FIELD.children.find((v) => /Kind=Text/.test(v.name) && !/Action=True/.test(v.name)) || FIELD.defaultVariant;
  for (const [l, v] of DATA.fields) {
    const f = textVar.createInstance(); grid.appendChild(f); await loadAll(f); f.resize(300, f.height);
    const texts = f.findAll((n) => n.type === 'TEXT'); if (texts[0]) texts[0].characters = l; if (texts[1]) texts[1].characters = v;
  }
  place(grid);
}

// tables, cloned from the Kit's detached NDBX table so cells stay NDBX
const org = figma.root.children.find((p) => p.name === '🧩 Organisms'); await org.loadAsync();
const taskTable = org.findOne((n) => n.type === 'COMPONENT' && n.name === 'CO/Body/Task table');
for (const n of taskTable.children.filter((x) => x.name.startsWith('CC-11 /'))) n.remove(); // leftovers of a failed run
async function table(name, cols, rows, opts = {}) {
  const t = taskTable.children[0].clone(); t.name = name; await loadAll(t); // placed: appended by the caller
  const columns = t.children.find((n) => n.name === 'Columns');
  while (columns.children.length > cols.length) columns.children[columns.children.length - 1].remove();
  cols.forEach((c, ci) => {
    const col = columns.children[ci];
    const pos = ci === 0 ? 'First' : ci === cols.length - 1 ? 'Last' : 'Between';
    const pk = Object.keys(col.componentProperties).find((k) => k.startsWith('Position')); if (pk) col.setProperties({ [pk]: pos });
    col.resize(c.w, col.height); // after the variant swap, which resets the width
    const head = col.children[0], hContent = head.children.find((n) => n.name === 'Content');
    const sk = Object.keys(head.componentProperties).find((k) => k.startsWith('Sortable')); if (sk) head.setProperties({ [sk]: 'False' });
    // text first, then the frame: changing a nested frame's layout rebuilds its children (stale ids)
    const h = hContent.findOne((n) => n.type === 'TEXT'); h.characters = c.head;
    if (c.right && !opts.wrong) { h.textAlignHorizontal = 'RIGHT'; hContent.layoutSizingHorizontal = 'FILL'; hContent.primaryAxisAlignItems = 'MAX'; }
    const cells = col.children.slice(1);
    cells.forEach((cell, ri) => {
      if (ri >= rows.length) { cell.visible = false; return; }
      const content = cell.children[0];
      const ck = Object.keys(content.componentProperties).find((k) => k.startsWith('Content Type')); if (ck) content.setProperties({ [ck]: 'Text' });
      const txt = content.findOne((n) => n.type === 'TEXT'); txt.characters = rows[ri][ci];
      if (opts.total && ri === rows.length - 1) txt.fontName = { family: 'Allianz Neo', style: 'Bold' };
      if (c.right && !opts.wrong) { txt.textAlignHorizontal = 'RIGHT'; content.primaryAxisAlignItems = 'MAX'; }
    });
  });
  const f = await panel(name); f.appendChild(t); t.layoutSizingHorizontal = 'HUG';
  return f;
}
for (const T of DATA.tables) place(await table(T.name, T.cols, T.rows, T.opts || {}));

sec.resizeWithoutConstraints(Math.max(...sec.children.map((n) => n.x + n.width)) + 80, cursorY);
return { created, section: sec.id, rowSet: rowSet.id };
