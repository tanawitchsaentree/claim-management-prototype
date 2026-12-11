import { Injectable, Injector, inject, signal, Signal } from '@angular/core';
import { ClaimOverview, ClaimActivity } from '../../models/claim-overview.model';
import { ClaimSection, SectionStatus, SectionBlockers } from '../../models/section.model';
import { Task, TaskStatus } from '../../models/task.model';
import { Claim } from '../../models/claim.model';
import { LossInformation } from '../../models/loss-information.model';
import { LossEventSummary } from '../../models/dashboard-extended.model';
import { CwbLocation } from '../../models/cwb-location.model';
import { Note } from '../../models/note.model';
import { FinancialOverview } from '../../models/financial-overview.model';
import { ProviderAssignment } from '../../models/provider-assignment.model';
import { Party } from '../../models/party.model';
import { MockScenario, MOCK_SCENARIOS } from '../mock-config';
import { FinancialPatchOverride, applyFinancialPatch, appendTasks } from './apply-financial-overrides';
import { ScenarioSimulation } from '../../models/team.model';
import { GgDowntime } from '../../models/gg-dashboard.model';
import { ReservesStepOverride } from '../../models/reserve.model';

export interface ScenarioOverrides {
  taskStatuses?: Record<string, TaskStatus>;
  sectionStatuses?: Record<string, SectionStatus>;
  // v2.4 (BMPCC-22328 / 22660): also takes a section's own dateOfLoss and the
  // prototype-only simulateCloseError, merged the same way as the blocker flags.
  sectionBlockers?: Record<
    string,
    Partial<SectionBlockers & Pick<ClaimSection, 'dateOfLoss' | 'simulateCloseError'>>
  >;
  overviewPatch?: { claimId: string; patch: Partial<ClaimOverview> };
  claimsAppend?: Claim[];
  fnolStateOverride?: {
    selectedPolicy?: { policyId: string; policyNumber: string };
    selectedClient?: { clientId: string; clientName: string };
    path?: 'standard' | 'orphan' | null;
    // v2.4 (BMPCC-22665), FNOL Policies step. `policiesStep`: open the step on
    // the selected policy; `policySelection`: as if the handler confirmed these
    // policies (first = the one the FNOL runs on); `policyCreationFailFor`:
    // these fail once at Submit; `impactedPoliciesError`: the coverage check fails.
    policiesStep?: boolean;
    policySelection?: string[];
    policyCreationFailFor?: string[];
    impactedPoliciesError?: boolean;
    // v2.6 (FNOL-RESERVES-MULTI), Reserves step ready to use, see ReservesStepOverride.
    reservesStep?: ReservesStepOverride;
    // v2.10 (BMPCC-22635), the Summary as it is after Submit claim: these claims were opened,
    // so the result banner and their FNOL acknowledgement panels show without clicking through.
    submittedClaims?: string[];
  };
  cwbLocationsAppend?: CwbLocation[];
  notesAppend?: { claimId: string; notes: Note[] };
  paymentStatuses?: Record<string, 'Pending' | 'Processed' | 'Final'>;
  // GG booking states (gg-booking-states.json) — see apply-financial-overrides.ts.
  // v2.5 (gg-9-dashboard): a list patches several claims at once.
  financialPatch?: FinancialPatchOverride | FinancialPatchOverride[];
  tasksAppend?: Task[];
  // v2.4 (BMPCC-22395 / BMPCC-22666), applied in PrototypeScenarioService:
  // persona to view as (AuthService id), and dashboard / reassign dialog
  // states that real data can't reach (loading, error, stale, ...).
  activePersona?: string;
  simulate?: ScenarioSimulation;
  // v2.4 (BMPCC-18492): merge into one claim's loss-information record, e.g. CBI answers.
  lossInformationPatch?: { claimId: string; patch: Partial<LossInformation> };
  // v2.5 (gg-9-dashboard): planned / ongoing Global Genius downtime.
  ggDowntime?: GgDowntime;
}
import overviewData from '../data/claim-overview.json';
import activitiesData from '../data/claim-activities.json';
import sectionsData from '../data/sections.json';
import tasksData from '../data/tasks.json';
import claimsData from '../data/claims.json';
import lossInfoData from '../data/loss-information.json';
import lossEventsData from '../data/loss-events.json';
import financialOverviewData from '../data/financial-overview.json';
import providerAssignmentsData from '../data/provider-assignments.json';

