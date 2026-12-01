# Figma files: where each kind of work lives

Status: plan, 2026-11-25. Nothing built yet beyond the kit. Pilot ticket when approved: BMPCC-22666.

Goal: anyone (designer, BA, dev) finds the right frame in two clicks and never wonders which one is current.

## Three kinds of file, nothing else

1. **Claims · Kit**: components and their generated docs. One file, published as a library. Built (scratch file `EjNi6o8f17n4Xg9CbKpQ8N` for now).
2. **Claims · PI <number>**: delivery work of one PI. One file per PI. Screens only from the kit.
3. **Claims · Explore**: ideas and proposals not decided yet. One file. Nothing here is built by dev.

4. **Claims · Cookbook** (planned, 2026-12-01): the Commercial Claims cookbook, one page per recipe. Its examples use Kit masters, so it can only leave the Kit once the Kit is published as a library. The Kit is a scratch file in Allianz Drafts, and a Drafts file cannot be published: it has to move into the `Claims Design` team project first (a move only the designer can do in Figma). Until then the cookbook lives in the Kit, after the Playground: `📕 Cookbook · Start here`, `↳ Screen map · who owns what`, then each chapter page (`📕 1 · Changing data` ...) followed by one `↳ CC-n · <title>` page per written recipe. Planned recipes have no page; their chapter page and Start here list them.

Figma projects: `Claims Design` holds Kit, Explore and the running PI files. A finished PI file moves to `Claims Archive`. No other files; a scratch idea goes in Explore, not a new file.

## Inside a PI file

- First page `Index`: generated list of every ticket in the PI, grouped by epic: key, title, status, current version, link to its section. This is where a BA starts.
- Then one page per epic: `<Epic name> · <EPIC-KEY>`.
- On an epic page, one section per ticket: `<KEY> · <title>`, in sprint order, top to bottom.
- Inside a ticket section:
  - header row (generated): key, title, sprint, assignee, status, version, links to Jira and to prototype vN;
  - one column per version, left to right: `v1 · Final`, `v2 · Draft`;
  - one row per AC; frame names `<KEY> · <AC id> · v<n>`;
  - sub-tasks are notes on the AC they touch.

## Statuses

Only the four from the prototype: Draft, Presented, Final, Superseded. Shown as a tag in the ticket header and on each version column; never typed by hand, read from the tracker by the generator.

## Changes and feedback

- A Final column is never edited. A change opens the next column as Draft. Closed work that must change gets a new ticket, linked to the old one.
- Freezing a version also names a Figma version-history point `<KEY> v<n> Final`, same name as the prototype tag.
- Comments may be left in Figma; decisions are written in Jira. Each comment ends as one of: fixed in the current Draft, moved to Explore as a proposal, or a new ticket. The reply says which, then it is resolved.
- Explore pages are named `<KEY> · Idea <n>`, matching git branches `idea/<key>-<n>`.

## Who looks where

- Dev: the Jira link "Figma vN · Final" lands on that column. Nothing else.
- BA: the Index page, then the ticket section.
- Designer: the Draft column; ideas in Explore.

## Kept tidy by a check, not by memory

The audit (extension of `scripts/figma-doc.mjs audit`) fails when: a status on canvas differs from the tracker, a Final column changed after its freeze stamp, a frame name breaks the pattern, a ticket section has no header, or a comment is unresolved after the agreed number of days.

## Open for the designer

- Move the Kit from Drafts into the `Claims Design` project and publish it, so the cookbook can be its own file and `📄 Screens` / `🧪 Playground` can leave the Kit for the PI and Explore files.

- Do BA comment in Figma, or in Jira only.
- How many days a comment may stay open before the audit flags it.
