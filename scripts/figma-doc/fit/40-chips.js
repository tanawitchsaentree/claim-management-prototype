// Part 4: chips. The prototype's chips use its own status tokens (src/styles/_status-tokens.scss: --claim-status-open-bg #dce9f8 blue,
// --task-status-done-bg / --claim-status-bound-bg #d4edda green), not the NDBX badge styles. Two local paint styles carry them
// (owner and source: docs/figma-kit-styles.md). A chip is found by the words in it, never by its old colour, so an NDBX colour change cannot break the match.
const hexOf = (n) => { const f = (n.fills || []).find((x) => x.type === 'SOLID' && x.visible !== false); return f ? [f.color.r, f.color.g, f.color.b].map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('') : null; };
const paintStyle = async (name, hex) => {
  const s = (await figma.getLocalPaintStylesAsync()).find((x) => x.name === name) || figma.createPaintStyle();
  s.name = name; s.paints = [{ type: 'SOLID', color: { r: parseInt(hex.slice(0, 2), 16) / 255, g: parseInt(hex.slice(2, 4), 16) / 255, b: parseInt(hex.slice(4, 6), 16) / 255 } }];
  return s;
};
const CHIP_BLUE = (await paintStyle('Claims/Chip blue', 'dce9f8')).id, CHIP_GREEN = (await paintStyle('Claims/Chip green', 'd4edda')).id;
const BLUE_WORDS = ['Open', 'In progress'], GREEN_WORDS = ['Done', 'Low risk', 'Risk 1/5', 'Risk 2/5'];
// chip heights in the prototype: Open 21, Low risk 23, the rest 24 (text 17 high, so the padding is what is left)
const CHIP_H = { Open: 21, 'In progress': 21, 'Low risk': 23 };
let chips = 0;
for (const nm of ['CO/Status Badge', 'CO/Body/Task table', 'CO/Field']) for (const v of vars(M[nm])) for (const b of v.findAll((x) => x.type === 'INSTANCE' && x.name === '🧬 Badge')) await tryit('chip', async () => {
  const words = (b.findAll((x) => x.type === 'TEXT')[0] || {}).characters;
  const style = BLUE_WORDS.includes(words) ? CHIP_BLUE : GREEN_WORDS.includes(words) ? CHIP_GREEN : null;
  if (style) { await b.setFillStyleIdAsync(style); chips++; }
  if (nm !== 'CO/Body/Task table' && words) { const pad = ((CHIP_H[words] || 24) - 17) / 2; b.paddingTop = pad; b.paddingBottom = pad; }
});
