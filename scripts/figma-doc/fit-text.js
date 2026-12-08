// Fits the Kit masters' text to what the prototype really renders. Runs inside use_figma, idempotent.
// Source of every number: docs/ux/measure/claim-overview.json (node scripts/figma-verify.mjs measure "Claim overview"),
// found by node scripts/figma-verify.mjs diff: the Kit used the NDBX library's own 16 px body text and 20 px
// card titles, the prototype renders 14 px body text, 16 px card titles, 12 px muted table headings, links in
// Primary/Action/500 and chip text in the chip's own dark colour. (ASSUMPTION FV-3: the prototype is right, the Kit follows.)
// Re-run after any change to a master. Verify with figma-verify.mjs.
const KEYS = { 'Primary/Action/600': 'd3b9cfaaab0bea4963f6649115b51879908129be', 'Signal/Success/650': '794f80dc42d164e68f7d8b87c8c2e1206ca6e1d9', 'Signal/Success/600': '7e04c24ea24c5fe2314e8b5739210957c4372c00', 'Primary/Action/500': 'a1e02d89e309430626504ca9d466572b1ff6f435', 'Greyscale/350': '625784790a9a97a576c7dcd5fc2875e1f912ba1d', 'Greyscale/450': 'cf20fd2e98818efa3980058a4b66128af1cba817', 'Greyscale/500': '49b96d2f6324e1ab1d780715046fa847b32a61c4' };
const FAM = 'Allianz Neo';
const log = [];
const isMaster = (n) => n.type === 'COMPONENT_SET' || (n.type === 'COMPONENT' && n.parent.type !== 'COMPONENT_SET');
const masters = {};
for (const p of figma.root.children) { await p.loadAsync(); for (const n of p.findAll((x) => isMaster(x) && x.name.startsWith('CO/'))) masters[n.name] = n; }
const styleId = async (name) => (await figma.importStyleByKeyAsync(KEYS[name])).id;
const LINK = await styleId('Primary/Action/500');
let MUTED = null;
for (const k of ['Greyscale/350', 'Greyscale/450', 'Greyscale/500']) { const s = await figma.importStyleByKeyAsync(KEYS[k]); const c = s.paints[0].color; if (Math.abs(c.r * 255 - 0x76) < 3 && Math.abs(c.g * 255 - 0x76) < 3) MUTED = s.id; }
const loaded = new Set();
const font = async (style) => { if (!loaded.has(style)) { await figma.loadFontAsync({ family: FAM, style }); loaded.add(style); } };
const ancestors = (t, stop) => { const a = []; for (let p = t.parent; p && p !== stop; p = p.parent) a.push(p.name); return a; };
const hexOf = (n) => { const f = (n.fills || []).find((x) => x.type === 'SOLID' && x.visible !== false); return f ? [f.color.r, f.color.g, f.color.b].map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('') : null; };
async function fit(t, { fs, lh, weight, fill }) {
  for (const f of t.getRangeAllFontNames(0, Math.max(1, t.characters.length))) await figma.loadFontAsync(f);
  if (weight) { await font(weight); t.fontName = { family: FAM, style: weight }; }
  if (fs) t.fontSize = fs;
  if (lh) t.lineHeight = { unit: 'PIXELS', value: lh };
  if (fill) await t.setFillStyleIdAsync(fill);
}
// chip background in the Kit -> an NDBX style close to the chip's dark text in the prototype (#006192 on blue, #155724 on green)
const chipText = { cfe9ee: await styleId('Primary/Action/600'), e3ebaf: await styleId('Signal/Success/650') };
const GREEN = chipText.e3ebaf;
let n = 0;
for (const [name, m] of Object.entries(masters)) {
  const variants = m.type === 'COMPONENT_SET' ? m.children : [m];
  for (const v of variants) {
    for (const t of v.findAll((x) => x.type === 'TEXT')) {
      const up = ancestors(t, v); const inLink = up.some((a) => /link/i.test(a)); const inBtn = up.some((a) => /button/i.test(a));
      let r = null;
      if (name === 'CO/Field') r = inLink ? { fs: 14, lh: 17, weight: 'Regular', fill: LINK } : t.name === 'Label' ? { fs: 14, lh: 17, weight: 'SemiBold' } : { fs: 14, lh: 17, weight: 'Regular' };
      else if (name === 'CO/Status Badge') r = { fs: 14, lh: 24, weight: v.name.includes('Risk') ? 'SemiBold' : 'Regular' };
      else if (name === 'CO/Nav Item') r = { fs: 14, lh: 17, weight: v.name.includes('State=Active') ? 'SemiBold' : 'Regular' };
      else if (name === 'CO/Card Header' || name === 'CO/Card') r = t.name === 'Title' ? { fs: 16, lh: 20, weight: 'Bold' } : inLink ? { fs: 14, lh: 17, weight: 'SemiBold' } : null;
      else if (name.startsWith('CO/Body/')) {
        if (inBtn) r = { fs: 14, lh: 17, weight: 'SemiBold' };
        else if (name.endsWith('Task table')) r = t.name === 'Heading' ? { fs: 12, lh: 15, weight: 'SemiBold', fill: MUTED } : up.some((a) => /badge/i.test(a)) ? { fs: 14, lh: 24, weight: 'Regular', fill: GREEN } : inLink ? { fs: 14, lh: 17, weight: t.characters.startsWith('TSK') ? 'Regular' : 'SemiBold', fill: LINK } : { fs: 14, lh: 17, weight: 'Regular' };
      } else if (name === 'CO/App Shell') {
        if (t.name === 'Input') r = { fs: 14, lh: 17, weight: 'Light', fill: MUTED };
        else if (t.characters === 'MM') r = { fs: 14, lh: 17, weight: 'SemiBold' };
      }
      if (!r) continue;
      try { await fit(t, r); n++; } catch (e) { log.push(`${name} / ${t.name}: ${String(e).slice(0, 80)}`); }
    }
  }
}
// chip text: the Kit chip is a pale NDBX badge, the prototype's chip text is dark green or blue; read the chip's own fill
const badge = masters['CO/Status Badge'];
for (const v of badge.children) {
  const bgNode = v.findAll((x) => (x.type === 'FRAME' || x.type === 'INSTANCE') && (x.fills || []).some((f) => f.type === 'SOLID' && f.visible !== false))[0];
  const bg = bgNode ? hexOf(bgNode) : null;
  const want = bg && chipText[bg];
  if (!want) continue;
  for (const t of v.findAll((x) => x.type === 'TEXT')) { await t.setFillStyleIdAsync(want); n++; }
}
// setting size and weight by hand detaches the text style, and the audit wants every master text styled:
// two local styles that carry the prototype's numbers (16/20 bold card title, 14/17 body) are re-applied last
const mkStyle = async (name, style, size, lh) => { await figma.loadFontAsync({ family: FAM, style }); const s = (await figma.getLocalTextStylesAsync()).find((x) => x.name === name) || figma.createTextStyle(); s.name = name; s.fontName = { family: FAM, style }; s.fontSize = size; s.lineHeight = { unit: 'PIXELS', value: lh }; return s; };
const TITLE = await mkStyle('Claims/Prototype card title', 'Bold', 16, 20), BODY = await mkStyle('Claims/Prototype body', 'Regular', 14, 17);
for (const nm of ['CO/Card Header', 'CO/Body/Text + Button']) {
  const m = masters[nm];
  for (const v of (m.type === 'COMPONENT_SET' ? m.children : [m])) for (const t of v.findAll((x) => x.type === 'TEXT')) {
    if (ancestors(t, v).some((a) => /button|link/i.test(a))) continue;
    if (t.name === 'Title') await t.setTextStyleIdAsync(TITLE.id); else if (t.name === 'Body text') await t.setTextStyleIdAsync(BODY.id);
  }
}
return { texts: n, muted: !!MUTED, log };
