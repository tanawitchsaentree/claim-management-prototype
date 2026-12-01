// Draws the three dashboard concepts for BMPCC-22395 (Claims Manager dashboard) on the Kit Screens page.
// Runs inside use_figma; paste as is. Idempotent: each concept's section is removed and rebuilt by name.
// Then annotate each one: node scripts/figma-doc.mjs screen "BMPCC-22395 concept A" (and B, C).
// Content is example data in the shape of the ticket (counts 18 / 8 / 5 / 4 / 3 from AC-01). Everything is a Kit
// instance (CO/App Shell, CO/Card Header, the Kit table) or a drawn frame that uses Kit text and paint styles.
// ASSUMPTION [C22395-1]: the Kit has no number tile and no flag chip, so tiles are drawn frames and flags are table text.
// ASSUMPTION [C22395-4]: cards are drawn frames with a CO/Card Header instance, not CO/Card instances. Tried 1 Dec 2026: a Task table inside a CO/Card instance does not keep column widths (headers clip, amounts overlap), so the drawn card was kept. figma-doc audit therefore lists the Content children as 'not a kit instance'.
// ASSUMPTION [C22395-2]: row counts are capped by the Kit table's row slots (read at run time, returned as `capacity`).
for (const s of ['Regular', 'Bold', 'SemiBold']) await figma.loadFontAsync({ family: 'Allianz Neo', style: s });
const loadAll = async (n) => { for (const t of n.findAll((x) => x.type === 'TEXT')) for (const g of t.getStyledTextSegments(['fontName'])) await figma.loadFontAsync(g.fontName); };
const box = (dir, p = {}) => { const f = figma.createAutoLayout(dir, p); f.fills = []; return f; };
const sty = async (k) => (await figma.importStyleByKeyAsync(k)).id;
const WHITE = await sty('721338e17e2099ccc4bc543a63e0636368dd606f'), G200 = await sty('8acaf42937cea1756062cae691cd58eb32cca67c'), G500 = await sty('49b96d2f6324e1ab1d780715046fa847b32a61c4');
const TS = Object.fromEntries((await figma.getLocalTextStylesAsync()).map((s) => [s.name, s]));
const txt = (c, style = 'Claims/Body') => { const t = figma.createText(); t.textStyleId = TS[style].id; t.fillStyleId = G500; t.characters = c; return t; };
const pk = (n, s) => (n.type === 'INSTANCE' ? Object.keys(n.componentProperties).find((k) => k.split('#')[0] === s) : undefined);
const pageOf = async (name) => { const p = figma.root.children.find((x) => x.name === name); await p.loadAsync(); return p; };
const org = await pageOf('🧩 Organisms'), mol = await pageOf('🧬 Molecules'), tpl = await pageOf('🖼 Templates');
const SHELL = tpl.findOne((n) => n.type === 'COMPONENT' && n.name === 'CO/App Shell');
const taskTable = org.findOne((n) => n.type === 'COMPONENT' && n.name === 'CO/Body/Task table');
const CARD_HEADER = mol.findOne((n) => n.type === 'COMPONENT_SET' && n.name === 'CO/Card Header');
const BTN = await figma.importComponentSetByKeyAsync('163b75417dea9630e4bd7e591863b5889c519824');
for (const n of taskTable.children.filter((x) => x.name.startsWith('C22395'))) n.remove(); // leftovers of a failed run
const capacity = taskTable.children[0].findOne((n) => n.name === 'Columns').children[0].children.length - 1;

