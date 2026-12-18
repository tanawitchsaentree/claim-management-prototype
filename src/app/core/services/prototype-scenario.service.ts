import { Injectable, Injector, inject, signal } from '@angular/core';
import { MockImpactedPoliciesService } from '../mock/services/mock-impacted-policies.service';
import { MockEntitiesDamagesService } from '../mock/services/mock-entities-damages.service';
import { MockReservesService } from '../mock/services/mock-reserves.service';
import { MockPartiesService } from '../mock/services/mock-parties.service';
import { HttpClient } from '@angular/common/http';
import { catchError, firstValueFrom, of } from 'rxjs';
import { MockStateService, ScenarioOverrides } from '../mock/state/mock-state.service';
import { FnolStateService } from './fnol-state.service';
import { ScenarioStageService } from '../scenario/scenario-stage.service';
import { DevTicket, TicketAC, TicketIndex } from '../models/dev-ticket.model';
import { resolveTourSteps } from './arrival-context.builder';
import { AuthService } from './auth';
import { MockTeamService } from '../mock/services/mock-team.service';

// Tracker rows carry hand-typed routes copied straight out of app.routes.ts,
// param name and all — "/claims/:id/sections". Navigating to that literally
// MATCHES the route with the id ":id", so the page renders against a claim that
// does not exist: verified live, /claims/:id/loss-information/edit shows the
// "Edit claim details" page with ":id" printed where the claim number goes and
// every field reading "Not provided". It looks like data loss and it is not.
// 17 of the 30 clickable tracker rows were doing this.
//
// One substitution point, used by every caller, so the app and
// scripts/gen-tracker-md.mjs (which has done this for its links all along)
// can't drift apart on what a tracker route resolves to.
export const DEMO_CLAIM_ID = 'CLM-2024-001';

export function substituteClaimId(route: string, claimId: string): string {
  return route.replace(/\/:id(?=\/|$)/g, `/${claimId}`);
}

// Single mechanism for applying a ticket's ScenarioOverrides — extracted
// from ClaimDevHelperService (2026-08-20) so the tracker's "Open in
// prototype" bridge and the dev banner call the exact same code path,
// per the "do not build a parallel mechanism" instruction. Lives in
// core/services/ (not features/claims/) specifically so features/tracker
// can inject it without violating the tracker isolation rule (tracker must
// not import from features/claims/fnol/sections — this file can, since
// it's core, and ClaimDevHelperService now delegates to it instead of
// duplicating the logic).
@Injectable({ providedIn: 'root' })
export class PrototypeScenarioService {
  private readonly stateSvc = inject(MockStateService);
  private readonly fnolStateSvc = inject(FnolStateService);
  private readonly stageSvc = inject(ScenarioStageService);
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly teamSvc = inject(MockTeamService);
  private readonly injector = inject(Injector);

  // Ticket-JSON registry (public/tickets/*.json) — same data
  // ClaimDevHelperService.loadTickets() loads, moved here so the tracker
  // bridge can look tickets up without importing a features/claims file.
  private readonly _tickets = signal<DevTicket[]>([]);
  readonly tickets = this._tickets.asReadonly();

  async loadTickets(): Promise<void> {
    if (this._tickets().length > 0) return;
    const base = document.baseURI;
    const bust = `?t=${Date.now()}`;
    const index = await firstValueFrom(
      this.http
        .get<TicketIndex>(`${base}tickets/index.json${bust}`)
        .pipe(catchError(() => of(null)))
    );
    if (!index) return;

    const loaded = await Promise.all(
      index.tickets.map(entry =>
        firstValueFrom(
          this.http
            .get<DevTicket>(`${base}tickets/${entry.file}${bust}`)
            .pipe(catchError(() => of(null)))
        )
      )
    );
    this._tickets.set(loaded.filter((t): t is DevTicket => t !== null));
  }

  getTicketById(id: string): DevTicket | null {
    return this._tickets().find(t => t.ticketId === id) ?? null;
  }

  // ticket_state.prototype_ticket_id has never had any UI to set it — a tracker ticket's link
  // to its prototype ticket file had to be typed in by hand (a free-text prototype_route field,
  // with no linked state/tour) even though `DevTicket.ticketId` already uses the exact same
  // "BMPCC-NNNN" format as the tracker's own jira_key. Auto-match by that format instead:
  // the explicit DB value always wins if someone did set it, otherwise infer the link from a
  // same-key ticket file. Shared by the tracker table and the detail panel so both agree on
  // what "linked" means.
  resolveTicketId(jiraKey: string, manualTicketId: string | null): string | null {
    if (manualTicketId) return manualTicketId;
    return this.getTicketById(jiraKey) ? jiraKey : null;
  }

