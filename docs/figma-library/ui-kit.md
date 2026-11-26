# Claims UI Kit (Figma, atomic)

Project master components on top of the Allianz libraries. A screen is built only from these masters; the masters hold the library instances. Change a master and every screen follows; pick a variant or property and nothing breaks.

File: scratch file `EjNi6o8f17n4Xg9CbKpQ8N`. Built 2026-11-25. Pages, in order: `📘 Cover`, `📖 Read me`, then one page per level (`🎨 Foundations`, `⚛️ Atoms`, `🧬 Molecules`, `🧩 Organisms`, `🖼 Templates`), `📄 Screens` (Claim overview, annotated), `🧪 Playground`, `🛠 Doc kit` and `🗄 Archive`. On each level page, masters sit in a `Masters` section at the top and their doc pages (`Doc / <component>`) sit in a row below at y 640.

## Layers

| Level | Component | Properties | Wraps (library) |
| --- | --- | --- | --- |
| 0 Foundations | text styles `Claims/Card title` 20/28 Bold, `Claims/Body` 14/20, `Claims/Body strong`; swatches of the NDBX paint styles used | | NDBX Theme paint styles |
| 1 Atom | `CO/Status Badge` | Status: Open, Closed, Rejection requested, Done, In progress, Not started, Low/Medium/High risk, Risk 1/5 to 5/5 | NDBX Badge (intent and label decided by the variant) |
| 1 Atom | `CO/Nav Item` | State: Default, Active · Group: No, Yes | NDBX Side Navigation Item/Text Icon (exposed; white fill removed) |
| 2 Molecule | `CO/Field` | Kind: Text, Link, Status · Action (bool) · Status (swap, preferred = every CO/Status Badge) | NDBX Data Display (Expert) (exposed), NDBX Link (exposed) |
| 2 Molecule | `CO/Card Header` | Type: Static, Collapsed, Expanded · Title (text) · Action link (bool) · More menu (bool) | NDBX Link (exposed), NDBX Icons |
| 2 Molecule | `CO/Summary Row` | Kind: Text, Amount, Total · Label (text) · Value (text) | Kit text styles (NDBX Data Display Horizontal Column locks its label at 78 px, so it is not wrapped) |
| 3 Organism | `CO/Card` | State: Expanded, Collapsed · Body (swap, preferred = CO/Slot and the CO/Body components) · Summary (text) · Show summary (bool) · exposed Header and Surface | NDBX Card as the Surface (exposed: State, Error, Highlight) |
| 3 Organism | `CO/Body/Text + Button` | Text (text) · Button (bool) · exposed NDBX Button | NDBX Button |
| 3 Organism | `CO/Body/General information` | | CO/Field, CO/Status Badge, NDBX Button |
| 3 Organism | `CO/Body/Task table` | | NDBX Table (detached as its description says, cells stay NDBX) |
| 3 Organism | `CO/Slot` | | placeholder for an empty Body |
| 3 Organism | `CO/Confirm Dialog` | Tone: Routine, Cannot undo, Delete · exposed NDBX Modal | NDBX Modal (Expert) with NDBX Button (Danger on Delete) |
| 4 Template | `CO/App Shell` | exposed NDBX Header; resize height, side menu and rail stretch (constraints) | NDBX Header Basic (Expert, Icons variant), Input (Expert) as search, Avatar (Expert), CO/Nav Item, NDBX Icons |
| 5 Page | `📄 Screens` › Claim overview | CO/App Shell + 8 CO/Card configured only through properties | |

`🧪 Playground` shows one CO/Card switched through every state and the CO/Field kinds.

## Rules

1. Screens use kit components only. If a screen needs something the kit does not have, add it to the kit first (a variant, a property, or a new CO/Body), then use it.
2. A meaning is a variant, a part is a property. Status=Open (not "badge with intent Active and label Open"); optional parts are BOOLEAN; replaceable parts are INSTANCE_SWAP with preferred values. Fewer variants, more properties.
3. Library instances inside a master are exposed when the designer needs their library options (Data Display, Link, Button, Header, the Card Surface). Not exposed when the master decides for them (the Badge inside CO/Status Badge).
4. Colour only from NDBX paint styles; type only from the `Claims/*` text styles. No raw values in a master.
5. Never put kit content inside the NDBX Card slot: properties there cannot be exposed ("Can only expose primary instances"). CO/Card puts the NDBX Card under the content as an absolute, stretched Surface instead.
6. After `combineAsVariants`, set every variant to hug on its stacking axis and the set to hug; the call resets them to fixed and clips content.
7. Text inside library parts (Data Display label and value, Button label, nav labels) is an override on the exposed instance: NDBX parts have no TEXT properties and a master cannot bind text inside a nested instance.
8. When you look up nodes by name inside a frame that holds instances, use direct children (`frame.children.find`), not `findOne`: a nested layer with the same name gets changed as an override.
9. NDBX Header Basic: the `Inline Search` variant drops the navigation; keep `Icons` and place an Input (Expert) as the search field.