const D = {
  heading: ['Claims Manager dashboard', 'Tobias Grau, Property claims team. Example data.'],
  counts: [['Open', '18'], ['Need attention', '8'], ['Overdue', '5'], ['High value', '4'], ['For review', '3']],
  // ASSUMPTION [C22395-3]: the Kit table has 5 row slots, so the example team is 4 members plus the team queue (sums: 18 open, 8 need attention). The real team has 6.
  team: [['Mara', '5', '3'], ['Lena', '4', '2'], ['Nina', '4', '1'], ['Sabine (out of office)', '2', '0'], ['Team queue', '3', '2']],
  flagged: [
    ['CLM-2024-016', 'Lena', 'Overdue', 'EUR 312,000.00', '2 days ago'],
    ['CLM-2024-044', 'Mara', 'Overdue, high value', 'EUR 480,000.00', 'Today'],
    ['CLM-2024-057', 'Team queue', 'For review', 'EUR 96,500.00', '3 days ago'],
    ['CLM-2024-063', 'Nina', 'High value', 'EUR 255,000.00', 'Yesterday'],
    ['CLM-2024-071', 'Dirk', 'Overdue', 'EUR 41,200.00', '5 days ago'],
  ],
  mine: [['CLM-2024-021', 'Overdue', 'EUR 18,900.00'], ['CLM-2024-102', 'High value', 'EUR 274,000.00']],
};

async function table(name, cols, rows) {
  const t = taskTable.children[0].clone(); t.name = name; await loadAll(t); // placed: appended by the caller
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
      const sel = pk(cell, 'Selected'); if (sel) cell.setProperties({ [sel]: 'False' });
      const content = cell.children.find((n) => n.name === 'Content') || cell.children[0]; const ck = pk(content, 'Content Type'); if (ck) content.setProperties({ [ck]: 'Text' });
      const tx = content.findOne((n) => n.type === 'TEXT'); if (!tx) return; tx.characters = rows[ri][ci];
      if (c.right) { tx.textAlignHorizontal = 'RIGHT'; content.primaryAxisAlignItems = 'MAX'; }
    });
  });
  return t;
}

// a white card: Card Header instance (title only) and the body appended by the caller
async function card(name, title, outerW) {
  const f = box('VERTICAL', { name, itemSpacing: 16, paddingLeft: 24, paddingRight: 24, paddingTop: 24, paddingBottom: 24 });
  f.fillStyleId = WHITE; f.strokes = [{ type: 'SOLID', color: { r: 0.8, g: 0.8, b: 0.8 } }]; f.strokeStyleId = G200; f.strokeWeight = 1; f.cornerRadius = 4;
  f.resize(outerW, 10); f.primaryAxisSizingMode = 'AUTO'; f.counterAxisSizingMode = 'FIXED';
  const h = CARD_HEADER.children.find((v) => v.name.includes('Type=Static')).createInstance(); f.appendChild(h); await loadAll(h);
  const tk = pk(h, 'Title'); if (tk) h.setProperties({ [tk]: title });
  for (const s of ['Action link', 'More menu']) { const k = pk(h, s); if (k) h.setProperties({ [k]: false }); }
  h.layoutSizingHorizontal = 'FILL'; h.name = 'Header · ' + title;
  return f;
}
const tile = (label, value, on) => {
  const f = box('VERTICAL', { name: 'Count · ' + label, itemSpacing: 4, paddingLeft: 16, paddingRight: 16, paddingTop: 16, paddingBottom: 16 });
  f.fillStyleId = WHITE; f.strokes = [{ type: 'SOLID', color: { r: 0.8, g: 0.8, b: 0.8 } }]; f.strokeStyleId = on ? G500 : G200; f.strokeWeight = on ? 2 : 1; f.cornerRadius = 4;
  f.appendChild(txt(value, 'Claims/Kit heading')); f.appendChild(txt(label)); return f;
};
const btn = async (label, type = 'Secondary') => {
  const b = BTN.children.find((v) => ['Size=Small Medium 👔', 'Type=' + type, 'State=Default', 'Icon=None'].every((p) => v.name.includes(p))).createInstance(); await loadAll(b);
  b.findOne((n) => n.type === 'TEXT').characters = label; return b;
};
const head = (title, sub) => { const h = box('VERTICAL', { name: 'Page heading', itemSpacing: 4 }); h.appendChild(txt(title, 'Claims/Kit heading')); h.appendChild(txt(sub)); return h; };

