// Screen map template: who owns which part of a Commercial Claims screen, and what we do with it.
// Runs inside use_figma; idempotent. Uses Doc/Zone and Doc/Owner row (Doc kit) over the greyscale
// skeleton 'Screen map / Claim page skeleton' on the Start here page. Facts: claims-champ-fe
// portal-frame + sidepanel + DEV shell-config (read 2026-11-26), claims-management navigation.json,
// master deck domain owners (17-09-2025). Anything not confirmed is grey and says so.
const MAP = {
  title: 'Claim page: who owns what',
  lead: 'Every part of a claim page, the team that builds it, and what we do with it. Blue is the CHAMP shell, green is us, yellow is another Commercial team, grey is not confirmed yet.',
  parts: [
    { n: 1, owner: 'Shell', target: ['System banner', 'Error banner'], merge: true, part: 'System and error banners', who: 'CHAMP shell', src: 'claims-champ-fe, portal-frame, announcements config', we: 'Context' },
    { n: 2, owner: 'Shell', target: 'Header', part: 'Header and its actions', who: 'CHAMP shell', src: 'claims-champ-fe; Account is the account-info MFE', we: 'Context' },
    { n: 3, owner: 'Not confirmed', target: 'Claim heading', part: 'Claim heading', who: 'Slot of the shell; Commercial MFE not confirmed', src: 'shell-config key claims (acm-core: case-info)', we: 'Context' },
    { n: 4, owner: 'Shell', target: 'Tab bar', part: 'Tab bar', who: 'CHAMP shell', src: 'shell-config tabNavigation; Commercial tab list not confirmed', we: 'Context' },
    { n: 5, owner: 'Claims', target: ['Widget 1', 'Widget 2'], part: 'Claims cards and pages', who: 'Rangers, Ninja (us)', src: 'claims-management: Claim overview, Sections, Loss information, Entities & Damages, Summary', we: 'We design' },
    { n: 6, owner: 'Other team', target: 'Widget 3', part: 'Financial summary', who: 'Finance: Avatar, Titans', src: 'finance-service (other repo)', we: 'We review' },
    { n: 7, owner: 'Other team', target: 'Widget 4', part: 'Recoveries', who: 'Recovery: Opal', src: 'other repo', we: 'We review' },
    { n: 8, owner: 'Other team', target: 'Widget 5', part: 'Litigation, provider', who: 'Nova', src: 'other repo', we: 'We review' },
    { n: 9, owner: 'Shell', target: 'Panel icons', part: 'Side panel frame and icons', who: 'CHAMP shell', src: 'claims-champ-fe, sidepanel, sidePanelNavigation', we: 'Context' },
    { n: 10, owner: 'Other team', target: 'Panel content', part: 'Tasks, notes, files, activity', who: 'Avengers (tasks), Diamond (notes, files, activity)', src: 'MFEs of those teams; AI summary not confirmed', we: 'Context' },
  ],
  widgetLabels: { 'Widget 1': 'Our cards: general information, status, tasks', 'Widget 2': 'Our card', 'Widget 3': 'Financial summary', 'Widget 4': 'Recoveries', 'Widget 5': 'Litigation' },
  notes: [
    { type: 'Decision', title: 'No left menu', body: 'The CHAMP shell has a header and a right side panel only. Pages are reached from the header, the dashboard and the claim tabs.' },
    { type: "Don't", title: 'Do not copy from the prototype', body: 'The prototype has a left sidebar, a DEV banner and a persona switch. None of them exist in production, so they never go into a design.' },
    { type: 'Note', title: 'Not confirmed yet', body: 'The Commercial tab list, the MFE in the claim heading and the team of each MFE are not written anywhere we can read. Grey until a team confirms.' },
    { type: 'Do', title: 'Map another screen', body: 'Duplicate this board, put the screen in place of the skeleton, drag Doc/Zone over each part, and fill one Doc/Owner row per number.' },
  ],
};
for (const s of ['Regular', 'Bold', 'SemiBold']) await figma.loadFontAsync({ family: 'Allianz Neo', style: s });
const kit = figma.root.children.find((p) => p.name === '🛠 Doc kit'); await kit.loadAsync();
const part = (name) => kit.findOne((n) => n.type === 'COMPONENT_SET' && n.name === name) || kit.findOne((n) => n.type === 'COMPONENT' && n.name === name);
const ZONE = part('Doc/Zone'), ROWC = part('Doc/Owner row'), NOTE = part('Doc/Note'), SECT = part('Doc/Section Label');
// the grey owner group reads as "Not confirmed" (renames the variant once)
for (const set of [ZONE, ROWC]) for (const v of set.children) if (v.name === 'Owner=Platform') v.name = 'Owner=Not confirmed';
ZONE.description = ZONE.description.replace('Platform = shared or external service', 'Not confirmed = owner not known yet');
const K = { white: '721338e17e2099ccc4bc543a63e0636368dd606f', g350: '625784790a9a97a576c7dcd5fc2875e1f912ba1d', g500: '49b96d2f6324e1ab1d780715046fa847b32a61c4' };
const SC = {}; const st = async (k) => (SC[k] ||= await figma.importStyleByKeyAsync(K[k])).id;
const TS = Object.fromEntries((await figma.getLocalTextStylesAsync()).map((s) => [s.name, s]));
const T = async (c, style, paint = 'g500', w) => { const t = figma.createText(); t.textStyleId = TS[style].id; t.characters = c; t.fillStyleId = await st(paint); if (w) { t.resize(w, t.height); t.textAutoResize = 'HEIGHT'; } return t; };
const box = (dir, p = {}) => { const f = figma.createAutoLayout(dir, p); f.fills = []; return f; };
const pk = (n, s) => Object.keys(n.componentProperties).find((k) => k.split('#')[0] === s);

