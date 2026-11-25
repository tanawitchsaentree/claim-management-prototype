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