export interface MockState {
  overviews: Record<string, ClaimOverview>;
  activities: ClaimActivity[];
  sections: ClaimSection[];
  tasks: Task[];
  claims: Claim[];
  lossInformation: LossInformation[];
  lossEvents: LossEventSummary[];
  // Keyed by claimId, same idempotent insert-then-patch pattern as `overviews`
  // — added because MockFinancialOverviewService used to keep this in a bare
  // in-memory Map with no sessionStorage backing at all, silently losing every
  // reserve added on a page reload while everything else in the app survived.
  financialOverviews: Record<string, FinancialOverview>;
  // Was a bare in-memory array inside MockProviderService with no persistence
  // and no way to add to it at all — "Instruct provider" from a Section just
  // navigated here with zero way to actually create an assignment.
  providerAssignments: ProviderAssignment[];
  // Parties added to a claim at runtime (the insured and broker a Link policy adds, and
  // the ones typed during skeleton creation). Read together with parties.json by
  // MockPartiesService, so Make payment's payee list and the claim's parties see them.
  addedParties: Party[];
  // Planned / ongoing GG downtime (dashboard banner). Absent = GG is up.
  ggDowntime?: GgDowntime;
}

const STORAGE_KEY = 'champ-mock-state';
const STORAGE_SCENARIO_KEY = 'champ-mock-scenario';
const STORAGE_VERSION_KEY = 'champ-mock-version';
// Bumped for BMPCC-17779 — claim-overview.json gained recoveryPotential on
// four records. Without a bump, anyone with cached state keeps the old
// overviews and every seeded claim reads as unanswered.
//
// Bumped again for phase B: CLM-2024-003 gained an overview record (the
// recovery-domain demo claim) and every record gained `hasRecoveryCase`.
// Cached state without the new field reads a claim with a running recovery
// case as "no case set up", which is a closure blocker that cannot be cleared.
// Bumped again: added `financialOverviews` and `providerAssignments` — cached
// state from before these keys existed would throw reading them.
// Bumped again: SK-2024-001 gained `causeOfLoss` + a seeded section — cached
// state from before this claim had a section would keep showing "No sections
// found" after Link policy no matter what the code does now.
// Bumped again: that section's entity was wrongly named after the claimant
// ("Material damage — Jonas Kaufmann") instead of the property affected —
// fixed to "Munich Warehouse", and SK-2024-001 gained a `location`.
// Bumped again: 5 new claims added for Mara Mustermann (CLM-2024-025..029)
// so the dashboard's default "My claims / Last 30 days" view isn't empty —
// their dateCreated/dateUpdated use the new "today-Nd" resolver instead of
// literal dates specifically so this doesn't rot again.
// Bumped again: added SK-2024-004 and bumped SK-2024-001's dateUpdated to
// "today" — user wanted the Claims portfolio widget's top-5 to show a mix
// including at least 2 skeleton claims (only 'awaiting-policy' skeletons
// are eligible there; 'matched'/'abandoned' are deliberately excluded).
// Bumped again: CLM-2024-001's reserves were re-seeded (production-style IDs,
// sectionId/sectionCode, party names) and section-level reserves now derive from
// the claim-level list. Cached reserves would show blank Section codes.
// Bumped again: six new skeleton claims (SK-2024-005..010), one per conversion
// flow in docs/SKELETON_CONVERSION_FLOWS.md; cached claims would not list them.
// Bumped again: CLM-2024-001's overview cause now says Fire (it said Water damage while
// its loss information and circumstance said Fire / hot work).
// Bumped again: `addedParties` (parties a Link policy adds to the converted claim).
// Bumped again: section entities are now the loss location's address (as in production's
// Entity column), not names of buildings and things; cached sections keep the old names.
const STATE_VERSION = 'pi5-all-v4'; // v4: policies POL-2024-025..029 added, so the five claims that pointed at them open a policy (audit:mock-refs); v3: team tasks due relative to today (BMPCC-22395 AC-16); v2: CLM-2024-028 seeded overview (gg-9-dashboard)

