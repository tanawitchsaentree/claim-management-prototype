# Lessons from work in Loom

One line each, newest last. Written from Loom when a designer shares a lesson; every Claude session reads this (CLAUDE.md points here). Commit it like any other change.

- 2026-11-29 A check that reads code one line at a time misses a value split over lines; read one declaration or statement at a time, and plant the cases it must catch (multi-line, fallback, inline style) before trusting it. (from: Loom self-review of audit:token-traps)
- 2026-12-01 A Figma screen starts from the same page in the running prototype, not from another Kit screen: read its frame first (which side menu, which item is active: sidebar.ts isClaimRoute, GLOBAL_NAV vs CLAIM_NAV_TEMPLATE) and name that route as the pattern source. CO/App Shell is the claim-page frame (10 claim menu items, Claim overview active); the BMPCC-22395 dashboard concepts were drawn inside it and looked like a claim page. (from: BMPCC-22395 Figma concepts, 76cec657)
- 2026-12-08 A Figma screen is drawn from numbers measured in the running prototype and checked against it afterwards (`npm run figma:measure`, `figma:verify`, `audit:figma-fit`); an audit that compares the Kit only with itself cannot see that the screen is wrong. (from: Claim overview, 316 to 67 mismatches)
- 2026-12-09 In a Figma master, an NDBX instance nested inside another instance ignores `resize()` and min-size: change its hug sizing and padding instead, and fix a header height by the padding that makes it, never by forcing the height. Run the Figma fit only through `npm run figma:fit` (`fit-run.mjs`: text, layout, text), never the parts by hand. (from: Claim overview, 67 to 3 mismatches)
- 2026-12-09 Find a Figma chip by the words in it, never by its old colour.
- 2026-12-09 Anything the Kit cannot hold yet needs a named audit exception with an owner and an end date (`specs.json auditExceptions`) and a task to close it, not a quiet overlay.
