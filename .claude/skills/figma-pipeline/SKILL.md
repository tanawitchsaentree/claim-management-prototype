---
name: figma-pipeline
description: >
  Use when any change to the Claims UI Kit in Figma is requested from Loom or in chat: a new or changed
  component, variant, property, token, screen, cookbook recipe or doc page, or "what is out of sync".
  It plans (one JSON block Loom renders as a card), builds through the existing generators only, stamps
  what it built, and audits for drift. Triggers: "add a variant", "new recipe", "new component in the kit",
  "where does this go in Figma", "is Figma in sync", "drift", "stale", "เพิ่ม variant", "ลง kit".
  Do NOT use for app code (that stays under CLAUDE.md RULE 0 pre-build) or for the team Figma file
  (read-only, never a target).
---

# Figma pipeline: plan, build, stamp, audit

One rule above all: **every write to Figma goes through a generator**, so re-running converges.
The pipeline adds three things on top of the existing generators: a manifest of links, a placement
router, and a stamp on every built node so hand edits and stale nodes can be found.

## Files

- `scripts/figma-pipeline/manifest.json`: links only. Each artifact: id, kind, Figma side (file, page,
  name, optional prefix match), spec pointer (`figma-doc:<target>`, `figma-doc-screen:<name>`,
  `recipe:<id>`, `example:<file>`, `recipe-index`), code paths, `uses` (direct CO instances inside it).
  Owners come from the screen map board (`Screen map · Commercial Claims shell`). Never copy spec content here.
- `scripts/figma-pipeline/router.json`: rules R1 to R11, first match wins. Kit only today.
- `scripts/figma-pipeline/cli.mjs`: `check`, `plan`, `master`, `stale`, `stamp`, `audit`.
- `scripts/figma-pipeline/figma-side.js`: the use_figma body that `stamp` and `audit` print.
- `scripts/figma-pipeline/master-edit.js`: the use_figma body that `master` prints. It applies a master's
  `edits[]` from specs.json (add-variant, add-property), idempotently. Tested twice on a throwaway clone
  of CO/Status Badge 27-11-2026: second run changed nothing.
- `scripts/figma-pipeline/samples/`: real plan outputs, regenerated, for building the Loom card.

## Workflow

1. `node scripts/figma-pipeline/cli.mjs plan --kind <k> --name "<n>" [--change <c>] [--value "<v>"] --request "<words>"`.
   Show the JSON as the plan card. Wait for approval of the whole plan, not each step.
2. Run `steps` in order. A `writes: repo` step is an edit to a spec file. A `writes: figma` step is a
   generator command whose output is pasted into one `use_figma` call (one call per page, so a run can
   resume after a network drop). The last step is always `stamp`.
3. Run `checks`: `cli.mjs check` locally; `cli.mjs audit` and `figma-doc.mjs audit` in use_figma.
   Done = `drift: []` for the touched names and `ok: true` from the doc audit.
4. `stale` lists what uses the changed artifact. Marking is automatic; regenerating a stale item is a
   separate approval (one button per item in Loom).
5. Commit `scripts/figma-pipeline`, the spec files and generators in the same session (CLAUDE.md RULE -2).

## Plan schema (v1)

`{ v, request, kind, decision{rule, why}, owner{layer, team}, figma[{file, fileKey, page, section, name, action}],
code[{path, action, note}], steps[{id, run, writes, page}], stale[{name, page, because, regenerate}],
checks[], blocked[{what, why}], assumptions[] }`. Audit returns `{ v, kind: 'audit', checked, drift[{name, page,
kind: missing | stale | hand-edit | code-mismatch, side?, value?, tag?, proposal}], unchecked[], uncheckedWhy{}, codeNotes{} }`.

## Stamps

sharedPluginData namespace `loom`: `gen` (the command that builds it), `inputsHash` (sha1 of its spec,
computed locally), `defsHash` (computed in Figma: componentPropertyDefinitions + variant names for a
component; names, types and text of the first 400 descendants for a frame or section), `at`.
- `hand-edit` = defsHash changed after the stamp. The proposal is a person's call: move the change into
  the spec and regenerate, or regenerate to undo. Figma never writes code by itself.