// Seed dates written as literal ISO strings silently rot: the dashboard's
// "Last 30 days" filter compares against real wall-clock Date.now(), so a
// claim seeded as "2 weeks old" stops qualifying the moment 2+real weeks
// pass since whoever wrote that literal — the exact failure the
// claims-portfolio-widget's own code comment already calls out. A seed
// date written as "today-Nd" instead is resolved HERE, at load time, so it
// stays "N days old" forever regardless of when the app is actually opened.
// "today+Nd" (added 2026-11-29) is for due dates that must stay in the future.
const RELATIVE_DATE = /^today(?:([-+])(\d+)d)?$/;
function resolveRelativeDate(value: string): string {
  const m = RELATIVE_DATE.exec(value);
  if (!m) return value;
  const days = m[2] ? Number(m[2]) * (m[1] === '+' ? 1 : -1) : 0;
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}
function resolveClaimDates(claims: Claim[]): Claim[] {
  return claims.map(c => ({
    ...c,
    dateCreated: resolveRelativeDate(c.dateCreated),
    dateUpdated: resolveRelativeDate(c.dateUpdated)
  }));
}

function defaultState(): MockState {
  return {
    overviews: overviewData as unknown as Record<string, ClaimOverview>,
    activities: activitiesData as unknown as ClaimActivity[],
    sections: sectionsData as unknown as ClaimSection[],
    tasks: (tasksData as unknown as Task[]).map(t => ({ ...t, dueDate: resolveRelativeDate(t.dueDate) })),
    claims: resolveClaimDates(claimsData as unknown as Claim[]),
    lossInformation: lossInfoData as unknown as LossInformation[],
    lossEvents: lossEventsData as unknown as LossEventSummary[],
    // financial-overview.json is an array (one entry per seeded claim), unlike
    // claim-overview.json which is already claimId-keyed — reshape once here.
    financialOverviews: Object.fromEntries(
      (financialOverviewData as unknown as FinancialOverview[]).map(f => [f.claimId, f])
    ),
    providerAssignments: providerAssignmentsData as unknown as ProviderAssignment[],
    addedParties: []
  };
}

@Injectable({ providedIn: 'root' })
export class MockStateService {
  private readonly injector = inject(Injector);

  private readonly _state = signal<MockState>(this.hydrateState());
  private readonly _scenario = signal<MockScenario>(this.hydrateScenario());

  readonly state: Signal<MockState> = this._state.asReadonly();
  readonly scenario: Signal<MockScenario> = this._scenario.asReadonly();

  patchOverview(claimId: string, partial: Partial<ClaimOverview>): void {
    const cur = this._state();
    const existing = cur.overviews[claimId];
    if (!existing) return;
    this._state.set({
      ...cur,
      overviews: { ...cur.overviews, [claimId]: { ...existing, ...partial } }
    });
    this.persist();
  }

  /**
   * Inserts an overview record for claimId only if one doesn't exist yet — idempotent.
   * Needed for claims that aren't in claim-overview.json yet (e.g. a skeleton/orphan
   * claim opened via Search before it's matched to a policy): patchOverview() above
   * refuses to write to a nonexistent key, so without this, edits to such a claim
   * silently no-op.
   */
  ensureOverview(claimId: string, overview: ClaimOverview): void {
    const cur = this._state();
    if (cur.overviews[claimId]) return;
    this._state.set({
      ...cur,
      overviews: { ...cur.overviews, [claimId]: overview }
    });
    this.persist();
  }

  patchFinancialOverview(claimId: string, partial: Partial<FinancialOverview>): void {
    const cur = this._state();
    const existing = cur.financialOverviews[claimId];
    if (!existing) return;
    this._state.set({
      ...cur,
      financialOverviews: { ...cur.financialOverviews, [claimId]: { ...existing, ...partial } }
    });
    this.persist();
  }

  /** Insert-if-missing — same idempotency reason as `ensureOverview`. */
  ensureFinancialOverview(claimId: string, overview: FinancialOverview): void {
    const cur = this._state();
    if (cur.financialOverviews[claimId]) return;
    this._state.set({
      ...cur,
      financialOverviews: { ...cur.financialOverviews, [claimId]: overview }
    });
    this.persist();
  }

