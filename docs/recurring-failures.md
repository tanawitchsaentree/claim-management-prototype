# Recurring failures and their checks (read of all 667 commits, 2026-11-29)

Source: every commit message from 2026-05-15 to 2026-11-27 (266 are `fix:`), checked against package.json, scripts/audit-*.mjs, CLAUDE.md, .claude/*.md and CONVERSIONS.md. Counts are "about" unless hashes are given. Fixes went from 0% of commits in May to 54% in September (67 of 123), 46% in October, 40% in November. Bursts follow feature pushes (10-20 Global Genius, 09-25 location, 10-02 Edit claim details), not the Angular 22 upgrade.

## Biggest finding

The pre-commit gate was not connected to git. Audits sat red for days (e2b29c91, 480c9d23, 885d152e) and two checks passed silently for months (hardcoded-data matched zero files until 09-25; review shots passed blank pages until 11-24). Fixed 2026-11-29: `.githooks/pre-commit`, turned on by `npm install` (`prepare`).

## Themes, most first, and what now stops each

1. **Edit claim details redesigned over and over** (28 commits, 17 on 10-02). Layout decided in code. Guard: rule only (RULE 0, wait for product decisions). A check cannot decide design; the UX loop in docs/ux comes first.
2. **CI vs the Nexus registry** (26, workflow added and removed 4 times, quiet since 07-24). @allianz packages only on Nexus. Guard: CONTRIBUTING.md. Rule: no CI.
3. **Data that never reaches other screens, or works only on the demo claim** (about 20: 0a0dbaaf, 3c282e9d, d78727c4, 31c5355a, d28adb80). Per-claim JSON for a few IDs; services importing frozen JSON. **New check: `audit:frozen-json`** (no new import of core/mock/data/*.json outside the mock layer; 4 existing frozen). `npm run smoke` still runs by hand.
4. **Add location drifting from production** (about 12, 6 on 09-25). Three components implement it. Guard: none in the repo yet (see memory: check all 3 before touching location UX).
5. **Hand-rolled UI instead of NDBX** (about 15). Partly automatic (ndbx-host-display, status-colors, table-empty, button-size), rest BLESSED.md / PRE_BUILD.
6. **DEV banner and persona on the deployed build** (7 flips, about 10 fixes). Guard: verify:live by hand + RULE 1.
7. **Modal spacing in the shared mixin** (about 10; 3 after audit:modal-padding existed). The audit checks the SCSS shape, not the rendered gap. Next: measure the gap in smoke.
8. **Ticket ACs drifting from Jira and mock data** (about 12). Data side: audit:ac-logic. Jira side: rule only.
9. **Colour and font traps** (about 10; f923273a, 9d885fba white on white). audit:theme sees raw values, not a white token used as text. **New check: `audit:token-traps`** (--text-02 / --negative as color, background, border, fill or stroke; 13 existing uses in 5 files frozen; on a dark surface mark `/* inverse: why */`).
10. **Audits broken or ignored** (about 8). **Fixed by the git hook.**
11. **Em dash in copy** (about 8, then the 11-17 sweep). audit:emdash-copy since 11-23.
12. **Uncommitted or mis-split work** (about 6; ac87764d committed Chrome cache, e65c4a4a). **New: `deploy-guard`** (deploy stops on a dirty tree). The Chrome cache path was ignored with a pattern that never matched; fixed, and 20 cache files that were in git are removed from the index.
13. **Date format** (5; daa2ec7a still showed 2024-01-14). audit:date-format flags hand-rolled formatters, not raw ISO in templates. Next: template interpolation of date fields without the appDate pipe.
14. **Mock state cache not invalidated** (936a260b; STATE_VERSION bumped 17 times across about 100 data commits). **New check: `audit:state-version`** (mock data JSON changed without a STATE_VERSION bump).

## Frozen link with a page on the end opens the main prototype

2026-12-11, reported twice. GitHub Pages serves only the root `404.html` for an address that is not a real file, so `/v/bmpcc-22350-v1/dashboard` gave the main build and the address jumped. Every local check passed because the dev server answers every route. Fix: a hand-over script in the root 404.html (`scripts/stamp-main.mjs`). Check: `npm run verify:live` opens every published version and idea with a page on the end and fails if it lands on main. It can only be tested on the deployed site.

## Who finds the bugs

About 49 commits credit the user or the team; about 10 fixes say self-QA or an audit found them. Most of the rest describe symptoms seen on screen. The checks above move some of that left; design calls (theme 1) stay with the designer.

## When a new failure repeats

Write it here with the commits, then ask: can a script see it? If yes, add an `audit:*` (a ratchet if old code breaks it), put it in `pre-commit`, and prove it fails on a planted example before trusting it. If no, it stays a rule, and the rule says why a script cannot see it.
