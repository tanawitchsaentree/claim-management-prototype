import { Component, ChangeDetectionStrategy, computed, inject, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NxButtonModule } from '@allianz/ng-aquila/button';
import { NxIconModule } from '@allianz/ng-aquila/icon';
import { NxSpinnerModule } from '@allianz/ng-aquila/spinner';
import { NxContextMenuModule } from '@allianz/ng-aquila/context-menu';
import { ClaimOverview } from '../../../../../core/models/claim-overview.model';
import { OverviewConceptService } from '../../overview-concept.service';

// The General Information card's actions, in two places (place): the title row (Edit loss information, or the
// one menu of concept 2) and the footer (Close / Reject / Reopen buttons, concept 1 only). Pulled out of
// claim-overview.component.html, which was over its size limit; the conditions are copied unchanged.
@Component({
  selector: 'app-claim-actions',
  standalone: true,
  imports: [RouterLink, NxButtonModule, NxIconModule, NxSpinnerModule, NxContextMenuModule],
  templateUrl: './claim-actions.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './claim-actions.component.scss'
})
export class ClaimActionsComponent {
  readonly claim = input.required<ClaimOverview>();
  readonly place = input.required<'title' | 'footer'>();
  /** False while the closure check is still running. */
  private readonly concept = inject(OverviewConceptService);
  readonly closureReady = input(true);
  readonly canCreateHeadsUp = input(false);
  readonly linkPolicy = output<void>();
  readonly closeClaim = output<void>();
  readonly rejectClaim = output<void>();
  readonly reopenClaim = output<void>();
  readonly createHeadsUp = output<void>();


  readonly awaitingPolicy = computed(() => this.claim().skeletonState === 'awaiting-policy');
  readonly canEdit = computed(() => {
    const c = this.claim();
    return c.status !== 'Closed' && !c.rejectionRequestedAt && c.skeletonState !== 'matched' && c.skeletonState !== 'abandoned';
  });
  readonly canClose = computed(() => this.canEdit() && !this.awaitingPolicy());
  readonly canReopen = computed(() => this.claim().status === 'Closed' && this.claim().skeletonState !== 'abandoned');
  readonly menuItems = computed(() => !this.awaitingPolicy() && (this.canEdit() || this.canReopen() || this.canCreateHeadsUp()));
  readonly menu = computed(() => this.concept.variant() === 'b');
}
