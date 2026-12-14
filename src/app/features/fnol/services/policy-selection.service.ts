import { Injectable, inject } from '@angular/core';
import { catchError, firstValueFrom, map, of } from 'rxjs';
import { FnolStateService } from '../../../core/services/fnol-state.service';
import { MockImpactedPoliciesService } from '../../../core/mock/services/mock-impacted-policies.service';
import { MockEntitiesDamagesService } from '../../../core/mock/services/mock-entities-damages.service';
import { EntitiesDamagesData, Policy } from '../../../core/models';
import rawPolicies from '../../../core/mock/data/policies.json';

/**
 * BMPCC-22665: the policy choice on Entities & Damages, around the existing impacted-policies
 * suggestion (MockImpactedPoliciesService, the same data the Entities &
 * Damages banner reads).
 *
 * DESIGN DECISION IMP-1 (where it sits, changed 2026-12-14 on the designer's call):
 * at the top of Entities & Damages, as Jira says, not as its own step. The coverage check matches on the cause of loss and
 * damage type, so it can only run once those are entered, and the policies
 * chosen here decide whose entities Entities & Damages lists. The step only
 * exists when there is a suggestion (or the check failed and the handler must
 * be told); otherwise the flow is exactly as before. The handler can go back
 * to it from any later step until Submit and change the selection.
 */
@Injectable({ providedIn: 'root' })
export class PolicySelectionService {
  private readonly fnolState = inject(FnolStateService);
  private readonly impactedSvc = inject(MockImpactedPoliciesService);
  private readonly entitiesSvc = inject(MockEntitiesDamagesService);
  private readonly policies = rawPolicies as unknown as Policy[];

  /** Where Next on Loss information goes. Sets up or removes the Policies step. */
  async routeAfterLossInformation(): Promise<string> {
    const searched = this.fnolState.policyStep?.searched ?? this.fnolState.selectedPolicy;
    if (!searched) return '/fnol/entities-damages';
    const hasStep = await firstValueFrom(
      this.impactedSvc.getSuggestions(searched.policyNumber).pipe(
        map(list => list.length > 0),
        // A failed check is shown on the step (error state), not swallowed.
        catchError(() => of(true))
      )
    );
    if (!hasStep) {
      this.fnolState.policyStep = null;
      return '/fnol/entities-damages';
    }
    this.fnolState.policyStep ??= { searched, selection: null, added: [] };
    // BMPCC-22665 AC04: Cause of Loss, Damage Type, Date of Loss or Location
    // changed since the handler chose, so the choice no longer holds. The list
    // is read again on the step and nothing is chosen.
    const step = this.fnolState.policyStep;
    const lossKey = this.lossKey();
    if (step.selection && step.lossKey !== lossKey) {
      await this.clearSelection();
    }
    step.lossKey = lossKey;
    return '/fnol/entities-damages';
  }

  /** Cause of Loss, Damage Type, Date of Loss and Location as one comparable key. */
  private lossKey(): string {
    const loss = this.fnolState.fnolForm.get('lossInformation');
    return JSON.stringify([
      loss?.get('causeOfLoss')?.value,
      loss?.get('typeOfDamage')?.value,
      this.fnolState.getDateOfLossGroup().getRawValue(),
      this.fnolState.getLossLocationControl().value
    ]);
  }

  /**
   * Takes the chosen policy back out: the FNOL goes back to the searched
   * policy, the entities pulled in from another policy are removed, and
   * nothing is chosen.
   */
  async clearSelection(): Promise<void> {
    const step = this.fnolState.policyStep;
    if (!step) return;
    const lead = this.fnolState.selectedPolicy?.policyNumber;
    if (lead) {
      for (const p of this.impactedSvc.addedFor(lead)) {
        await firstValueFrom(this.entitiesSvc.removeEntitiesFromPolicy(lead, p));
        this.impactedSvc.unmarkAdded(lead, [p]);
      }
    }
    if (lead !== step.searched.policyNumber) {
      this.fnolState.setLeadPolicy(step.searched, this.policy(step.searched.policyNumber));
    }
    step.selection = null;
  }

  policy(policyNumber: string): Policy | null {
    return this.policies.find(p => p.policyNumber === policyNumber) ?? null;
  }

  /**
   * Confirmed selection (one policy since the Jira rewrite of 2026-12; the
   * list form is kept because Summary and Reserves read it). The first policy
   * carries the FNOL (Entities & Damages, Parties, Reserves are captured on
   * it). Any extra entries would be merged into its tree with the banner's
   * merge; a policy that is no longer chosen is taken out again.
   */
  async applySelection(selection: string[]): Promise<void> {
    const step = this.fnolState.policyStep;
    if (!step || !selection.length) return;
    step.selection = [...selection];
    const lead = selection[0];
    if (this.fnolState.selectedPolicy?.policyNumber !== lead) {
      this.fnolState.setLeadPolicy({ policyId: lead, policyNumber: lead }, this.policy(lead));
    }
    const wanted = selection.slice(1);
    const merged = this.impactedSvc.addedFor(lead);
    for (const p of merged.filter(m => !wanted.includes(m))) {
      await firstValueFrom(this.entitiesSvc.removeEntitiesFromPolicy(lead, p));
      this.impactedSvc.unmarkAdded(lead, [p]);
    }
    for (const p of wanted.filter(w => !merged.includes(w))) {
      await firstValueFrom(this.entitiesSvc.addEntitiesFromPolicy(lead, p));
      this.impactedSvc.markAdded(lead, [p]);
    }
  }

  /**
   * BMPCC-22665 AC-02: the entities already ticked on Entities & Damages that
   * applySelection(selection) would throw away, grouped by the policy they
   * belong to. A policy that is unticked loses its entities; if the first
   * selected policy changes, the whole tree is rebuilt on the new one, so
   * every chosen entity goes. Empty before the step was ever confirmed.
   */
  async entitiesLostBy(selection: string[]): Promise<{ policyNumber: string; names: string[] }[]> {
    const lead = this.fnolState.selectedPolicy?.policyNumber;
    if (!this.fnolState.policyStep?.selection || !lead || !selection.length) return [];
    const data = await firstValueFrom(this.entitiesSvc.getByPolicyId(lead));
    const merged = this.impactedSvc.addedFor(lead);
    const leadChanges = selection[0] !== lead;
    const lost = new Map<string, string[]>();
    for (const e of data.sections.flatMap(s => s.damageGroups).flatMap(g => g.entities)) {
      const names = [
        ...(e.selected ? [e.name] : []),
        ...(e.subItems ?? []).filter(si => si.selected).map(si => si.name)
      ];
      if (!names.length) continue;
      const owner = merged.find(m => e.coveredBy?.endsWith(` · ${m}`)) ?? lead;
      if (!leadChanges && selection.includes(owner)) continue;
      lost.set(owner, [...(lost.get(owner) ?? []), ...names]);
    }
    return [...lost].map(([policyNumber, names]) => ({ policyNumber, names }));
  }

  /** The part of the lead policy's tree that belongs to one selected policy. */
  entitiesFor(data: EntitiesDamagesData, policyNumber: string, lead: string, others: string[]) {
    const ownedBy = (coveredBy: string | undefined): string => {
      const hit = others.find(o => coveredBy?.endsWith(` · ${o}`));
      return hit ?? lead;
    };
    return {
      ...data,
      sections: data.sections.map(s => ({
        ...s,
        damageGroups: s.damageGroups.map(g => ({
          ...g,
          entities: g.entities.filter(e => ownedBy(e.coveredBy) === policyNumber)
        }))
      }))
    } as EntitiesDamagesData;
  }
}
