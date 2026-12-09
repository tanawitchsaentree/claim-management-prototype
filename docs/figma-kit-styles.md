# Local styles in the Claims UI Kit that are not NDBX styles

One line each. A style here exists because the running prototype paints something the NDBX library does not have.
Owner is who decides if it stays. Source is where the number comes from. Created by `scripts/figma-doc/fit/40-chips.js`.

| Style | Colour | Owner | Source in the prototype | Used by |
| --- | --- | --- | --- | --- |
| `Claims/Chip blue` | #dce9f8 | L2 Kit (prototype status tokens) | `src/styles/_status-tokens.scss`: `--claim-status-open-bg`, `--claim-status-in-progress-bg`, `--task-status-open-bg` | CO/Status Badge Open and In progress, CO/Field chips |
| `Claims/Chip green` | #d4edda | L2 Kit (prototype status tokens) | `--claim-status-bound-bg`, `--task-status-done-bg`, `--task-status-completed-bg` | CO/Status Badge Done, Low risk, Risk 1/5 and 2/5, CO/Body/Task table chips |
| `Claims/Prototype card title` | Bold 16 / 20 | L2 Kit | card titles measured in the prototype | CO/Card Header |
| `Claims/Prototype body` | Regular 14 / 17 | L2 Kit | body text measured in the prototype | CO/Body/Text + Button |

Open question (2026-12-09, not decided): the NDBX badge uses #e3ebaf (green) and #cfe9ee (blue). Production `claims-management`
in `../enterprise-repos` has no `nx-badge` and none of the two prototype colours, so it could not settle which is right.
If the team wants the NDBX colours, the prototype's `_status-tokens.scss` changes and these two styles are deleted; the Kit never leads.
Chips are found by their words (Open, Done, ...), not by their colour, so changing a colour here touches only the two styles.