const page = figma.root.children.find((p) => p.name === '📕 Cookbook · Start here'); await figma.setCurrentPageAsync(page);
const skel = page.children.find((n) => n.name === 'Screen map / Claim page skeleton');
for (const o of page.children.filter((n) => n.name === 'Screen map · Claim page')) o.remove();
// label the widgets with what they are
for (const [k, v] of Object.entries(MAP.widgetLabels)) { const w = skel.findOne((n) => n.name === k); const t = w && w.findOne((n) => n.type === 'TEXT'); if (t) t.characters = v; }

const board = box('VERTICAL', { name: 'Screen map · Claim page', itemSpacing: 48, paddingLeft: 80, paddingRight: 80, paddingTop: 64, paddingBottom: 80 }); board.fillStyleId = await st('white'); board.cornerRadius = 8;
const head = box('VERTICAL', { name: 'Header', itemSpacing: 12 }); board.appendChild(head);
head.appendChild(await T('Screen map', 'Doc/Label', 'g350'));
head.appendChild(await T(MAP.title, 'Doc/Title'));
head.appendChild(await T(MAP.lead, 'Doc/Lead', 'g500', 1120));
head.appendChild(await T('Sources: claims-champ-fe portal-frame, sidepanel and DEV shell-config (read 26-11-2026); claims-management navigation.json; Commercial Claims master deck, domain owners as of 17-09-2025.', 'Doc/Caption', 'g350', 1120));
const row = box('HORIZONTAL', { name: 'Map and owners', itemSpacing: 64 }); board.appendChild(row);
// the screen with zones
const canvas = figma.createFrame(); canvas.name = 'Screen'; canvas.fills = []; canvas.clipsContent = false; row.appendChild(canvas);
const shot = skel.clone(); canvas.appendChild(shot); shot.x = 0; shot.y = 0; canvas.resize(shot.width, shot.height);
const o = shot.absoluteBoundingBox;
for (const p of MAP.parts) {
  // several targets: one zone each with the same number (a union box would cover other parts), unless merge
  const nodes = [].concat(p.target).map((t) => shot.findOne((n) => n.name === t)).filter(Boolean); if (!nodes.length) continue;
  const boxes = p.merge ? [nodes.map((n) => n.absoluteBoundingBox).reduce((a, b) => ({ x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), width: Math.max(a.x + a.width, b.x + b.width) - Math.min(a.x, b.x), height: Math.max(a.y + a.height, b.y + b.height) - Math.min(a.y, b.y) }))] : nodes.map((n) => n.absoluteBoundingBox);
  for (const bb of boxes) {
    const z = ZONE.children.find((v) => v.name === 'Owner=' + p.owner).createInstance(); canvas.appendChild(z);
    const pad = 4; z.x = bb.x - o.x + pad; z.y = bb.y - o.y + pad; z.resize(bb.width - 2 * pad, bb.height - 2 * pad);
    z.setProperties({ [pk(z, 'Number')]: String(p.n) }); z.name = `Zone ${p.n} · ${p.part}`;
  }
}
// the owner list, grouped by owner
const list = box('VERTICAL', { name: 'Owners', itemSpacing: 32 }); row.appendChild(list);
const groups = [['Shell', 'CHAMP shell'], ['Claims', 'Us: Claims'], ['Other team', 'Other Commercial teams'], ['Not confirmed', 'Not confirmed']];
for (const [g, label] of groups) {
  const items = MAP.parts.filter((p) => p.owner === g); if (!items.length) continue;
  const grp = box('VERTICAL', { name: label, itemSpacing: 0 }); list.appendChild(grp);
  grp.appendChild(await T(label, 'Doc/Heading', 'g500'));
  for (const p of items) { const r = ROWC.children.find((v) => v.name === 'Owner=' + g).createInstance(); grp.appendChild(r);
    r.setProperties({ [pk(r, 'Number')]: String(p.n), [pk(r, 'Part')]: p.part, [pk(r, 'Owner')]: p.who, [pk(r, 'Source')]: p.src, [pk(r, 'We')]: p.we }); }
}
// read this first
const nr = box('HORIZONTAL', { name: 'Read this first', itemSpacing: 24, layoutWrap: 'WRAP', counterAxisSpacing: 24 }); board.appendChild(nr);
for (const n of MAP.notes) { const i = NOTE.children.find((v) => v.name === 'Type=' + n.type).createInstance(); i.setProperties({ [pk(i, 'Title')]: n.title, [pk(i, 'Body')]: n.body }); nr.appendChild(i); }
nr.resize(row.width, nr.height);
for (const c of canvas.children) { c.x += 16; c.y += 16; } canvas.resize(canvas.width + 32, canvas.height + 32); // room for the corner badges (auto layout clips)
page.appendChild(board); board.x = 0; board.y = skel.y; skel.x = -2000; skel.visible = true; // the skeleton stays as the source, parked to the left
return { board: board.id, w: Math.round(board.width), h: Math.round(board.height) };
