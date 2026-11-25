#!/usr/bin/env node
// Builds docs/figma-library/catalog.json: which Figma library component, style and variable
// to use for each NDBX piece of the prototype, so a Figma build places real library instances
// instead of drawing boxes. See docs/figma-library/README.md for the full refresh loop.
//
//   node scripts/figma-catalog.mjs build          merge raw/*.json into catalog.json
//   node scripts/figma-catalog.mjs probe [n]      print a use_figma script that reads variant
//                                                 props of mapped components (batch n, 15 per batch)
//   node scripts/figma-catalog.mjs coverage       list nx tags in src/app that have no mapping
//   node scripts/figma-catalog.mjs prelude <tag..> print helper JS to paste at the top of a use_figma
//                                                 build: only the keys those tags need (stays small)
//
// Raw inputs (saved MCP results, never hand-edited):
//   raw/search-*.json   search_design_system results  {results:[{query, components|styles|variables}]}
//   raw/probe-*.json    use_figma probe results       {components:[{key, props, texts, ...}]}
//   raw/ndbx-web-library-file.json  read-only scan of the NDBX Web library file: pages, page
//                       convention, documented rules, Expert blueprints (ready-made compositions)
//   raw/a1-variables-index.json  teamLibrary index    {collections:[{lib, col, colKey, count, families}]}
//   (A1 variables are resolved by NAME at build time, so no per-variable key goes stale.)
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { execSync } from 'node:child_process';

const DIR = new URL('../docs/figma-library/', import.meta.url);
const RAW = new URL('raw/', DIR);

// Prototype tag -> Figma component name in "NDBX 🌎 Web". 👔 = Expert (what the prototype runs,
// NxExpertModule), 🛍 = Retail: never pick 🛍. Names must match the library exactly.
// ASSUMPTION [FC-1]: nx-message maps to Inline Notification (Message Banner is the page-wide one).
// ASSUMPTION [FC-2]: nx-multi-select maps to Selection Menu 👔 (no Multi Select component exists).
// ASSUMPTION [FC-3]: nxIconButton and nxPlainButton are variants of Button (Type/Icon), not own sets.
export const MAP = {
  nxButton: ['Button'],
  nxIconButton: ['Button'],
  nxPlainButton: ['Button'],
  'nx-toggle-button': ['Toggle Button'],
  'nx-formfield': ['Input 👔'],
  nxInput: ['Input 👔'],
  'nx-error': ['Error Message 👔'],
  nxFormfieldError: ['Input Error 👔'],
  'nx-dropdown': ['Dropdown 👔'],
  'nx-dropdown-item': ['Dropdown Flyout 👔'],
  'nx-multi-select': ['Selection Menu 👔'],
  nxDatefield: ['Date Field 👔'],
  'nx-datepicker': ['Date Picker'],
  'nx-timefield': ['Timefield 👔'],
  'nx-checkbox': ['Checkbox'],
  'nx-radio': ['Radio Button'],
  'nx-radio-group': ['Radio Group Horizontal 👔', 'Radio Group Vertical 👔'],
  'nx-switcher': ['Switcher'],
  nxTable: ['Table', 'Table Condensed'],
  nxCell: ['Cell Content/Body'],
  nxHeaderCell: ['Table'],
  nxSortHeaderCell: ['Table Sortable'],
  'nx-pagination': ['Pagination'],
  'nx-message': ['Inline Notification', 'Message Banner'],
  'nx-context-menu': ['Context Menu 👔'],
  nxContextMenuItem: ['Context Menu/Item'],
  'nx-context-menu-header': ['Context Menu Header'],
  'nx-expansion-panel': ['Accordion 👔', 'Accordion Light 👔'],
  'nx-accordion': ['Accordion 👔', 'Accordion Light 👔'],
  'nx-tab-group': ['Tabs 👔'],
  'nx-tab': ['👔 Tab'],
  'nx-card': ['Card'],
  'nx-badge': ['Badge'],
  'nx-link': ['Link'],
  'nx-data-display': ['Data Display 👔'],
  nxTooltip: ['Tooltip'],
  nxPopoverTrigger: ['Popover'],
  'nx-spinner': ['Spinner'],
  nxBreadcrumbItem: ['Breadcrumb'],
  'nx-modal': ['Modal 👔'],
  'nx-tag': ['Tag'],
  'nx-autocomplete': ['Autocomplete 👔'],
  nxAutocomplete: ['Autocomplete Input 👔'],
  'nx-popover': ['Popover'],
  'nx-progressbar': ['Progress Bar'],
  'nx-radio-toggle': ['Circle Toggle Radio 👔'],
  'nx-radio-toggle-button': ['Circle Toggle Radio 👔'],
  'nx-rating': ['Rating'],
  'nx-signal-button': ['Success Button', 'Warning Button', 'Error Button', 'Signal Button with Popover'],
  'nx-toggle-button-group': ['Toggle Button'],
  nxAvatar: ['Avatar 👔'],
  'nx-indicator': ['Indicator'],
  'nx-notification-panel': ['Notification Panel 👔'],
  'nx-notification-panel-item': ['Notification Panel/Item'],
  nxList: ['List'],
  nxBreadcrumb: ['Breadcrumb'],
  'app-shell-header': ['Header Basic 👔'],
  'app-shell-sidebar': ['Side Navigation 👔'],
  'page-toolbar': ['Toolbar 👔'],
};
// Two library components are both named "Item"; the raw files store them as "Context Menu/Item" and
// "Notification Panel/Item" so a name lookup cannot pick the wrong one.
// Layout and behaviour only, nothing to draw (parts render inside their parent component).
const NO_VISUAL = new Set(['nxLayout', 'nxRow', 'nxCol', 'nxTableRow', 'nxTableCell', 'nxFormfieldHint',
  'nxFormfieldSuffix', 'nxContextMenuTriggerFor', 'nxContextMenu', 'nxIconPositionStart', 'nx-hint',
  'nx-datepicker-toggle', 'nx-expansion-panel-title', 'nx-expansion-panel-header', 'nxTabLabel',
  'nxTooltipPosition', 'nxSize', 'nx-icon', 'nx-dropdown-group', 'nx-info-icon', 'nx-notification-header',
  'nx-notification-item-content', 'nx-notification-item-metadata', 'nxAction', 'nxActionIcon', 'nxAutocompleteDebounce',
  'nxAutocompleteItems', 'nxCardMainLink', 'nxClosedLabel', 'nxIconPositionEnd', 'nxLabel', 'nxListIcon', 'nxModalActions',
  'nxModalClose', 'nxModalContent', 'nxModalTitle', 'nxNotificationPanelTriggerFor', 'nxPopoverActions', 'nxPopoverCloseable',
  'nxPopoverDirection', 'nxPopoverMainContent', 'nxPopoverModal', 'nxPopoverScrollStrategy', 'nxPopoverShow',
  'nxPopoverShowChange', 'nxPopoverTitle', 'nxPopoverTriggerFor', 'nxSort', 'nxSurface', 'nxHeadline', 'nxUtilityText', 'nxEyebrow', 'nxBodyText']);
