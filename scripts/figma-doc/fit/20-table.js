// Part 2: task table. Columns 108, 366, 97, 103, 114, 127, 91; header 47 (two 1 px borders inside); cells 56; text 16 in from the column edge (first column 8).
const tt = mustFind('CO/Body/Task table', M['CO/Body/Task table']);
const COLS = () => tt.findAll((x) => x.name === 'Column').slice(0, 7);
const W = [108, 366, 97, 103, 114, 127, 91];
COLS().forEach((c, i) => { try { c.resize(W[i], c.height); } catch (e) { log.push('column ' + i + ': ' + String(e).slice(0, 80)); } });
const headers = () => tt.findAll((x) => x.name === 'Header' && x.type === 'INSTANCE');
const sortGlyph = (ct) => ct.findOne((x) => x.name === 'Icon' && x.visible !== false);
// padding that makes every header 47 high: with a sort glyph 11 / 10, without 15 / 15. Forcing the height gave 56 (tried 2026-12-09), so the padding is what changes.
for (const h of headers()) await tryit('th', () => {
  const ct = h.findOne((x) => x.name === 'Content'), glyph = sortGlyph(ct);
  h.layoutSizingVertical = 'HUG';
  ct.paddingTop = glyph ? 11 : 15; ct.paddingBottom = glyph ? 10 : 15;
});
COLS().slice(1).forEach((col) => { for (const ct of col.findAll((x) => x.name === 'Content' && 'paddingLeft' in x)) { try { ct.paddingLeft = 16; } catch (e) { log.push('padding left: ' + String(e).slice(0, 80)); } } });
for (const c of tt.findAll((x) => x.name === 'Cell' && x.type === 'INSTANCE')) await tryit('cell', () => {
  const ct = c.findOne((x) => x.name === 'Content');
  if (ct) { const badge = !!ct.findOne((x) => /badge/i.test(x.name)); ct.paddingTop = badge ? 16 : 20; ct.paddingBottom = badge ? 16 : 19; }
  if (Math.round(c.height) !== 56) { c.layoutSizingVertical = 'FIXED'; c.resize(c.width, 56); }
});
// the prototype draws every header cell and the Action cells as white boxes; the Action cells are 56 high like the rest (the first came out 49)
await tryit('th and action fill', async () => {
  const w = await sid('Greyscale/White');
  for (const h of headers()) await h.setFillStyleIdAsync(w);
  for (const c of COLS()[6].children.slice(1)) { c.layoutSizingVertical = 'FIXED'; c.resize(c.width, 56); await c.setFillStyleIdAsync(w); }
});