const flagCols = (w) => [{ head: 'Claim', w: w[0] }, { head: 'Handler', w: w[1] }, { head: 'Why flagged', w: w[2] }, { head: 'Loss amount', w: w[3], right: true }, { head: 'Updated', w: w[4] }];
const CONCEPTS = [
  { key: 'A', title: 'Numbers first', build: async (c) => {
    c.appendChild(head(...D.heading));
    const row = box('HORIZONTAL', { name: 'Counts row', itemSpacing: 16 }); c.appendChild(row); row.layoutSizingHorizontal = 'FILL';
    D.counts.forEach(([l, v], i) => { const t = tile(l, v, i === 1); row.appendChild(t); t.layoutSizingHorizontal = 'FILL'; });
    const tw = await card('Team workload', 'Team workload', 1040); c.appendChild(tw); tw.layoutSizingHorizontal = 'FILL';
    const tt = await table('C22395 team', [{ head: 'Member', w: 340 }, { head: 'Open', w: 140, right: true }, { head: 'Need attention', w: 180, right: true }, { head: 'Action', w: 332 }], D.team.map((r) => [...r, 'View claims']));
    tw.appendChild(tt); tt.layoutSizingHorizontal = 'FILL'; tt.name = 'Team list';
    const fl = await card('Flagged claims', 'Flagged claims', 1040); c.appendChild(fl); fl.layoutSizingHorizontal = 'FILL';
    const ft = await table('C22395 flagged', flagCols([140, 140, 280, 200, 232]), D.flagged); fl.appendChild(ft); ft.layoutSizingHorizontal = 'FILL'; ft.name = 'Flagged list';
    const my = await card('My claims', 'My claims', 1040); c.appendChild(my); my.layoutSizingHorizontal = 'FILL';
    const mt = await table('C22395 mine', [{ head: 'Claim', w: 300 }, { head: 'Flag', w: 400 }, { head: 'Loss amount', w: 292, right: true }], D.mine); my.appendChild(mt); mt.layoutSizingHorizontal = 'FILL'; mt.name = 'My claims list';
  } },
  { key: 'B', title: 'Team first', build: async (c) => {
    c.appendChild(head(...D.heading));
    const line = box('HORIZONTAL', { name: 'Count line', itemSpacing: 24 }); c.appendChild(line);
    D.counts.forEach(([l, v]) => line.appendChild(txt(v + ' ' + l.toLowerCase())));
    const split = box('HORIZONTAL', { name: 'Team and member claims', itemSpacing: 16 }); c.appendChild(split); split.layoutSizingHorizontal = 'FILL';
    const tw = await card('Team workload', 'Team workload', 380); split.appendChild(tw);
    const tt = await table('C22395 team', [{ head: 'Member', w: 200 }, { head: 'Need attention', w: 132, right: true }], D.team.map((r) => [r[0], r[2]])); tw.appendChild(tt); tt.layoutSizingHorizontal = 'FILL'; tt.name = 'Team list';
    const mc = await card('Member claims', 'Lena, open claims', 644); split.appendChild(mc); mc.layoutSizingHorizontal = 'FILL';
    const link = await btn('View whole team', 'Tertiary').catch(() => btn('View whole team')); mc.appendChild(link);
    const ct = await table('C22395 member', [{ head: 'Claim', w: 130 }, { head: 'Why flagged', w: 190 }, { head: 'Loss amount', w: 150, right: true }, { head: 'Updated', w: 126 }],
      [['CLM-2024-016', 'Overdue', 'EUR 312,000.00', '2 days ago'], ['CLM-2024-088', 'None', 'EUR 22,400.00', 'Yesterday'], ['CLM-2024-091', 'For review', 'EUR 67,800.00', 'Today']]);
    mc.appendChild(ct); ct.layoutSizingHorizontal = 'FILL'; ct.name = 'Member claims list';
    const my = await card('My claims', 'My claims', 1040); c.appendChild(my); my.layoutSizingHorizontal = 'FILL';
    const mt = await table('C22395 mine', [{ head: 'Claim', w: 300 }, { head: 'Flag', w: 400 }, { head: 'Loss amount', w: 292, right: true }], D.mine); my.appendChild(mt); mt.layoutSizingHorizontal = 'FILL'; mt.name = 'My claims list';
  } },
  { key: 'C', title: 'Worklist first', build: async (c) => {
    c.appendChild(head(...D.heading));
    const fr = box('HORIZONTAL', { name: 'Filter row', itemSpacing: 16, counterAxisAlignItems: 'CENTER' }); c.appendChild(fr);
    for (const l of ['Member: All', 'Status: Open', 'Flag: Any']) fr.appendChild(await btn(l));
    fr.appendChild(txt('8 of 18 open claims need attention'));
    const wl = await card('Needs attention', 'Needs attention', 1040); c.appendChild(wl); wl.layoutSizingHorizontal = 'FILL';
    const wt = await table('C22395 worklist', flagCols([130, 130, 300, 190, 242]), D.flagged); wl.appendChild(wt); wt.layoutSizingHorizontal = 'FILL'; wt.name = 'Needs attention list';
    const low = box('HORIZONTAL', { name: 'Team and my claims', itemSpacing: 16 }); c.appendChild(low); low.layoutSizingHorizontal = 'FILL';
    const tw = await card('Team workload', 'Team workload', 512); low.appendChild(tw); tw.layoutSizingHorizontal = 'FILL';
    const tt = await table('C22395 team', [{ head: 'Member', w: 200 }, { head: 'Open', w: 100, right: true }, { head: 'Need attention', w: 164, right: true }], D.team.map((r) => [r[0], r[1], r[2]])); tw.appendChild(tt); tt.layoutSizingHorizontal = 'FILL'; tt.name = 'Team list';
    const my = await card('My claims', 'My claims', 512); low.appendChild(my); my.layoutSizingHorizontal = 'FILL';
    const mt = await table('C22395 mine', [{ head: 'Claim', w: 150 }, { head: 'Flag', w: 154 }, { head: 'Loss amount', w: 160, right: true }], D.mine); my.appendChild(mt); mt.layoutSizingHorizontal = 'FILL'; mt.name = 'My claims list';
  } },
];