// nx-icon is handled per glyph through the "NDBX 🌎 Icons" library (see README); text directives
// (nxHeadline etc.) use NDBX text styles, not components.

const readJson = (f) => JSON.parse(readFileSync(new URL(f, RAW), 'utf8'));
const rawFiles = (prefix) => (existsSync(RAW) ? readdirSync(RAW).filter((f) => f.startsWith(prefix)) : []);

function build() {
  const comps = new Map(), styles = new Map();
  for (const f of rawFiles('search-')) {
    for (const r of readJson(f).results) {
      for (const c of r.components || []) {
        const key = c.componentSetKey || c.componentKey;
        comps.set(c.libraryName + '|' + c.name, { name: c.name, library: c.libraryName, type: c.assetType, key, description: (c.description || '').slice(0, 160) });
      }
      for (const s of r.styles || []) styles.set(s.key, { name: s.name, library: s.libraryName, type: s.styleType, key: s.key });
    }
  }
  const probes = new Map();
  for (const f of rawFiles('probe-')) for (const p of readJson(f).components) probes.set(p.key, p);

  const mapping = {}, missing = [];
  for (const [tag, names] of Object.entries(MAP)) {
    mapping[tag] = names.map((n) => {
      const c = comps.get('NDBX 🌎 Web|' + n);
      if (!c) { missing.push(tag + ' -> ' + n); return { name: n, key: null }; }
      const p = probes.get(c.key);
      return { ...c, props: p?.props ?? null, texts: p?.texts ?? null, fillStyles: p?.fillStyles ?? null };
    });
  }
  const variables = [];
  for (const f of rawFiles('a1-variables-')) for (const col of readJson(f).collections) variables.push(col);
  const unprobed = Object.values(mapping).flat().filter((m) => m.key && !m.props).map((m) => m.name);

  const libFile = existsSync(new URL('ndbx-web-library-file.json', RAW)) ? readJson('ndbx-web-library-file.json') : null;
  const catalog = {
    generated: new Date().toISOString().slice(0, 10),
    rules: [
      'Pick 👔 Expert components, never 🛍 Retail (prototype runs NxExpertModule).',
      'Scope every search_design_system call with includeLibraryKeys; unscoped results mix in other teams.',
      'NDBX colours are paint STYLES (e.g. Primary/Action/500): apply with fillStyleId. A1 tokens are VARIABLES.',
      'Button has no TEXT property: set the label on the nested text node (load its font first).',
      'Icons: instance from NDBX 🌎 Icons by name; never redraw.',
      'Prefer a 📘 Blueprint (blueprints below) over assembling by hand; never use 🛑 vN frames (deprecated).',
      ...(libFile ? libFile.docRules : []),
    ],
    libraryFile: libFile ? { fileKey: libFile.fileKey, pageConvention: libFile.pageConvention, pages: libFile.pages } : null,
    blueprints: libFile ? libFile.blueprintsExpert : {},
    libraries: JSON.parse(readFileSync(new URL('libraries.json', DIR), 'utf8')),
    components: mapping,
    styles: [...styles.values()].sort((a, b) => a.name.localeCompare(b.name)),
    variableCollections: variables,
    missing,
    unprobed,
  };
  writeFileSync(new URL('catalog.json', DIR), JSON.stringify(catalog, null, 1));
  const mapped = Object.values(mapping).flat();
  console.log(`catalog.json: ${Object.keys(mapping).length} tags, ${mapped.filter((m) => m.key).length}/${mapped.length} names resolved, ` +
    `${mapped.filter((m) => m.props).length} probed, ${catalog.styles.length} styles, ` +
    `${variables.length} variable collections (${variables.reduce((n, c) => n + c.count, 0)} variables)`);
  if (missing.length) console.log('unresolved:\n  ' + missing.join('\n  '));
}