  patchSection(sectionId: string, partial: Partial<ClaimSection>): void {
    const cur = this._state();
    this._state.set({
      ...cur,
      sections: cur.sections.map(s => (s.id === sectionId ? { ...s, ...partial } : s))
    });
    this.persist();
  }

  // Section creation primitive (Stage 3, FNOL/claim-file model fix) — writes
  // through the same signal + sessionStorage pipeline as every other mutation
  // here, so a created section survives reload the same way closure does.
  appendSections(sections: ClaimSection[]): void {
    const cur = this._state();
    this._state.set({ ...cur, sections: [...cur.sections, ...sections] });
    this.persist();
  }

  appendParties(parties: Party[]): void {
    const cur = this._state();
    this._state.set({ ...cur, addedParties: [...cur.addedParties, ...parties] });
    this.persist();
  }

  removeSections(ids: string[]): void {
    const cur = this._state();
    this._state.set({ ...cur, sections: cur.sections.filter(s => !ids.includes(s.id)) });
    this.persist();
  }

  appendProviderAssignments(assignments: ProviderAssignment[]): void {
    const cur = this._state();
    this._state.set({
      ...cur,
      providerAssignments: [...cur.providerAssignments, ...assignments]
    });
    this.persist();
  }

  patchProviderAssignment(assignmentId: string, partial: Partial<ProviderAssignment>): void {
    const cur = this._state();
    this._state.set({
      ...cur,
      providerAssignments: cur.providerAssignments.map(a =>
        a.assignmentId === assignmentId ? { ...a, ...partial } : a
      )
    });
    this.persist();
  }

  patchClaims(updater: (claims: Claim[]) => Claim[]): void {
    const cur = this._state();
    this._state.set({ ...cur, claims: updater(cur.claims) });
    this.persist();
  }

  patchTasks(updater: (tasks: Task[]) => Task[]): void {
    const cur = this._state();
    this._state.set({ ...cur, tasks: updater(cur.tasks) });
    this.persist();
  }

  patchActivities(updater: (items: ClaimActivity[]) => ClaimActivity[]): void {
    const cur = this._state();
    this._state.set({ ...cur, activities: updater(cur.activities) });
    this.persist();
  }

  patchLossInformation(updater: (items: LossInformation[]) => LossInformation[]): void {
    const cur = this._state();
    this._state.set({ ...cur, lossInformation: updater(cur.lossInformation) });
    this.persist();
  }

  appendLossEvents(events: LossEventSummary[]): void {
    const cur = this._state();
    this._state.set({ ...cur, lossEvents: [...cur.lossEvents, ...events] });
    this.persist();
  }

  patchLossEvent(lossEventId: string, partial: Partial<LossEventSummary>): void {
    const cur = this._state();
    this._state.set({
      ...cur,
      lossEvents: cur.lossEvents.map(e =>
        e.lossEventId === lossEventId ? { ...e, ...partial } : e
      )
    });
    this.persist();
  }

  reset(): void {
    sessionStorage.removeItem(STORAGE_KEY);
    sessionStorage.removeItem(STORAGE_SCENARIO_KEY);
    this._state.set(defaultState());
    this._scenario.set(MOCK_SCENARIOS['default']);
    // Lazy-resolve to avoid circular DI at construction time — both services are providedIn:root
    import('../services/mock-section.service').then(m =>
      this.injector.get(m.MockSectionService).resetCache()
    );
    import('../services/mock-cwb.service').then(m =>
      this.injector.get(m.MockCwbService).resetCache()
    );
    import('../services/mock-provider.service').then(m =>
      this.injector.get(m.MockProviderService).resetCache()
    );
    import('../services/mock-payments.service').then(m =>
      this.injector.get(m.MockPaymentsService).resetCache()
    );
  }

  async resetAsync(): Promise<void> {
    sessionStorage.removeItem(STORAGE_KEY);
    sessionStorage.removeItem(STORAGE_SCENARIO_KEY);
    this._state.set(defaultState());
    this._scenario.set(MOCK_SCENARIOS['default']);
    const sectionMod = await import('../services/mock-section.service');
    this.injector.get(sectionMod.MockSectionService).resetCache();
    const cwbMod = await import('../services/mock-cwb.service');
    this.injector.get(cwbMod.MockCwbService).resetCache();
    const providerMod = await import('../services/mock-provider.service');
    this.injector.get(providerMod.MockProviderService).resetCache();
    const paymentsMod = await import('../services/mock-payments.service');
    this.injector.get(paymentsMod.MockPaymentsService).resetCache();
  }

