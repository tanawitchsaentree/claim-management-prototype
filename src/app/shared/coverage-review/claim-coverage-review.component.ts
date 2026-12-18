import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { catchError, combineLatest, map, of, switchMap } from 'rxjs';
import { MockClaimOverviewService } from '../../core/mock/services/mock-claim-overview.service';
import { MockLossInformationService } from '../../core/mock/services/mock-loss-information.service';
import { MockPolicySearchService } from '../../core/mock/services/mock-policy-search.service';
import { MockStateService } from '../../core/mock/state/mock-state.service';
import { CoverageReviewReasonsComponent } from './coverage-review-reasons.component';
import { assessCoverageReview } from './coverage-review';

/**
 * BMPCC-24751 AC09, AC10 on the Sections page: the same result and reasons for
 * the saved claim, compact. Re-reads when saved loss information changes
 * (Edit claim details), the same reactivity bridge as claim overview.
 */
@Component({
  selector: 'app-claim-coverage-review',
  standalone: true,
  imports: [CoverageReviewReasonsComponent],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `@if (assessment(); as a) {
    <app-coverage-review-reasons [assessment]="a" [compact]="true"></app-coverage-review-reasons>
  }`
})
export class ClaimCoverageReviewComponent {
  private readonly claimId = inject(ActivatedRoute).snapshot.params['id'] as string;
  private readonly overview = inject(MockClaimOverviewService);
  private readonly lossSvc = inject(MockLossInformationService);
  private readonly policies = inject(MockPolicySearchService);
  private readonly state = inject(MockStateService);

  private readonly data = toSignal(
    toObservable(this.state.state).pipe(
      switchMap(() =>
        combineLatest([
          this.lossSvc.getByClaimId(this.claimId).pipe(catchError(() => of(null))),
          this.overview.getOverview(this.claimId).pipe(
            switchMap(c =>
              this.policies
                .getAllPolicies()
                .pipe(map(l => l.find(p => p.policyNumber === c.policyNumber) ?? null))
            ),
            catchError(() => of(null))
          )
        ])
      )
    ),
    { initialValue: null }
  );

  protected readonly assessment = computed(() => {
    const d = this.data();
    if (!d || !d[0]) return null;
    const [li, policy] = d;
    return assessCoverageReview({
      causeOfLoss: li.causeOfLoss,
      typeOfDamage: li.typeOfDamage,
      dateOfOccurrence: li.dateOfLoss?.dateOfOccurrence,
      locations: (li.lossLocation as unknown as { locations?: { source: string }[] })
        ?.locations as never,
      policyEffective: policy?.effectiveDate,
      policyExpiry: policy?.expiryDate
    });
  });
}
