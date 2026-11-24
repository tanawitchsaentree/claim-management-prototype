import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import { AsyncPipe, DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { NxBadgeModule } from '@allianz/ng-aquila/badge';
import { NxButtonModule } from '@allianz/ng-aquila/button';
import { NxCardModule } from '@allianz/ng-aquila/card';
import { NxDataDisplayModule } from '@allianz/ng-aquila/data-display';
import { NxEyebrowModule } from '@allianz/ng-aquila/eyebrow';
import { NxHeadlineModule } from '@allianz/ng-aquila/headline';
import { NxIconModule } from '@allianz/ng-aquila/icon';
import { NxIndicatorModule } from '@allianz/ng-aquila/indicator';
import { NxInfoIconModule } from '@allianz/ng-aquila/info-icon';
import { NxNotificationPanelModule } from '@allianz/ng-aquila/notification-panel';
import { NxSignalButtonModule } from '@allianz/ng-aquila/signal-button';
import { NxSpinnerModule } from '@allianz/ng-aquila/spinner';
import { NxSurface } from '@allianz/ng-aquila/surface';
import { NxTextModule } from '@allianz/ng-aquila/text';
import { Navbar } from '../../layout/navbar/navbar';
import { Dashboard } from '../dashboard';
import { FinancialClosureBannerComponent } from '../widgets/financial-closure-banner';
import { GgDowntimeBannerComponent } from '../widgets/gg-downtime-banner';
import { A1TasksCardComponent } from './a1-tasks-card.component';
import { A1ApprovalsCardComponent } from './a1-approvals-card.component';
import { A1PortfolioCardComponent } from './a1-portfolio-card.component';
import { A1SideRailComponent } from './a1-side-rail.component';
import { NewsItem } from '../../../core/models';

/** One card of the "Waiting for you" strip. */
export interface A1FocusItem {
  key: string;
  label: string;
  value: number;
  hint: string;
  link: string;
  queryParams?: Record<string, string>;
  /** Set when the number needs action; drives the A1 signal button. */
  signal?: 'error' | 'warning';
}

/**
 * Handler dashboard, A1 layout (2026-11-24). Shown instead of app-dashboard
 * when the theme is 'A1 compact (CHAMP target)' (dashboard-home.ts). No
 * Figma; the user asked for a designer's call that uses A1 fully, not the old
 * cards in a new order. It extends Dashboard, so every number, filter and
 * sort is the same code as the NDBX page; only the template is new.
 *
 * ASSUMPTION [A1-DB-1]: the handler's first question is "what is waiting for
 * me", so the page opens with a strip of 4 counts (overdue tasks, approvals,
 * open claims, recovery questions), each a whole-card link (nxCardMainLink)
 * to the list behind it, with an A1 signal button when it needs action.
 * ASSUMPTION [A1-DB-2]: New claim and Search are page actions, so they move
 * into the page header; the two single-button cards are gone.
 * ASSUMPTION [A1-DB-3]: news is notification content, so it moves into an A1
 * notification panel behind an Updates button with an indicator count, in the
 * page header (the CHAMP shell's bell belongs to another team). All items
 * count as unread: the mock has no read state.
 * ASSUMPTION [A1-DB-4]: work comes before overview: Tasks, then Approvals,
 * then Claims portfolio. Filters are A1 toggle-button groups (one click, all
 * options visible) instead of dropdowns; tab counts are A1 indicators.
 */
@Component({
  selector: 'app-dashboard-a1',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    AsyncPipe,
    DatePipe,
    RouterLink,
    NxBadgeModule,
    NxButtonModule,
    NxCardModule,
    NxDataDisplayModule,
    NxEyebrowModule,
    NxHeadlineModule,
    NxIconModule,
    NxIndicatorModule,
    NxInfoIconModule,
    NxNotificationPanelModule,
    NxSignalButtonModule,
    NxSpinnerModule,
    NxSurface,
    NxTextModule,
    Navbar,
    FinancialClosureBannerComponent,
    GgDowntimeBannerComponent,
    A1TasksCardComponent,
    A1ApprovalsCardComponent,
    A1PortfolioCardComponent,
    A1SideRailComponent
  ],
  templateUrl: './dashboard-a1.component.html',
  styleUrl: './dashboard-a1.component.scss'
})
export class DashboardA1Component extends Dashboard {
  readonly today = new Date();
  private readonly me = computed(() => this.auth.user()?.name ?? '');

  readonly firstName = computed(() => this.me().split(' ')[0] ?? '');

  readonly allTasks = computed(() => this.vm().tasks);

  readonly focusItems = computed<A1FocusItem[]>(() => {
    const vm = this.vm();
    const me = this.me();
    const overdue = vm.tasks.filter(
      t => t.assignee === me && t.status !== 'done' && t.status !== 'cancelled' && this.isOverdue(t.dueDate)
    ).length;
    const approvals = vm.urgentApprovals.length + this.paymentApprovals().length;
    const openMine = vm.recentClaims.filter(
      c => c.assignee === me && c.status === 'Open' && c.skeletonState !== 'matched' && c.skeletonState !== 'abandoned'
    ).length;
    const recovery = this.recoveryAttention().length;
    // audit-exempt: dashboard tiles (labels, links, explanations) built from live counts, not lookup data.
    const items: A1FocusItem[] = [
      {
        key: 'overdue',
        label: 'My overdue tasks',
        value: overdue,
        hint: 'Tasks assigned to you, not done, with a due date before today.',
        link: '/tasks',
        signal: overdue > 0 ? 'error' : undefined
      },
      {
        key: 'approvals',
        label: 'Approvals waiting',
        value: approvals,
        hint: 'Reserve and payment approval requests that are not decided yet.',
        link: '/approvals',
        signal: approvals > 0 ? 'warning' : undefined
      },
      {
        key: 'open',
        label: 'My open claims',
        value: openMine,
        hint: 'Open claims where you are the assigned claim handler.',
        link: '/claims',
        queryParams: { assignee: 'me' }
      },
      {
        key: 'recovery',
        label: 'Recovery questions',
        value: recovery,
        hint: 'Claims where recovery potential is not answered yet, or a recovery case is still to be set up.',
        link: recovery > 0 ? `/claims/${this.recoveryAttention()[0].claimId}/overview` : '/claims',
        signal: recovery > 0 ? 'warning' : undefined
      }
    ];
    if (this.auth.isKcm()) {
      items.push({
        key: 'reserves',
        label: 'Big reserve moves (7 days)',
        value: this.kpiData().bigReserveMovements,
        hint: 'Reserve increases of 50,000 or more in the last 7 days.',
        link: '/claims'
      });
    }
    return items;
  });

  /** Same severity the NDBX news panel shows as a coloured edge. */
  newsBadge(item: NewsItem): { type: 'critical' | 'warning'; label: string } | null {
    if (item.type === 'urgent') return { type: 'critical', label: 'Urgent' };
    if (item.type === 'warning') return { type: 'warning', label: 'Important' };
    return null;
  }

  greeting(): string {
    const h = new Date().getHours();
    return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
  }
}
