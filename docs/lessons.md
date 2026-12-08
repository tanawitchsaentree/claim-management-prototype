# Lessons from work in Loom

One line each, newest last. Written from Loom when a designer shares a lesson; every Claude session reads this (CLAUDE.md points here). Commit it like any other change.

- 2026-11-29 A check that reads code one line at a time misses a value split over lines; read one declaration or statement at a time, and plant the cases it must catch (multi-line, fallback, inline style) before trusting it. (from: Loom self-review of audit:token-traps)
- 2026-12-01 A Figma screen starts from the same page in the running prototype, not from another Kit screen: read its frame first (which side menu, which item is active: sidebar.ts isClaimRoute, GLOBAL_NAV vs CLAIM_NAV_TEMPLATE) and name that route as the pattern source. CO/App Shell is the claim-page frame (10 claim menu items, Claim overview active); the BMPCC-22395 dashboard concepts were drawn inside it and looked like a claim page. (from: BMPCC-22395 Figma concepts, 76cec657)
- 2026-12-08 A Figma screen is drawn from numbers measured in the running prototype and checked against it afterwards (`npm run figma:measure`, `figma:verify`, `audit:figma-fit`); an audit that compares the Kit only with itself cannot see that the screen is wrong. (from: Claim overview, 316 to 67 mismatches)