10. NDBX table cells have no numeric variant in Figma: right-align an amount column by overriding the cell `Content` (primaryAxisAlignItems MAX) and its `Text` (textAlignHorizontal RIGHT), and the header the same way. Set text first, then the frame (changing a nested frame's layout rebuilds its children), and resize a column after changing its `Position` variant (the swap resets the width).
11. `Doc/Prop Row` columns are 240 + 160 + 640 + 168 with 24 gaps = 1280. Keep the long text in the third column; the fourth wraps at 168.

## Extending

- New status: add a `Status=...` variant to CO/Status Badge (copy one, change the NDBX Badge intent and label), then add it to CO/Field's Status preferred values. Every screen can pick it immediately; the Risk 1/5 to 5/5 variants were added this way and the Claim overview page picked up `Risk 2/5` with no change on the page.
- New card content: make a `CO/Body/<name>` component (auto layout, width 992, hug height, built from kit atoms and molecules), add it to CO/Card's Body preferred values.
- New page: an instance of CO/App Shell, an auto-layout `Content` frame at x 312, y 88, width 1040, then CO/Card instances. Change the active menu item through State on the nested CO/Nav Item.

## Cookbook pages

The Commercial Claims cookbook lives in this file too (pages `📕 Cookbook · Start here` and `📕 1-4 · ...`), generated by `scripts/cookbook/cli.mjs` from `scripts/cookbook/recipes.json`. Its examples are built from Kit and library instances by `scripts/cookbook/examples/*.js`. Plan and baseline: `docs/cookbook/PLAN.md`.

## Documentation (generated, never drawn by hand)

Every doc page and every screen annotation is produced by `scripts/figma-doc.mjs` from the live masters plus the reviewed text in `scripts/figma-doc/specs.json`. Paste the printed script into one `use_figma` call.

| Command | Does |
| --- | --- |
| `node scripts/figma-doc.mjs all` | regenerates every `Doc / <component>` page (one call) |
| `node scripts/figma-doc.mjs page "⚛️ Atoms"` / `doc "CO/Field"` | one page / one component |
| `node scripts/figma-doc.mjs screen "Claim overview"` | rebuilds the note column and leader lines of an annotated screen |
| `node scripts/figma-doc.mjs audit` | read-only drift check; must return `ok: true` before a commit |

A doc page has five blocks on a 1440 frame (80 margin, 56 between blocks): header (level, status and wrapped-library tags, title, the master's description, a caption with variant and property counts), Anatomy (one instance with every boolean on, numbered markers and leaders, legend that says Library or Kit, exposed, shown by, swap), Properties (read from `componentPropertyDefinitions`), Variants (every variant on a stage), Usage (Do / Don't / Note / Decision from specs.json).

Leader rules (both generators): a leader ends on a part's edge with a 6px dot, styled Primary/Action/600, 1px. Each part tries a straight run from its side, then another height along its edge, then a marker above or below the drawing with a vertical drop; a route is used only if no segment crosses another part (parts that contain the target or sit inside it do not count). When the marker's height already lands on the part the line is straight. Elbow lanes are outer-first so they nest and never cross. On screens the notes sit level with their targets and are numbered top to bottom.

The audit checks: spec'd masters exist on their page; doc captions and property tables match the master's current counts; every CO/ master has a description, a spec (CO/Slot excepted) and sits in a Masters section; no raw fills, strokes or unstyled text in masters; screens built only from CO/ instances; every screen note target still exists and the note count matches; no emoji in any text (Allianz Neo has no emoji glyphs: the generators write 👔 as "(Expert)").

When a master changes: edit the master, run `all` (or `page`), run `screen` if a screen changed, then `audit`. When usage text changes: edit specs.json, regenerate. Never edit a `Doc /`, `Annotations /` or `Leader lines /` layer by hand; the next run replaces it.
