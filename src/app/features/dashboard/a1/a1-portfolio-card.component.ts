import { ChangeDetectionStrategy, Component } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { NxBadgeModule } from '@allianz/ng-aquila/badge';
import { NxCardModule } from '@allianz/ng-aquila/card';
import { NxHeadlineModule } from '@allianz/ng-aquila/headline';
import { NxIndicatorModule } from '@allianz/ng-aquila/indicator';
import { NxLinkModule } from '@allianz/ng-aquila/link';
// Not NxTableModule: it also exports a legacy nx-toggle-button that clashes with
// the A1 toggle-button-group's (NG8023).
import { NxHeaderCellDirective, NxTableCellComponent, NxTableComponent, NxTableRowComponent } from '@allianz/ng-aquila/table';
import { NxTabsModule } from '@allianz/ng-aquila/tabs';
import { NxTextModule } from '@allianz/ng-aquila/text';
import { NxToggleButtonComponent, NxToggleButtonGroupComponent } from '@allianz/ng-aquila/toggle-button';
import { ClaimsPortfolioWidgetComponent } from '../widgets/claims-portfolio-widget/claims-portfolio-widget.component';
import { GgClaimFlagComponent } from '../widgets/gg-claim-flag/gg-claim-flag.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { ClaimNumberPipe } from '../../../shared/pipes/claim-number.pipe';
import { ClaimPreviewDirective } from '../../../shared/directives/claim-preview.directive';

/**
 * A1 dashboard: claims portfolio. Extends the NDBX widget (scope, date range,
 * GG-problem sort, dormant rule are the same code). Scope and date range are
 * A1 toggle-button groups instead of two dropdowns; 8 columns become 5, with
 * client and policy as a second line under the claim number.
 */
@Component({
  selector: 'app-a1-portfolio-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    DecimalPipe,
    RouterLink,
    NxBadgeModule,
    NxCardModule,
    NxHeadlineModule,
    NxIndicatorModule,
    NxLinkModule,
    NxTableComponent,
    NxTableRowComponent,
    NxHeaderCellDirective,
    NxTableCellComponent,
    NxTabsModule,
    NxTextModule,
    NxToggleButtonGroupComponent,
    NxToggleButtonComponent,
    GgClaimFlagComponent,
    EmptyStateComponent,
    ClaimNumberPipe,
    ClaimPreviewDirective
  ],
  templateUrl: './a1-portfolio-card.component.html',
  styleUrl: './a1-cards.scss'
})
export class A1PortfolioCardComponent extends ClaimsPortfolioWidgetComponent {
  readonly scopeLabels = { mine: 'Mine', group: 'My group', all: 'All' } as const;
  readonly rangeLabels = { '30': '30 days', '90': '90 days', all: 'All time' } as const;

  statusType(status: string, failed: boolean): 'positive' | 'info' | 'critical' | '' {
    if (failed) return 'critical';
    // Same mapping as the A1 claim overview header (Closed = positive).
    return status === 'Closed' ? 'positive' : 'info';
  }
}
