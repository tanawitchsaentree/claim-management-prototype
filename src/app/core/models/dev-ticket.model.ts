import { PostLandHook } from '../scenario/scenario-stage.model';
import { ScenarioOverrides } from '../mock/state/mock-state.service';
import { TourStep } from '../services/tour.service';

// Shape of public/tickets/*.json — the prototype's own review-ticket
// registry (Jira-style ticket + AC/scenario data, not the Jira-synced
// tracker's `ticket` table). Moved here from
// features/claims/dev-banner/claim-dev-helper.service.ts (2026-08-20) so
// core/services/prototype-scenario.service.ts can load/apply these tickets
// too, without core depending on a features/ file.
export type PreconditionPage =
  | 'overview'
  | 'sections'
  | 'fnol-search'
  | 'fnol-loss-info'
  | 'fnol-entities-damages'
  | 'fnol-policies'
  | 'fnol-skeleton'
  | 'fnol-skeleton-parties'
  | 'fnol-reserves'
  | 'fnol-summary'
  // /claims/:id/financial — GG booking ticket (pageRoute's default branch).
  | 'financial'
  // /claims/:id/heads-up — BMPCC-22350 Large Loss Heads-Up (default branch too).
  | 'heads-up'
  | 'any';

export interface PreconditionItem {
  text: string;
  page: PreconditionPage;
  role: 'tested-visible' | 'setup' | 'metadata';
  hint?: string;
}

export type BuildStatus = 'done' | 'partial' | 'todo';

/**
 * One replayable step of an AC's howToTest (scripts/review-shots.mjs).
 * - click: a button/link/menu item by its visible name or aria-label; nth picks
 *   the nth match (0 = first), e.g. "Add reserve" on Claim 2 = nth 1.
 * - choose: open the dropdown whose field label is `choose`, pick `option`.
 * - waitFor: wait until this text is on screen (e.g. "claims created" after Submit).
 * - waitMs: pause, for an animation that has to finish. Prefer waitFor.
 */
export type ReviewStep =
  | { click: string; nth?: number }
  | { choose: string; option: string }
  | { waitFor: string }
  | { waitMs: number };

export interface TicketAC {
  id: string;
  statement: string;
  plainStatement?: string;
  page: PreconditionPage;
  buildStatus: BuildStatus;
  /**
   * Claim this AC is asserted against, when it differs from the ticket's
   * `targetClaim` (2026-09-01, BMPCC-17779 phase B). A ticket about a
   * claim-level state machine has to describe several states at once, and one
   * seeded claim cannot be in all of them — the recovery ACs run across
   * CLM-2024-001 (No), CLM-2024-024 (Yes, no case) and CLM-2024-003 (Yes,
   * case running). Read by audit-ac-logic.mjs and by the dev banner's state
   * inspector; unset means "use the ticket's targetClaim".
   */
  targetClaim?: string;
  setup: {
    description: string;
    preconditions: (string | PreconditionItem)[];
    stateOverrides: ScenarioOverrides;
    postLand?: PostLandHook[];
  };
  expectedUI: {
    description: string;
    visualCues: string[];
  };
  howToTest: {
    route: string;
    trigger: string;
    expectedResult: string;
    /**
     * v2.7 (2026-11-24): the trigger as clicks a script can replay, so
     * `npm run shots` pictures the state the AC is about, not only the
     * landing screen. Optional; without it the review page shows the landing
     * screen and marks it "needs a click" when it matches another AC's.
     */
    steps?: ReviewStep[];
    /**
     * 2026-12-01: CSS selector of the part of the UI this AC is about. Opening
     * the AC in "Why you're here" applies its state and rings this element
     * (AcFocusService). Optional: without it a **bold** label from the AC's
     * "You see" text is looked for, and if that is not on screen, no ring.
     */
    focus?: string;
  };
  expectedOutcome?: {
    pendingTasks?: number;
    doneTasks?: number;
    openSections?: number;
    closedSections?: number;
    overviewStatus?: string;
    canClose?: boolean;
    buttonVisible?: boolean;
    buttonEnabled?: boolean;
    tooltipContains?: string;
    closedByName?: string;
    closureReason?: string;
    taskStatuses?: Record<string, string>;
    sectionStatuses?: Record<string, string>;
    // BMPCC-17779 — the recovery-potential decision and the state derived from
    // it, plus how many recovery cases the recovery domain holds for the claim.
    recoveryPotential?: 'yes' | 'no' | null;
    recoveryPotentialState?: 'unanswered' | 'yes-pending' | 'yes-active' | 'yes-settled' | 'no';
    recoveryCasesCount?: number;
    openRecoveryCasesCount?: number;
  };
}

export interface DevTicket {
  ticketId: string;
  /** Parent Jira epic ID, when a confirmed mapping exists — do not guess, leave unset otherwise. */
  epicId?: string;
  module: string;
  title: string;
  targetClaim: string;
  pages: PreconditionPage[];
  // Extended (2026-08-20, tour-system audit) to optionally carry structured
  // TourStep objects alongside the original plain-text narrative. Both kinds
  // become real tour steps (2026-08-21 fix — string entries were previously
  // filtered out before reaching TourService, silently dropping most of the
  // authored walkthrough): a TourStep entry (has `targetId`) highlights an
  // element; a plain string becomes an untargeted, centered narrative step.
  walkthroughSteps: (string | TourStep)[];
  acceptanceCriteria: TicketAC[];
  /**
   * v2.8 (2026-11-25): what the design did beyond the literal ticket, so a BA
   * sees what was assumed, added or is still open before anything is agreed.
   * Read by the workspace (/workspace) and the Jira hand-off; the app ignores it.
   */
  designNotes?: DesignNote[];
  /** v2.8: designed before the ticket's ACs were settled. Such a ticket's versions cannot be Final until its assumed/open notes are decided. */
  aheadOfTicket?: boolean;
}

/** v2.8. One thing the design decided or added that the ticket does not say. */
export interface DesignNote {
  /** "AN-1" (assumed), "AD-1" (added), "OQ-1" (open question). */
  id: string;
  /** assumed: the ticket is unclear, the design picked a reading. added: not asked for, put in on purpose. open: needs an answer. */
  kind: 'assumed' | 'added' | 'open';
  text: string;
  why?: string;
  /** ACs this note is about. */
  acs?: string[];
  /** open questions: who has to answer (PO, BA, dev, business). */
  askWho?: string;
  status: 'waiting' | 'confirmed' | 'rejected';
  decidedBy?: string;
  decidedAt?: string;
  /**
   * v2.9. Claude's call while the note waits for a person: the prototype is built on this choice so
   * work does not stop. status stays 'waiting', so Final stays blocked until a person confirms.
   */
  provisional?: ProvisionalChoice;
}

/** v2.9. A choice Claude made for a waiting note, and the commits that built it. */
export interface ProvisionalChoice {
  choice: string;
  why: string;
  by: 'Claude';
  at: string; // ISO
  builtIn?: string[]; // commit hashes
}

export interface TicketIndexEntry {
  id: string;
  file: string;
  module: string;
  title: string;
}

export interface TicketIndex {
  tickets: TicketIndexEntry[];
}
