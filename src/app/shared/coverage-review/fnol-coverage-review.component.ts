import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormGroup } from '@angular/forms';
import { merge, of, startWith, map, switchMap } from 'rxjs';
import { FnolStateService } from '../../core/services/fnol-state.service';
import { MockPolicySearchService } from '../../core/mock/services/mock-policy-search.service';
import { CoverageReviewReasonsComponent } from './coverage-review-reasons.component';
import { assessCoverageReview } from './coverage-review';

/**
 * BMPCC-24751 AC01 to AC08, AC10 on Entities & Damages: reads the live FNOL
 * form, so a change to cause, damage type, date or location refreshes the
 * reasons at once. Policy period comes from the policy the claim runs on.
 */
@Component({
  selector: 'app-fnol-coverage-review',
  standalone: true,
  imports: [CoverageReviewReasonsComponent],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `@if (assessment(); as a) {
    <app-coverage-review-reasons [assessment]="a"></app-coverage-review-reasons>
  }`
})
export class FnolCoverageReviewComponent {
  private readonly fnolState = inject(FnolStateService);
  private readonly policies = inject(MockPolicySearchService);

  private readonly period = toSignal(
    this.policies.getAllPolicies().pipe(
      map(list => {
        const n = this.fnolState.selectedPolicy?.policyNumber;
        const p = list.find(x => x.policyNumber === n);
        return p ? { from: p.effectiveDate, to: p.expiryDate } : null;
      })
    ),
    { initialValue: null }
  );

  private readonly facts = toSignal(
    of(this.fnolState.fnolForm.get('lossInformation') as FormGroup).pipe(
      switchMap(g =>
        merge(g.valueChanges, of(null)).pipe(
          startWith(null),
          map(() => g.getRawValue())
        )
      )
    ),
    { initialValue: null }
  );

  protected readonly assessment = computed(() => {
    const v = this.facts();
    if (!v) return null;
    const p = this.period();
    return assessCoverageReview({
      causeOfLoss: v.causeOfLoss,
      typeOfDamage: v.typeOfDamage,
      dateOfOccurrence: v.dateOfLoss?.dateOfOccurrence,
      locations: v.lossLocation?.locations,
      policyEffective: p?.from,
      policyExpiry: p?.to
    });
  });
}
