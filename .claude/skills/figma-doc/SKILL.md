---
name: figma-doc
description: >
  Use when documenting, annotating or changing the Claims UI Kit in Figma (scratch file
  EjNi6o8f17n4Xg9CbKpQ8N): doc pages for CO/ masters, screen annotations with leader lines, adding a
  component or variant to the kit, or checking the kit for drift. Triggers: "document this component",
  "annotate the screen", "เพิ่ม variant", "doc page", "leader line", "เส้นโยง", "kit drift", "audit the kit".
  Do NOT use for building app code or for capturing the prototype into Figma (see
  docs/figma-library/README.md for library builds).
---

# Claims UI Kit documentation

Everything a reader sees on a doc page or a screen annotation is generated. Hand-placed docs drift
from the masters; generated ones are rebuilt in one call. Full reference: `docs/figma-library/ui-kit.md`.

## Canvas structure (keep it)

`📘 Cover` · `📖 Read me` · `---` · `🎨 Foundations` · `⚛️ Atoms` · `🧬 Molecules` · `🧩 Organisms` ·
`🖼 Templates` · `---` · `📄 Screens` · `🧪 Playground` · `---` · `🛠 Doc kit` · `🗄 Archive`

- Level pages: a `Masters` section at the top, `Doc / <component>` frames in a row below at y 640.
- Screens: one section per screen holding the screen frame, `Annotations / <name>` and `Leader lines / <name>`.
- Doc parts come only from `🛠 Doc kit` (Doc/Marker, Doc/Tag, Doc/Note, Doc/Section Label, Doc/Prop Row)
  and the `Doc/*` text styles. Colours only from NDBX paint styles.

## Workflow

1. Change the master (variant, property, description) on its level page. A new CO/ master needs a
   description and an entry in `scripts/figma-doc/specs.json` `docs[]` (level, status, wraps, usage).
2. `node scripts/figma-doc.mjs all` (or `page "<page>"`, `doc "<component>"`): paste the output into
   one `use_figma` call. Old doc frames are replaced in place.
3. If a screen changed, or its notes did: edit `screens[]` in specs.json (target = layer name in the
   screen frame), then `node scripts/figma-doc.mjs screen "<name>"`.
4. `node scripts/figma-doc.mjs audit` in `use_figma`: it must return `ok: true`. Fix what it lists,
   regenerate, re-run.
5. Screenshot the pages you changed and look at the leaders before saying it's done.
6. Commit `scripts/figma-doc*` and `docs/figma-library` in the same session.

## Measure first, verify after (a screen that mirrors a prototype page)

A screen drawn from memory or from NDBX defaults comes out wrong (Claim overview: 316 mismatches against the
real page on 2026-12-08). The prototype is the truth (ASSUMPTION FV-3), so:

1. `npm run figma:measure -- "Claim overview"` reads the running prototype (dev server on 4321) into
   `docs/ux/measure/<slug>.json`: every text with box, size, weight, colour, plus boxes and icons.
2. Draw from those numbers, never from memory. `node scripts/figma-doc/fit-run.mjs` (or `npm run figma:fit`) prints ONE
   `use_figma` body: `fit-text.js` (sizes, weights, colours), the layout parts in `scripts/figma-doc/fit/` (card, table,
   shell, chips, screen) and `fit-text.js` again. Run that body, never a part alone: the order matters and the body fails
   with an error, not a quiet result, when any step could not be applied. Idempotent.
3. `node scripts/figma-verify.mjs figma-body "<screen>"` gives a read script; paste it in `use_figma`, save the
   result as `docs/ux/measure/<slug>.figma.json`, then `npm run figma:verify -- "<screen>"` lists the
   mismatches (position and size 4 px, font 0.5 px, colour 14 per channel).
4. `npm run audit:figma-fit` (in pre-commit) fails when a measured screen gets worse than
   `scripts/figma-doc/verify-baseline.json`. Lower the baseline after a fix, never raise it.
5. Setting size or weight by hand detaches the text style and the audit then flags it: `fit-run.mjs`
   re-applies `Claims/Prototype card title` and `Claims/Prototype body` last.

## Rules

- Never hand-edit `Doc /`, `Annotations /` or `Leader lines /` layers. Change the master or specs.json,
  then regenerate.
- No emoji in canvas text: Allianz Neo has no emoji glyphs, so they render as gaps. The generators write
  👔 as "(Expert)"; the audit flags any emoji left.
- Leaders: 1px Primary/Action/600 ending in a 6px dot on the part's edge. No leader crosses another
  part. Straight when the marker height lands on the part, otherwise one elbow in the gutter. Lanes are
  outer-first so elbows nest. The router handles this; if a page looks wrong, fix the router in
  `scripts/figma-doc/doc-page.js` or `annotate-screen.js`, don't move lines by hand.
- Section children use the section's coordinates (`absoluteBoundingBox` minus the section's), and a
  name lookup inside a screen is breadth-first (a nested shell layer can share a name).
- The scratch file is the user's own. Never write to the shared library files (NDBX Web, NDBX Icons,
  A1): they are read-only references.