function probe(batch = 0) {
  const cat = JSON.parse(readFileSync(new URL('catalog.json', DIR), 'utf8'));
  const seen = new Map();
  for (const list of Object.values(cat.components)) for (const m of list) if (m.key && !seen.has(m.key)) seen.set(m.key, m.type);
  const items = [...seen].slice(batch * 15, batch * 15 + 15);
  if (!items.length) { console.error('no items in batch ' + batch); process.exit(1); }
  // Imports each component, reads its property definitions and the text layers a build must
  // override, then removes the temp instance. Read-only for the file.
  console.log(`const ITEMS = ${JSON.stringify(items)};
const out = [];
for (const [key, type] of ITEMS) {
  try {
    const node = type === 'component_set' ? await figma.importComponentSetByKeyAsync(key) : await figma.importComponentByKeyAsync(key);
    const owner = node.type === 'COMPONENT_SET' || !(node.parent && node.parent.type === 'COMPONENT_SET') ? node : node.parent;
    const defs = owner.componentPropertyDefinitions;
    const props = {};
    for (const [k, d] of Object.entries(defs)) props[k] = d.type === 'VARIANT' ? d.variantOptions : d.type + (d.defaultValue !== undefined ? '=' + String(d.defaultValue).slice(0, 30) : '');
    const sample = node.type === 'COMPONENT_SET' ? node.defaultVariant : node;
    const inst = sample.createInstance();
    const texts = inst.findAllWithCriteria({ types: ['TEXT'] }).slice(0, 8).map((t) => t.name + ': ' + t.characters.slice(0, 30));
    const fillStyles = new Set();
    for (const n of [inst, ...inst.findAll(() => true)]) {
      if ('fillStyleId' in n && typeof n.fillStyleId === 'string' && n.fillStyleId) { const s = await figma.getStyleByIdAsync(n.fillStyleId); if (s) fillStyles.add(s.name); }
    }
    inst.remove();
    out.push({ key, props, texts, fillStyles: [...fillStyles], variants: node.type === 'COMPONENT_SET' ? node.children.length : 1 });
  } catch (e) { out.push({ key, error: String(e).slice(0, 120) }); }
}
return { components: out };`);
}

function coverage() {
  const tags = execSync(String.raw`find src/app -name "*.html" -print0 | xargs -0 grep -ohE "<nx-[a-z-]+|\bnx[A-Z][A-Za-z]+" | sed 's/^<//' | sort -u`, { encoding: 'utf8' }).trim().split('\n');
  const gaps = tags.filter((t) => !MAP[t] && !NO_VISUAL.has(t));
  console.log(gaps.length ? 'nx tags with no Figma mapping:\n  ' + gaps.join('\n  ') : 'every nx tag is mapped or marked layout-only');
}

