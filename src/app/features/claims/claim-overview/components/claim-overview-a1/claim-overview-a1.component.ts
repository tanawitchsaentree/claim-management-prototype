import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { NxBadgeModule } from '@allianz/ng-aquila/badge';
import { NxButtonModule } from '@allianz/ng-aquila/button';
import { NxCardModule } from '@allianz/ng-aquila/card';
import { NxDataDisplayModule } from '@allianz/ng-aquila/data-display';
import { NxEyebrowModule } from '@allianz/ng-aquila/eyebrow';
import { NxHeadlineModule } from '@allianz/ng-aquila/headline';
import { NxIconModule } from '@allianz/ng-aquila/icon';
import { NxLinkModule } from '@allianz/ng-aquila/link';
import { NxMessageModule } from '@allianz/ng-aquila/message';
import { NxSpinnerModule } from '@allianz/ng-aquila/spinner';
import { NxTooltipModule } from '@allianz/ng-aquila/tooltip';
import { AppDatePipe } from '../../../../../shared/pipes/app-date.pipe';
import { CircumstanceLabelPipe } from '../../../../../shared/pipes/circumstance-label.pipe';
import { ClaimNumberPipe } from '../../../../../shared/pipes/claim-number.pipe';
import { BlockerReturnBannerComponent } from '../../../../../shared/components/blocker-return-banner/blocker-return-banner.component';
import { GgRegistrationBannerComponent } from '../../../../../shared/components/gg-registration-banner/gg-registration-banner.component';
import { GgSectionBookingBannerComponent } from '../../../../../shared/components/gg-section-booking-banner/gg-section-booking-banner.component';
import { FnolAcknowledgementPanelComponent } from '../../../../../shared/components/fnol-acknowledgement-panel/fnol-acknowledgement-panel.component';
import { ClaimAssignmentActionsComponent } from '../../../../../shared/components/reassign-claim-modal/claim-assignment-actions.component';
import { HeadsUpCardComponent } from '../heads-up-card/heads-up-card.component';
import { TradeSanctionsCardComponent } from '../trade-sanctions-card/trade-sanctions-card.component';
import { RecoveryPotentialCardComponent } from '../recovery-potential-card/recovery-potential-card.component';
import { FileRestrictionCardComponent } from '../file-restriction-card/file-restriction-card.component';
import { MassEventCardComponent } from '../mass-event-card/mass-event-card.component';
import { RiskScoreFieldComponent } from '../risk-score-field/risk-score-field.component';
import { PendingTasksWidgetComponent } from '../pending-tasks-widget/pending-tasks-widget.component';
import { RecentActivitiesCardComponent } from '../recent-activities-card/recent-activities-card.component';
import type { ClaimOverviewComponent, OverviewVM } from '../../claim-overview.component';

type BadgeType = 'info' | 'positive' | 'warning' | 'critical';

/**
 * Claim overview, A1 layout (2026-11-24). Shown instead of the NDBX layout
 * when the theme is 'A1 compact (CHAMP target)'; every other theme keeps the
 * old page. No Figma exists for this screen, so the layout is a design call
 * (user: "ใช้ sense designer จัดการเอง"), built only from A1 library pieces.
 * Pieces come from /mock/a1-native (features/mock/a1-native): nxEyebrow +
 * nxHeadline page title, nx-badge status, nx-data-display fields, nx-link,
 * nx-card on nxSurface="emphasis".
 *
 * ASSUMPTION [A1-OV-1]: the handler's first questions are "what state is it
 * in, what can I do", so status, risk and the claim actions move from the
 * 3rd field row and the card's bottom edge into the page header.
 * ASSUMPTION [A1-OV-2]: fields are grouped by what they answer (Loss,
 * People, References) instead of one 14-cell grid.
 * ASSUMPTION [A1-OV-3]: Heads-Up, FNOL letter, trade sanctions, recovery and
 * file restriction are short checks, so they sit in a right rail; tasks and
 * activities are tables and keep the full width below.
 * ASSUMPTION [A1-OV-4]: the child cards (rail, tasks, activities, mass
 * event, risk score, take claim) are reused as they are, so behaviour and
 * tour ids stay identical. They are not A1-native inside yet.
 *
 * All behaviour stays in ClaimOverviewComponent; this template calls it
 * through [host] so modals, stage hooks and mock-state writes are shared.
 */
@Component({
  selector: 'app-claim-overview-a1',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    RouterLink,
    NxBadgeModule,
    NxButtonModule,
    NxCardModule,
    NxDataDisplayModule,
    NxEyebrowModule,
    NxHeadlineModule,
    NxIconModule,
    NxLinkModule,
    NxMessageModule,
    NxSpinnerModule,
    NxTooltipModule,
    AppDatePipe,
    CircumstanceLabelPipe,
    ClaimNumberPipe,
    BlockerReturnBannerComponent,
    GgRegistrationBannerComponent,
    GgSectionBookingBannerComponent,
    FnolAcknowledgementPanelComponent,
    ClaimAssignmentActionsComponent,
    HeadsUpCardComponent,
    TradeSanctionsCardComponent,
    RecoveryPotentialCardComponent,
    FileRestrictionCardComponent,
    MassEventCardComponent,
    RiskScoreFieldComponent,
    PendingTasksWidgetComponent,
    RecentActivitiesCardComponent
  ],
  templateUrl: './claim-overview-a1.component.html',
  styleUrl: './claim-overview-a1.component.scss'
})
export class ClaimOverviewA1Component {
  readonly host = input.required<ClaimOverviewComponent>();
  readonly vm = input.required<OverviewVM>();

  readonly claim = computed(() => this.vm().claim!);

  /** Same conditions as the NDBX template's card actions. */
  readonly canCloseOrReject = computed(() => {
    const c = this.claim();
    return (
      c.status !== 'Closed' &&
      !c.rejectionRequestedAt &&
      c.skeletonState !== 'awaiting-policy' &&
      c.skeletonState !== 'matched' &&
      c.skeletonState !== 'abandoned'
    );
  });

  readonly canEdit = computed(() => {
    const c = this.claim();
    return (
      c.skeletonState !== 'awaiting-policy' &&
      c.status !== 'Closed' &&
      !c.rejectionRequestedAt &&
      c.skeletonState !== 'matched' &&
      c.skeletonState !== 'abandoned'
    );
  });

  readonly showClosure = computed(() => {
    const c = this.claim();
    return c.status === 'Closed' || !!c.reopenedDate;
  });

  /** A1 badge signal type, same mapping as /mock/a1-native. */
  badgeType(status: string): BadgeType {
    const s = status.toLowerCase();
    if (s.includes('high') || s.includes('reject')) return 'critical';
    if (s.includes('medium') || s.includes('pending')) return 'warning';
    if (s.includes('low') || s.includes('closed')) return 'positive';
    return 'info';
  }
}
