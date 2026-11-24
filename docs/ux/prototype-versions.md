# Prototype versions: one frozen link per ticket version

Status: built 2026-11-24 (page `/workspace`, scripts below). D1 and D2 still open; no real version frozen yet.

## How to run it

- `npm run workspace:sync`: Jira (PI, sprint, epic, ticket, sub-task) + repo facts + versions -> `public/workspace/data.json` (repo, safe to publish) and `jira.json` (company data, git-ignored, removed from every deployed build). Deploy runs it first.
- `npm run proto:version -- propose|merge|reject|freeze|set|list ...`: the only writer of `public/workspace/versions.json`. `freeze` makes an annotated tag `proto/<KEY>/vN`.
- `node scripts/version-build.mjs KEY N [--publish]`: builds vN from its tag in a git worktree, adds the stamp and per-version storage, and with `--publish` puts it on `v/<key>-vN/` without touching anything else.
- Main deploy now uses `gh-pages --add`, so frozen versions and the Ideas link survive it.

Tested 2026-11-24 with trial data on BMPCC-22666 (then removed): v1 Final from 17-11, v2 Draft with a merged proposal, one open proposal; frozen v1 built in 10 s, opened from disk the way GitHub Pages serves it, stamp and "Newer: v2" shown, storage keys prefixed `v:bmpcc-22666-v1:`. Not tested: a real `--publish` (outward), and a version whose package-lock differs from today (would run `npm ci` in the worktree).

## Why

2026-11-24 review: dev built from a ticket that was final, then the prototype
link changed after comments (some not decided, some new ideas). When the team
came back, the prototype no longer matched what dev built, and nobody could
show what the agreed version looked like. Other teams hand over a Figma flow
per ticket: one link per ticket, a new ticket and a new link when something
closed has to change.

Facts from this repo on the day:
- One link, overwritten on every deploy (165 deploys, no tags, no versions).
- `deploy:exploration` (a separate link for ideas) was set up on 2026-08-20 and never used.
- 36 of 46 ticket files carry an `[accepted-deviation]` waiting for product sign-off; 25 `ASSUMPTION` notes in code.
- Working rules pushed new work into the same link: build ahead of Jira, apply comments right away, deploy after each change.
- Every past state is still in git, so old versions can be rebuilt.

## Who has to use it

**BA (main user of this feature).** Writes the ACs in Jira and Confluence,
runs refinement, answers dev and QA questions, presents to stakeholders.
Does not use git or a terminal and must not need us to find anything.

Also: dev and QA (build and test against one version), stakeholders (see what
was presented), the designer (freezes versions, brings in comments).

## Story

As a BA, I open a Jira ticket and get to the exact prototype version that
matches the ACs I wrote, I can tell whether it is the agreed one, and I can
see what changed since, without asking the designer.

## Journey (see / know / do / feel)

1. **In Jira.** See a "Prototype v1 (Final)" link in the ticket. Know it will not change. Click it. Feel safe pasting it into Confluence.
2. **Lands in the prototype.** See the page of the ticket with the ticket already picked and a version stamp: `BMPCC-22666 · v1 · Final · 2026-11-20`. Know this is what dev builds.
3. **Checks the ACs.** Open the AC list (DEV banner), see per AC: built as written / built differently (with the reason in plain words) / not built. Click one to see that state.
4. **A comment comes in after Final.** The designer tries it on the Ideas link, not on v1. The BA sees it listed under the ticket as "Proposal, not decided".
5. **Decision to take it.** A v2 is frozen. v1 gets a notice "A newer version exists: v2" with a link; v1 itself does not change. The version list says what changed and who decided.
6. **A closed ticket has to change.** New Jira ticket, its own v1, with a "replaces BMPCC-xxxx v2" line.

## Pain points today

- P1 No way to point at "the agreed one".
- P2 Ideas and agreed work look the same.
- P3 No record of what changed, why, and who decided.
- P4 Only the designer can explain what is current.

## Needs

- N1 One click from the Jira ticket to the exact version.
- N2 Every screen says which ticket, version and status it is.
- N3 Status words a BA can use: Draft, Presented, Final, Superseded.
- N4 A version list readable without login to anything new: ticket, version, date, status, what changed, why, who decided.
- N5 Frozen links never change, even after later deploys.
- N6 Undecided ideas live on a separate Ideas link, clearly labelled.
- N7 AC check per version (built as written / differently / not yet) in plain words.

## Scenarios

- PV-1 BA opens the Final link from Jira: lands on the right page, ticket picked, stamp says Final.
- PV-2 BA opens an AC deep link (`?pt=TICKET&ac=AC-03`) of a frozen version: that AC's state is applied in that version.
- PV-3 After a later deploy of the main link, the v1 link still shows v1 (pixel-identical).
- PV-4 A comment idea is built on the Ideas link only; v1 and the main link are unchanged.
- PV-5 v2 is frozen: v1 shows "newer version v2" with a link; the list shows both with what changed.
- PV-6 Dev asks "which one?": the list and the stamp both say Final for exactly one version.
- PV-7 Reopened work: new ticket's v1 links to the old ticket's last version.
- PV-8 A past version (before this system) is rebuilt from git and frozen as "v0 (rebuilt from 2026-xx-xx)".

## How it would work (plain)

- **Main link:** only work that is Presented or Final. What dev builds.
- **Ideas link:** the existing exploration build. Comments, tries, new ideas such as the A1 layouts.
- **Frozen links:** `.../v/<ticket>-v<n>/`, one per frozen version, never overwritten.
- **Version list page** in the prototype (`/versions`), same password as today, no extra login. Also shown in the internal tracker's Links column.
- **Stamp** on every screen of a frozen or Ideas build.
- **Freezing:** the designer says "freeze BMPCC-xxxx as v1". The Jira link is posted only after he confirms each time.

## Technical risks found while planning

- Today's deploy replaces the whole published folder, so a frozen copy would be wiped on the next deploy. Deploy has to add instead of replace.
- All versions share one browser storage. A frozen version could pick up mock data left by a newer one. Storage keys need a per-version prefix.

## Decisions for the designer

- D1 Who can mark Final: designer only after the BA agrees (recorded by name), or the BA as well.
- D2 Whether past tickets get rebuilt v0 links now (PV-8) or only new work gets versions.
