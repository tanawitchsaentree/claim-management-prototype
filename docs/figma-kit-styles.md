# Local styles in the Claims UI Kit that are not NDBX styles

One line each. A style here exists because the running prototype paints something the NDBX library does not have.
Owner is who decides if it stays. Source is where the number comes from. Created by `scripts/figma-doc/fit/40-chips.js`.

| Style | Colour | Owner | Source in the prototype | Used by |
| --- | --- | --- | --- | --- |
| `Claims/Chip blue` | #dce9f8 | L2 Kit (prototype status tokens) | `src/styles/_status-tokens.scss`: `--claim-status-open-bg`, `--claim-status-in-progress-bg`, `--task-status-open-bg` | CO/Status Badge Open and In progress, CO/Field chips |
| `Claims/Chip green` | #d4edda | L2 Kit (prototype status tokens) | `--claim-status-bound-bg`, `--task-status-done-bg`, `--task-status-completed-bg` | CO/Status Badge Done, Low risk, Risk 1/5 and 2/5, CO/Body/Task table chips |
| `Claims/Prototype card title` | Bold 16 / 20 | L2 Kit | card titles measured in the prototype | CO/Card Header |
| `Claims/Prototype body` | Regular 14 / 17 | L2 Kit | body text measured in the prototype | CO/Body/Text + Button |

## Open question for the team (not asked yet)

Which chip colours are right: the prototype's (#dce9f8 blue, #d4edda green) or the NDBX badge's (#cfe9ee blue, #e3ebaf green)?

- Decided by: the L2 Kit owner with whoever keeps the prototype (`src/styles/_status-tokens.scss`).
- If the prototype's: these two styles stay, and the owner is recorded here.
- If the NDBX ones: the prototype's `_status-tokens.scss` changes and `Claims/Chip blue` and `Claims/Chip green` are deleted. The Kit never leads.
- Production `claims-management` in `../enterprise-repos` has no `nx-badge` and neither pair of colours, so it could not settle this.
- Last asked: never. Nothing is sent to the team until the designer asks for it.

Chips are found by their words (Open, Done, ...), not by their colour, so changing a colour touches only the two styles.

## Kit work due before 2027-01-31

The Claim overview draws 8 glyphs as `Proto icon / ...` instances because no Kit master can hold them. They are allowed by `specs.json auditExceptions` until 2027-01-31; on that date the audit goes red. Master variants to build (a Kit step, owner L2 Kit):

1. CO/Field with an info glyph and a refresh glyph beside the label ("Mass Event", "Risk score").
2. CO/Nav Item expandable, chevron on the right (the "Financial" item).
3. CO/Body/Task table with a launch glyph after the task key.

Owner: L2 Kit. Due: 2027-01-31. This section is the only record: the prototype's ticket tracker is not used for Kit work (CLAUDE.md RULE -2 covers prototype tickets). `figma-doc.mjs audit` goes red on that date by itself.
