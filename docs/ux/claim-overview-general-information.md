# Claim Overview: General information, aligned to production's card (2026-12-15)

Asked by the designer with a screenshot of production's General Information card (Claim ID CL-C-00063671-2026.6505.3).

## What changed

Row 1 is now five fields, as in production: Claim ID, Client, Assigned Claim handler, Loss event ID, Mass Event.
Row 2 is unchanged and already matched: Claim status, Proximate loss cause, Incident circumstance, Date of Loss,
Risk score. Row 3 starts with Risk status, as in production, and carries the four fields production's card does not
have: Broker, Notification date, Client contact, Policy. Before, those four sat in row 1, which made it two lines
(9 fields) where production has one (5).

The four fields live in `components/claim-extra-fields` (one small component, like the mass event card), used by the
open and the closed layout, so the template got shorter (321 to 302 lines).

## ASSUMPTION

- **GI-1:** the four extra fields stay. Tickets BMPCC-12160, 11006, 241 (Broker) and 219 (Notification date) rely on
  them, and production not having them yet is a gap in production, not a reason to take them out of the prototype.
  They moved out of row 1 so the card reads like production's. If they should go, delete `app-claim-extra-fields`.
- **GI-2:** the heading stays "General information" (sentence case). Every other card here is sentence case
  ("FNOL acknowledgement", "Recent activities"); production's Title Case is its own style.
- **GI-3:** the link stays "Edit claim details", not production's "Edit loss information". The page itself is named
  "Edit claim details" (the 2026-11-13 call, and BMPCC-18492 and 19113 use that name). A link must say what the
  page it opens is called.
- **GI-4:** "Date of Loss" keeps its capital L (production writes "Date of loss"); changing it is one word if wanted.

## Wording (BMPCC-22666, same request)

"Take claim" became "Assign to me" and "Reassign" became "Assign to…", so the two actions read as a pair
(`shared/components/reassign-claim-modal`, the claims list, the manager dashboard, ticket text). Done in the
BMPCC-22666 Loom room, finished here.
