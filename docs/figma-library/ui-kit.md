# Claims UI Kit (Figma, atomic)

Project master components on top of the Allianz libraries. A screen is built only from these masters; the masters hold the library instances. Change a master and every screen follows; pick a variant or property and nothing breaks.

File: scratch file `EjNi6o8f17n4Xg9CbKpQ8N`, page `🧱 Claims UI Kit`. Example screen: page `📄 Claim overview (kit)` (9 top-level instances, all from the kit). Built 2026-11-25.

## Layers

| Level | Component | Properties | Wraps (library) |
| --- | --- | --- | --- |
| 0 Foundations | text styles `Claims/Card title` 20/28 Bold, `Claims/Body` 14/20, `Claims/Body strong`; swatches of the NDBX paint styles used | | NDBX Theme paint styles |
| 1 Atom | `CO/Status Badge` | Status: Open, Closed, Rejection requested, Done, In progress, Not started, Low/Medium/High risk, Risk 1/5 to 5/5 | NDBX Badge (intent and label decided by the variant) |
| 1 Atom | `CO/Nav Item` | State: Default, Active · Group: No, Yes | NDBX Side Navigation Item/Text Icon (exposed; white fill removed) |
| 2 Molecule | `CO/Field` | Kind: Text, Link, Status · Action (bool) · Status (swap, preferred = every CO/Status Badge) | NDBX Data Display 👔 (exposed), NDBX Link (exposed) |
| 2 Molecule | `CO/Card Header` | Type: Static, Collapsed, Expanded · Title (text) · Action link (bool) · More menu (bool) | NDBX Link (exposed), NDBX Icons |
| 3 Organism | `CO/Card` | State: Expanded, Collapsed · Body (swap, preferred = CO/Slot and the CO/Body components) · Summary (text) · Show summary (bool) · exposed Header and Surface | NDBX Card as the Surface (exposed: State, Error, Highlight) |
| 3 Organism | `CO/Body/Text + Button` | Text (text) · Button (bool) · exposed NDBX Button | NDBX Button |
| 3 Organism | `CO/Body/General information` | | CO/Field, CO/Status Badge, NDBX Button |
| 3 Organism | `CO/Body/Task table` | | NDBX Table (detached as its description says, cells stay NDBX) |
| 3 Organism | `CO/Slot` | | placeholder for an empty Body |
| 4 Template | `CO/App Shell` | exposed NDBX Header; resize height, side menu and rail stretch (constraints) | NDBX Header Basic 👔 (Icons variant), Input 👔 as search, Avatar 👔, CO/Nav Item, NDBX Icons |
| 5 Page | `📄 Claim overview (kit)` | CO/App Shell + 8 CO/Card configured only through properties | |

`5 · Playground` on the kit page shows one CO/Card switched through every state and the CO/Field kinds.

## Rules

1. Screens use kit components only. If a screen needs something the kit does not have, add it to the kit first (a variant, a property, or a new CO/Body), then use it.
2. A meaning is a variant, a part is a property. Status=Open (not "badge with intent Active and label Open"); optional parts are BOOLEAN; replaceable parts are INSTANCE_SWAP with preferred values. Fewer variants, more properties.
3. Library instances inside a master are exposed when the designer needs their library options (Data Display, Link, Button, Header, the Card Surface). Not exposed when the master decides for them (the Badge inside CO/Status Badge).
4. Colour only from NDBX paint styles; type only from the `Claims/*` text styles. No raw values in a master.
5. Never put kit content inside the NDBX Card slot: properties there cannot be exposed ("Can only expose primary instances"). CO/Card puts the NDBX Card under the content as an absolute, stretched Surface instead.
6. After `combineAsVariants`, set every variant to hug on its stacking axis and the set to hug; the call resets them to fixed and clips content.
7. Text inside library parts (Data Display label and value, Button label, nav labels) is an override on the exposed instance: NDBX parts have no TEXT properties and a master cannot bind text inside a nested instance.
8. When you look up nodes by name inside a frame that holds instances, use direct children (`frame.children.find`), not `findOne`: a nested layer with the same name gets changed as an override.
9. NDBX Header Basic: the `Inline Search` variant drops the navigation; keep `Icons` and place an Input 👔 as the search field.

## Extending

- New status: add a `Status=...` variant to CO/Status Badge (copy one, change the NDBX Badge intent and label), then add it to CO/Field's Status preferred values. Every screen can pick it immediately; the Risk 1/5 to 5/5 variants were added this way and the Claim overview page picked up `Risk 2/5` with no change on the page.
- New card content: make a `CO/Body/<name>` component (auto layout, width 992, hug height, built from kit atoms and molecules), add it to CO/Card's Body preferred values.
- New page: an instance of CO/App Shell, an auto-layout `Content` frame at x 312, y 88, width 1040, then CO/Card instances. Change the active menu item through State on the nested CO/Nav Item.
