// Part 0 of scripts/figma-doc/fit-run.mjs: constants and helpers shared by every part (they run in one scope, in file order).
// Source of every number in the parts: docs/ux/measure/claim-overview.json (npm run figma:measure "Claim overview").
// (ASSUMPTION FV-3: the prototype is right, the Kit follows.)
// Library keys live here and nowhere else. They are NDBX library styles and icons.
const KEYS = { 'Greyscale/200': '8acaf42937cea1756062cae691cd58eb32cca67c', 'Greyscale/White': '721338e17e2099ccc4bc543a63e0636368dd606f', 'Primary/Action/500': 'a1e02d89e309430626504ca9d466572b1ff6f435', 'Primary/Action/600': 'd3b9cfaaab0bea4963f6649115b51879908129be', 'Greyscale/350': '625784790a9a97a576c7dcd5fc2875e1f912ba1d', 'Greyscale/450': 'cf20fd2e98818efa3980058a4b66128af1cba817', 'Greyscale/500': '49b96d2f6324e1ab1d780715046fa847b32a61c4' };
const ICONS = { grid: '730abfc4c1dc75620f3005a40db5eb9cb34c3d79', 'bell-o': '3583d0bbaaae67fe01a234005a96da1e40164d6c', setting: '04cd8df5a858c1275c02cf21d2a17dbc0fc88e5e', 'chevron-left': 'b3805ebc2f63999b7d0fa771eb6587aa006447b0', 'chevron-right': '00e86009493ef81315a52544f9dbca17c1330466', launch: 'be4faa3d08e8958f850888229d0dd77901fed8de', refresh: '3a1f855711ed0ad52def4b51bc03898c88966ddd', 'chevron-down': '2a2e1ba037cdb0f61fb424a6049c236cff5507b2' };
const SCREEN = 'Claim overview / CLM-2024-001';
const log = [];
const isMaster = (n) => n.type === 'COMPONENT_SET' || (n.type === 'COMPONENT' && n.parent.type !== 'COMPONENT_SET');
const M = {};
for (const p of figma.root.children) { await p.loadAsync(); for (const n of p.findAll((x) => isMaster(x) && x.name.startsWith('CO/'))) M[n.name] = n; }
const vars = (m) => (m.type === 'COMPONENT_SET' ? m.children : [m]);
const sid = async (k) => (await figma.importStyleByKeyAsync(KEYS[k])).id;
// a step that throws is written to `log`; the tail part fails the whole run when `log` is not empty
const tryit = async (label, fn) => { try { await fn(); } catch (e) { log.push(label + ': ' + String(e).slice(0, 140)); } };
const loadFonts = async (t) => { for (const f of t.getRangeAllFontNames(0, Math.max(1, t.characters.length))) await figma.loadFontAsync(f); };
const mustFind = (what, node) => { if (!node) throw new Error('not found: ' + what); return node; };
await figma.loadFontAsync({ family: 'Allianz Neo', style: 'SemiBold' });
