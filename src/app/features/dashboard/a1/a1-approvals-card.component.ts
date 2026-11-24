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
import { RecentApprovalsWidgetComponent } from '../widgets/recent-approvals-widget/recent-approvals-widget.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { ClaimNumberPipe } from '../../../shared/pipes/claim-number.pipe';
import { RequesterNamePipe } from '../../../shared/pipes/requester-name.pipe';

/**
 * A1 dashboard: approval requests. Extends the NDBX widget, so the inputs and
 * "submitted by me" filter are the same code; the template uses nx-tab-group
 * with an A1 indicator count on each tab and a two-line claim cell.
 */
@Component({
  selector: 'app-a1-approvals-card',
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
    EmptyStateComponent,
    ClaimNumberPipe,
    RequesterNamePipe
  ],
  templateUrl: './a1-approvals-card.component.html',
  styleUrl: './a1-cards.scss'
})
export class A1ApprovalsCardComponent extends RecentApprovalsWidgetComponent {}