  // Pure lookup, no side effects — for display/gating. applyTicket() does the side-effecting
  // version of this same "first done AC's route" lookup when the route is actually opened.
  // Always returns a navigable route: AC routes in public/tickets/*.json are concrete already
  // (checked — 0 of them carry a param), the tracker's hand-typed ones get :id substituted for
  // the linked ticket's own targetClaim, or the demo claim when no ticket file is linked.
  resolveRoute(
    jiraKey: string,
    manualTicketId: string | null,
    manualRoute: string | null
  ): string | null {
    const ticketId = this.resolveTicketId(jiraKey, manualTicketId);
    const ticket = ticketId ? this.getTicketById(ticketId) : null;
    const ac = ticket?.acceptanceCriteria.find(a => a.buildStatus === 'done');
    if (ac) return ac.howToTest.route;
    if (!manualRoute) return null;
    return substituteClaimId(manualRoute, ticket?.targetClaim ?? DEMO_CLAIM_ID);
  }

  // Absolute URL for opening a scenario in a NEW TAB. `pt` and `tk` are the entry
  // contract PrototypeEntryService reads back on boot over there: sessionStorage
  // is not shared with a new tab, so the state applied in THIS tab cannot travel
  // — the new tab has to rebuild the scenario, and its own orientation, from the
  // URL itself. `tk` is set even when there's no ticket file to apply, because
  // the Jira key alone is enough for the arrival panel to fetch the row and say
  // what the reviewer is looking at. Side effect worth having: the link is now
  // shareable, paste it anywhere and it opens with the scenario applied.
  // Relative to document.baseURI so it works under the gh-pages base href as
  // well as on localhost.
  buildPrototypeUrl(route: string, ticketId: string | null, jiraKey?: string | null): string {
    const url = new URL(route.replace(/^\//, ''), document.baseURI);
    if (ticketId) url.searchParams.set('pt', ticketId);
    if (jiraKey) url.searchParams.set('tk', jiraKey);
    return url.toString();
  }

  // Mirrors runPostLandForTicket()'s own precedence: the first 'done' AC's
  // declared postLand (if any) always wins over the ticket-level tour — a
  // tour bolted onto an already-auto-opened modal would fight it for screen
  // space (see claim-dev-helper.service.ts's tourHooksFor comment). Without
  // this check the tracker's "has tour" badge would promise a tour that
  // clicking through never actually shows.
  hasTour(id: string): boolean {
    const ticket = this.getTicketById(id);
    if (!ticket || !resolveTourSteps(ticket).length) return false;
    const ac = ticket.acceptanceCriteria.find(a => a.buildStatus === 'done');
    return !ac?.setup.postLand?.length;
  }

  // The tracker links to a whole prototype ticket, not one specific AC —
  // the first 'done' AC is the deterministic stand-in for "the reviewable
  // scenario this ticket represents". Returns null (triggering the plain-
  // navigation fallback in the caller) when there's no linked ticket or no
  // done AC to apply.
  // `acId` (from the `?ac=` link param) picks one specific AC instead, so a
  // link or the review-shots script can open any scenario, not only the first.
  async applyTicket(ticketId: string, acId?: string | null): Promise<string | null> {
    const ticket = this.getTicketById(ticketId);
    const ac = this.pickAc(ticket, acId);
    if (!ticket || !ac) return null;
    await this.applyOverrides(ac.setup.stateOverrides);
    return ac.howToTest.route;
  }

  // The apply→navigate→postLand chain used to live here as openRoute(), navigating
  // the tracker's own tab. It's gone: launching in a new tab means the sequence has
  // to run in the tab that RECEIVES the link, so PrototypeEntryService owns it now
  // (applyFromUrl before the router, runEntryTour after the access gate) and calls
  // applyTicket() + runPostLandForTicket() here for the two halves it needs.
  async runPostLandForTicket(ticketId: string, claimId?: string, acId?: string | null): Promise<void> {
    const ticket = this.getTicketById(ticketId);
    const ac = this.pickAc(ticket, acId);
    if (!ticket || !ac) return;
    const declaredHooks = ac.setup.postLand ?? [];
    const tourSteps = resolveTourSteps(ticket);
    const hooks =
      declaredHooks.length > 0
        ? declaredHooks
        : tourSteps.length > 0
          ? [{ kind: 'tour.start' as const, steps: tourSteps }]
          : [];
    await this.stageSvc.run(hooks, claimId);
  }

  /** The AC named by `acId`, else the first 'done' AC (the ticket's stand-in scenario). */
  pickAc(ticket: DevTicket | null, acId?: string | null): TicketAC | undefined {
    if (!ticket) return undefined;
    if (acId) return ticket.acceptanceCriteria.find(a => a.id === acId);
    return ticket.acceptanceCriteria.find(a => a.buildStatus === 'done');
  }

  async applyOverrides(overrides: ScenarioOverrides): Promise<void> {
    await this.stateSvc.resetAsync();
    this.stateSvc.loadStatePreset(overrides);
    // v2.4: always reset the simulated states, so one AC's "error" never
    // leaks into the next.
    this.teamSvc.setSimulation(overrides.simulate);
    if (overrides.activePersona) this.auth.setActivePersona(overrides.activePersona);
    await this.applyFnolStateOverride(overrides);
    // Let the reset/preset signal writes flush before anything reads state.
    await new Promise(resolve => setTimeout(resolve, 0));
  }

  private async applyFnolStateOverride(overrides: ScenarioOverrides): Promise<void> {
    const seed = overrides.fnolStateOverride;
    if (!seed) return;
    this.fnolStateSvc.reset();
    if (seed.selectedClient) this.fnolStateSvc.setSelectedClient(seed.selectedClient);
    if (seed.selectedPolicy) this.fnolStateSvc.setSelectedPolicy(seed.selectedPolicy);
    if (seed.path !== undefined) this.fnolStateSvc.path = seed.path;
    await this.applyPolicyStepOverride(seed);
    this.applyLossInfoSeed(seed.lossInfo);
    // v2.10: Summary opens on its result, the way browser Back after Submit shows it (StepSummary ngOnInit).
    if (seed.submittedClaims?.length) this.fnolStateSvc.submission = { claimIds: [...seed.submittedClaims], policyResults: [] };
    // FNOL-RESERVES-MULTI: every scenario starts with no reserves; reservesStep
    // ticks the entities, adds parties and can enter a first reserve.
    this.injector.get(MockReservesService).resetState();
    this.injector.get(MockPartiesService).resetPolicyParties();
    if (seed.reservesStep) {
      const m = await import('../../features/fnol/services/reserve-claims.service');
      await this.injector.get(m.ReserveClaimsService).applyScenario(seed.reservesStep);
    }
  }

  // BMPCC-24751: fill the FNOL loss information the Coverage Review reads.
  private applyLossInfoSeed(
    li: NonNullable<ScenarioOverrides['fnolStateOverride']>['lossInfo']
  ): void {
    if (!li) return;
    const f = this.fnolStateSvc.fnolForm;
    f.get('lossInformation.causeOfLoss')?.setValue(li.causeOfLoss ?? []);
    f.get('lossInformation.typeOfDamage')?.setValue(li.typeOfDamage ?? []);
    f.get('lossInformation.dateOfLoss.dateOfOccurrence')?.setValue(li.dateOfOccurrence ?? null);
    f.get('lossInformation.lossLocation')?.setValue({
      locations: (li.locationSources ?? []).map((source, i) => ({
        id: `seed-loc-${i}`,
        source,
        displayName: source === 'policy' ? 'Policy location' : 'Added location',
        addressLine1: 'Hauptstrasse 12',
        postalCode: '80331',
        city: 'Munich',
        country: 'Germany'
      }))
    });
  }

  // BMPCC-22665: FNOL Policies step scenarios. Also clears entity merges left
  // by an earlier scenario, so re-applying never duplicates pulled-in entities.
  private async applyPolicyStepOverride(
    seed: NonNullable<ScenarioOverrides['fnolStateOverride']>
  ): Promise<void> {
    const impacted = this.injector.get(MockImpactedPoliciesService);
    impacted.resetState();
    this.injector.get(MockEntitiesDamagesService).resetState();
    impacted.simulateSuggestionError = !!seed.impactedPoliciesError;
    impacted.simulateAddFailure = !!seed.impactedAddFails;
    impacted.setCreationFailures(seed.policyCreationFailFor ?? []);
    const searched = this.fnolStateSvc.selectedPolicy;
    if (!searched || !(seed.policiesStep || seed.policySelection?.length)) return;
    this.fnolStateSvc.policyStep = {
      searched,
      selection: null,
      added: [],
      flow: seed.policiesStepClient ? 'client' : 'policy'
    };
    if (seed.policySelection?.length) {
      // Lazy, like MockStateService's own cross-service resets: core does not load features eagerly.
      const m = await import('../../features/fnol/services/policy-selection.service');
      await this.injector.get(m.PolicySelectionService).applySelection(seed.policySelection);
    }
  }
}
