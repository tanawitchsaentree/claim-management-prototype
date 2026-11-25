# Figma library catalog

What it is: a map from every NDBX tag the prototype uses to the real component in the Allianz Figma libraries, plus the NDBX colour styles and the A1 token collections. A Figma build reads this instead of searching by hand, so it places library instances instead of drawing boxes.

Built 2026-11-25 from the scratch file `EjNi6o8f17n4Xg9CbKpQ8N` (user's drafts, Allianz org). Only read calls touch the libraries.

## Files

| File | What |
| --- | --- |
| `catalog.json` | Generated. Tag to component (key, variant props, text layer names, styles it uses), NDBX styles, A1 collections, rules |
| `libraries.json` | Library keys for `search_design_system` `includeLibraryKeys` |
| `raw/search-*.json` | Saved `search_design_system` results (components, styles) |
| `raw/probe-ndbx-web.json` | Saved probe: variant props of each mapped component |
| `raw/a1-variables-index.json` | A1 Theme collections (keys, counts, name families) |
| `scripts/figma-catalog.mjs` | `build`, `probe`, `coverage`, `prelude` |

## Use it in a build

```
node scripts/figma-catalog.mjs prelude nxButton nx-data-display nx-badge > /tmp/prelude.js
```

Paste the prelude at the top of the `use_figma` script, then:

```js
const btn = await ndbx('nxButton', { Size: 'Small Medium 👔', Type: 'Primary', State: 'Default',
  Icon: 'None', Indicator: 'None', Danger: 'False', Inverted: 'False' });
await setText(btn, 'Label', 'Close Claim');
const row = box('HORIZONTAL', { itemSpacing: 8 });     // no default white fill
card.fillStyleId = await style('Greyscale/White');      // NDBX colours are styles
frame.setBoundVariable('itemSpacing', await a1var('semantic/gap/all/static/400')); // A1 only
await fitWidth(dataDisplay, 121);                       // fixed width, texts wrap
```

Variant values must match `catalog.json` exactly (copy them from the `props` of that entry).

## Rules found while building it

1. Use 👔 (Expert) components, never 🛍 (Retail). The prototype runs NxExpertModule. Retail form fields are also marked "no longer recommended" in the library.
2. Always scope searches with `includeLibraryKeys`. Unscoped results mix in other teams' libraries (AZDIR, "1 Colours and styles").
3. NDBX colours are paint STYLES (`Primary/Action/500`, `Greyscale/500`), not variables. NDBX Theme has no text styles and no spacing tokens. Spacing in an NDBX build is raw px, matching the prototype SCSS.
4. A1 tokens are VARIABLES (1,531 in A1 Theme 6.4.1-beta). Resolve them by name at build time (`a1var`), so no stored key goes stale.
5. Most NDBX components expose no TEXT property. Set text on the nested layer by name (`Label`, `Value`, `Message`, `Headline`). Tag is the exception (`Text#51004:4`).
6. Two library components are both called "Item" (Context Menu, Notification Panel). The catalog stores them as `Context Menu/Item` and `Notification Panel/Item`.
7. `figma.createAutoLayout()` adds a white fill. Use `box()`.
8. Data Display text is WIDTH_AND_HEIGHT and gets clipped in a fixed column. Use `fitWidth()`.
9. `use_figma` returns at most 48 KB. Big reads must be split (the A1 dump took 4 calls).
10. Cards: never detach. Build the body as a local component and swap it into the Card's `Content` slot (`cardWith()` in the prelude). This is the library's own documented recipe.
11. Prefer a 📘 Blueprint over assembling by hand (`catalog.json` `blueprints`: Data Display Group 👔, Table Paginated, Toolbar with Breadcrumb 👔, error-state variants). Never use frames named 🛑 vN, they are deprecated.

## The NDBX Web library file

Opened read-only from the link the user gave (fileKey `9y6ELcWWB89H6SZct3UbKN`). Nothing was edited there. `raw/ndbx-web-library-file.json` holds all 65 page ids, the documented rules and the Expert blueprint keys. Every page follows one layout:

- 🧬 Master: the main component set
- 🧩 Elements: its parts (Item, Cell, Crumb), placed only through the master
- 📘 Blueprints: published compositions
- 📄 Documentation: usage recipes (mostly Figma prototyping: Open overlay for Modal, Popover, Sidepanel, Tooltip)
- 🛑 vN: deprecated

## What it cannot reach

- The A1 library files' pages (no link yet). Same method works once a link is shared: `get_metadata` with the fileKey lists pages, a read-only `use_figma` reads them.
- Libraries not added to the file (e.g. "Claims x A1"). Add them in Figma first.

## Refresh

1. New nx tag in the prototype: `node scripts/figma-catalog.mjs coverage` lists it. Add it to `MAP` in the script.
2. Search for it with `search_design_system` (scoped to NDBX Web), save the result to `raw/search-ndbx-web-N.json`.
3. `build`, then `probe <batch>` for the new keys, run the printed script with `use_figma`, append the result to `raw/probe-ndbx-web.json`, `build` again.

## Measured (2026-11-25, Claim overview > General information)

| | Capture (`generate_figma_design`) | Library build (this catalog) |
| --- | --- | --- |
| Real library instances | 0 of 495 nodes | 17 of 26 own layers, inside a real NDBX Card |
| Fills on a design-system style or variable | 0 of 240 | 4 of 4 |
| Frames with auto layout | 79% | 5 of 6 (the 6th is a spacer) |
| Meaningful layer names | 66% | 26 of 26 |