- `stale` = never stamped, or the spec changed since the stamp.
- `code-mismatch` = a variant option exists on one side only; `side` is the side that has it. Read only from the
  manifest `codeOptions` pointer (`file#symbol`, domains, alias, excluded with the reason); check it with
  `cli.mjs code-options <id>`. Every artifact without a pointer is listed in `unchecked`, so no silent pass,
  with its reason in `uncheckedWhy` (manifest `codeOptionsWhy`). CO/Field and CO/Card Header have no pointer
  because code has no shared component to read (each card writes its own): that is a code finding, not a gap here.
  A Figma-side fix is a plan (add-variant); a code-side fix is a code step under the pre-build rules.
  Each item carries `value` (bare option) and `tag` (code domain, `N call sites`, `figma` or `axis`); readers
  use those, never the proposal sentence, whose wording may change.
  First live run 27-11-2026, CO/Status Badge vs status-chip TOKEN_MAP (claim, task, risk-severity):
  13 in code only (Reopened, Priced, Quoted, ...), 2 in Figma only (Rejection requested, Not started).
- `codeOptions.kind: "flags"` compares a variant axis with how screens open a component: every data object
  passed to `open(<Component>, ...)` or typed as its data interface is reduced to its flag combination and named
  through the manifest `map`; an unmapped combination is a code-side option. Data built elsewhere or with a
  computed flag is counted in `codeNotes`, never guessed. First run 27-11-2026, CO/Confirm Dialog Tone:
  35 call sites read (Delete 15, Cannot undo 11, Routine 6), 2 with acknowledgeOnly and 1 with
  hideIcon + confirmDanger (vendor-variant mock) match no Tone; 18 not compared.
- Baseline: all 21 artifacts stamped 27-11-2026, audit `drift: []`; examples re-stamped after the data move, still `drift: []`.

## Rules

- Targets: the Kit (`EjNi6o8f17n4Xg9CbKpQ8N`) only. Explore and PI files are `blocked` until
  `docs/ux/figma-files.md` is approved. The team file `SEaqxbB0mm9SixeyOP2G9D` is never written.
- Node ids are never stored; nodes are found by page + name.
- Code is listed in the plan but is a separate step under the repo pre-build rules, never run by the plan.
- Master edits are specs: `docs[].edits[]` in specs.json, applied by `cli.mjs master`. `plan --change add-variant
  --value "Axis=Value"` or `--change add-property --value "Name=BOOLEAN|TEXT" --bind "<layer>"` proposes the
  edit JSON in step s1. A new variant copies the default variant (ASSUMPTION PIPE-3: put its NDBX props in
  "instance" before Go). Only a brand-new master is still a reviewed one-off script (PIPE-1).
- owner.layer follows Loom: L1 NDBX/A1 library (never a target), L2 our Kit (every Kit artifact), L3 shell,
  L4 another team's MFE or side-panel tool, L5 our MFE screens, L6 prototype-only tools, "?" when unknown.
- Inside a variant, find layers with a tree walk: `findOne` does not reach text in nested instances.
  A clone lands on the current page: append it to the target page before using it.
- Cookbook examples are specs: `scripts/cookbook/examples/<name>.data.json` holds the content, `<name>.js` is
  the generator, printed with `node scripts/cookbook/cli.mjs example <name>`. inputsHash covers both, so an
  edit to either marks the example stale. Converted 27-11-2026; the rebuilt CC-17 examples hash the same as
  before the move, and the screen map data was extracted by evaluating the old literals.
- `cli.mjs check` also fails on a `.clone()` with no `appendChild` or `// placed:` note on the same line
  (a clone lands on the current page).
- After adding a CO master or recipe, add its manifest entry; `cli.mjs check` fails if a specs.json or
  recipes.json entry has none.

## Screens that mirror a prototype page

Measure the running page first (`npm run figma:measure`), draw from the numbers, then verify
(`npm run figma:verify`) and keep `npm run audit:figma-fit` green. Steps and tolerances: the section
"Measure first, verify after" in `.claude/skills/figma-doc/SKILL.md`. Run them only through `scripts/figma-doc/fit-run.mjs` (`npm run figma:fit`), which orders fit-text, the layout parts in `scripts/figma-doc/fit/` and fit-text again.