  loadScenario(name: string): void {
    const scenario = MOCK_SCENARIOS[name];
    if (!scenario) return;
    this._scenario.set(scenario);
    sessionStorage.setItem(STORAGE_SCENARIO_KEY, name);
  }

  loadStatePreset(overrides: ScenarioOverrides): void {
    const cur = this._state();
    let next = { ...cur };

    if (overrides.taskStatuses) {
      const map = overrides.taskStatuses;
      next = {
        ...next,
        tasks: next.tasks.map(t => (map[t.taskId] ? { ...t, status: map[t.taskId] } : t))
      };
    }

    if (overrides.sectionStatuses) {
      const map = overrides.sectionStatuses;
      next = {
        ...next,
        sections: next.sections.map(s => (map[s.id] ? { ...s, status: map[s.id] } : s))
      };
    }

    if (overrides.sectionBlockers) {
      const map = overrides.sectionBlockers;
      next = {
        ...next,
        sections: next.sections.map(s => (map[s.id] ? { ...s, ...map[s.id] } : s))
      };
    }

    if (overrides.overviewPatch) {
      const { claimId, patch } = overrides.overviewPatch;
      const existing = next.overviews[claimId];
      if (existing) {
        next = { ...next, overviews: { ...next.overviews, [claimId]: { ...existing, ...patch } } };
      }
    }

    if (overrides.claimsAppend?.length) {
      const incoming = overrides.claimsAppend;
      const existingIds = new Set(next.claims.map(c => c.claimId));
      const fresh = incoming.filter(c => !existingIds.has(c.claimId));
      next = { ...next, claims: [...next.claims, ...fresh] };
    }

    if (overrides.cwbLocationsAppend?.length) {
      const rows = overrides.cwbLocationsAppend;
      import('../services/mock-cwb.service').then(m =>
        this.injector.get(m.MockCwbService).appendLocations(rows)
      );
    }

    if (overrides.notesAppend) {
      const { claimId, notes } = overrides.notesAppend;
      import('../services/mock-notes.service').then(m =>
        this.injector.get(m.MockNotesService).appendNotes(claimId, notes)
      );
    }

    for (const fp of [overrides.financialPatch ?? []].flat()) {
      next = { ...next, financialOverviews: applyFinancialPatch(next.financialOverviews, fp) };
    }
    if (overrides.ggDowntime) next = { ...next, ggDowntime: overrides.ggDowntime };
    next = { ...next, tasks: appendTasks(next.tasks, overrides.tasksAppend) };

    if (overrides.lossInformationPatch) {
      const { claimId, patch } = overrides.lossInformationPatch;
      next = {
        ...next,
        lossInformation: next.lossInformation.map(li =>
          li.claimId === claimId ? { ...li, ...patch } : li
        )
      };
    }

    if (overrides.paymentStatuses) {
      const statuses = overrides.paymentStatuses;
      import('../services/mock-payments.service').then(m =>
        this.injector.get(m.MockPaymentsService).patchStatus(statuses)
      );
    }

    this._state.set(next);
    this.persist();
  }

  private hydrateState(): MockState {
    try {
      const version = sessionStorage.getItem(STORAGE_VERSION_KEY);
      if (version !== STATE_VERSION) {
        sessionStorage.removeItem(STORAGE_KEY);
        sessionStorage.removeItem(STORAGE_SCENARIO_KEY);
        sessionStorage.setItem(STORAGE_VERSION_KEY, STATE_VERSION);
        return defaultState();
      }
      const raw = sessionStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw) as MockState;
    } catch {
      // corrupt storage — fall through to default
    }
    return defaultState();
  }

  private hydrateScenario(): MockScenario {
    try {
      const name = sessionStorage.getItem(STORAGE_SCENARIO_KEY);
      if (name && MOCK_SCENARIOS[name]) return MOCK_SCENARIOS[name];
    } catch {
      // fall through
    }
    return MOCK_SCENARIOS['default'];
  }

  private persist(): void {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(this._state()));
    } catch {
      // sessionStorage unavailable (SSR / private browsing quota)
    }
  }
}