const page = await pageOf('📄 Screens'); await figma.setCurrentPageAsync(page);
const names = CONCEPTS.map((k) => `BMPCC-22395 concept ${k.key} · ${k.title} · annotated`);
for (const o of page.children.filter((n) => names.includes(n.name))) o.remove();
let y = Math.max(...page.children.filter((n) => n.type === 'SECTION').map((s) => s.y + s.height), 0) + 160;
const out = [];
for (const k of CONCEPTS) {
  const sec = figma.createSection(); sec.name = `BMPCC-22395 concept ${k.key} · ${k.title} · annotated`; page.appendChild(sec); sec.x = -80; sec.y = y;
  const frame = figma.createFrame(); frame.name = `Concept ${k.key} / ${k.title}`; frame.fills = []; frame.clipsContent = true; frame.resize(1440, 1200);
  const shell = SHELL.createInstance(); frame.appendChild(shell); shell.x = 0; shell.y = 0;
  const content = box('VERTICAL', { name: 'Content', itemSpacing: 16 }); frame.appendChild(content); content.x = 312; content.y = 88; content.resize(1040, 10); content.primaryAxisSizingMode = 'AUTO'; content.counterAxisSizingMode = 'FIXED'; content.clipsContent = true;
  await k.build(content);
  const H = Math.round(content.height + 88 + 48);
  frame.resize(1440, H); shell.resize(1440, H);
  sec.appendChild(frame); frame.x = 80; frame.y = 80; sec.resizeWithoutConstraints(frame.width + 160, frame.height + 160); sec.resizeWithoutConstraints(2280, frame.height + 160);
  out.push({ key: k.key, section: sec.id, frame: frame.id, h: H }); y += sec.height + 160;
}
return { capacity, out };