// Helper code for a use_figma build. Paste the output first, then write the build with:
//   const btn = await ndbx('nxButton', { Type: 'Primary', Size: 'Small Medium 👔' });
//   await setText(btn, 'Label', 'Close Claim');
//   frame.fillStyleId = await style('Greyscale/White');
//   frame.setBoundVariable('itemSpacing', await a1var('semantic/gap/all/static/400'));
function prelude(tags) {
  const cat = JSON.parse(readFileSync(new URL('catalog.json', DIR), 'utf8'));
  const comps = {};
  for (const t of tags) {
    const list = cat.components[t];
    if (!list) { console.error('unknown tag ' + t + ' (see catalog.json components)'); process.exit(1); }
    comps[t] = list.filter((m) => m.key).map((m) => ({ name: m.name, key: m.key, type: m.type }));
  }
  const styles = Object.fromEntries(cat.styles.map((s) => [s.name, s.key]));
  const cols = Object.fromEntries(cat.variableCollections.map((c) => [c.col, c.colKey]));
  console.log(`// --- figma-catalog prelude (${cat.generated}) ---
const __C = ${JSON.stringify(comps)};
const __S = ${JSON.stringify(styles)};
const __V = ${JSON.stringify(cols)};
const __cache = {};
// Instance of the first (or named) library component for a prototype tag, variant picked by props.
async function ndbx(tag, variant = {}, which = 0) {
  const list = __C[tag]; if (!list) throw new Error('no catalog entry for ' + tag);
  const m = typeof which === 'string' ? list.find((x) => x.name === which) : list[which];
  const node = __cache[m.key] ||= m.type === 'component_set' ? await figma.importComponentSetByKeyAsync(m.key) : await figma.importComponentByKeyAsync(m.key);
  if (node.type !== 'COMPONENT_SET') return node.createInstance();
  const want = Object.entries(variant);
  const hit = node.children.find((c) => want.every(([k, v]) => (c.variantProperties || {})[k] === v));
  if (!hit && want.length) throw new Error(tag + ': no variant ' + JSON.stringify(variant));
  return (hit || node.defaultVariant).createInstance();
}
// Set text on a named text layer inside an instance (the NDBX way: few TEXT properties exist).
async function setText(inst, layerName, text, nth = 0) {
  const t = inst.findAllWithCriteria({ types: ['TEXT'] }).filter((n) => n.name === layerName)[nth];
  if (!t) throw new Error('no text layer ' + layerName + ' in ' + inst.name);
  for (const f of t.getRangeAllFontNames(0, t.characters.length)) await figma.loadFontAsync(f);
  t.characters = text; return t;
}
// NDBX paint/effect style id by name, e.g. 'Greyscale/White', 'Shadows/Bottom/400'.
async function style(name) {
  if (!__S[name]) throw new Error('style not in catalog: ' + name);
  return (__cache['s:' + name] ||= await figma.importStyleByKeyAsync(__S[name])).id;
}
// A1 variable by full name, resolved through its collection at run time.
async function a1var(name) {
  if (__cache['v:' + name]) return __cache['v:' + name];
  for (const colKey of Object.values(__V)) {
    const vars = __cache['c:' + colKey] ||= await figma.teamLibrary.getVariablesInLibraryCollectionAsync(colKey);
    const v = vars.find((x) => x.name === name);
    if (v) return (__cache['v:' + name] = await figma.variables.importVariableByKeyAsync(v.key));
  }
  throw new Error('A1 variable not found: ' + name);
}
// Auto-layout container with NO fill. figma.createAutoLayout() gives a white fill by default, which
// is a raw colour off every style (found in the 2026-11-25 test: 4 of 8 fills were unstyled).
function box(dir, props = {}) { const f = figma.createAutoLayout(dir, props); f.fills = []; return f; }
// Give a library instance a fixed width and let its text layers wrap (Data Display, Badge, etc.
// otherwise keep WIDTH_AND_HEIGHT text and get clipped).
async function fitWidth(inst, width) {
  inst.resize(width, inst.height);
  for (const t of inst.findAllWithCriteria({ types: ['TEXT'] })) {
    for (const f of t.getRangeAllFontNames(0, t.characters.length)) await figma.loadFontAsync(f);
    if (t.parent && 'layoutMode' in t.parent && t.parent.layoutMode !== 'NONE') t.layoutSizingHorizontal = 'FILL';
    t.textAutoResize = 'HEIGHT';
  }
  return inst;
}
// NDBX Card the documented way: build the body as a local component, swap it into the Card's
// 'Content' slot. Never detach the card.
async function cardWith(bodyComponent, width) {
  const set = await figma.importComponentSetByKeyAsync('203473c8e0d559d99c39a39ef8dc223a19667379');
  const v = set.children.find((c) => { const p = c.variantProperties || {}; return p.State === 'Default' && p.Error === 'False' && p.Highlight === 'False'; }) || set.defaultVariant;
  const card = v.createInstance();
  card.findOne((n) => n.type === 'INSTANCE' && n.name === 'Content').swapComponent(bodyComponent);
  if (width) card.resize(width, card.height);
  return card;
}
// --- end prelude ---`);
}

const [cmd, arg] = process.argv.slice(2);
if (cmd === 'build') build();
else if (cmd === 'probe') probe(Number(arg || 0));
else if (cmd === 'coverage') coverage();
else if (cmd === 'prelude') prelude(process.argv.slice(3));
else { console.error('usage: figma-catalog.mjs build | probe [batch] | coverage | prelude <tag...>'); process.exit(1); }
