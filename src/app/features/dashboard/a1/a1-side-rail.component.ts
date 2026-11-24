import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { NxActionModule } from '@allianz/ng-aquila/action';
import { NxBadgeModule } from '@allianz/ng-aquila/badge';
import { NxCardModule } from '@allianz/ng-aquila/card';
import { NxDataDisplayModule } from '@allianz/ng-aquila/data-display';
import { NxHeadlineModule } from '@allianz/ng-aquila/headline';
import { NxIconModule } from '@allianz/ng-aquila/icon';
import { NxLinkModule } from '@allianz/ng-aquila/link';
import { NxListModule } from '@allianz/ng-aquila/list';
import { NxProgressbarModule } from '@allianz/ng-aquila/progressbar';
import { NxTextModule } from '@allianz/ng-aquila/text';
import {
  CalendarEvent,
  ClaimStats,
  HeadsUpItem,
  ProviderExpense,
  QuickLink
} from '../../../core/models';
import { RecoveryAttentionItem } from '../../../core/models/recovery-potential.model';
import { ClaimNumberPipe } from '../../../shared/pipes/claim-number.pipe';

const EVENT_ICON: Record<CalendarEvent['type'], string> = {
  deadline: 'clock-o',
  meeting: 'calendar',
  review: 'file-text'
};

/**
 * A1 dashboard right rail: claim counts, upcoming, KCM Heads-Up, recovery
 * questions, expense by provider, quick links. Bars are nx-progressbar (was
 * hand-drawn divs), lists are nx-list, quick links are nxAction rows.
 */
@Component({
  selector: 'app-a1-side-rail',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    DatePipe,
    DecimalPipe,
    RouterLink,
    NxActionModule,
    NxBadgeModule,
    NxCardModule,
    NxDataDisplayModule,
    NxHeadlineModule,
    NxIconModule,
    NxLinkModule,
    NxListModule,
    NxProgressbarModule,
    NxTextModule,
    ClaimNumberPipe
  ],
  templateUrl: './a1-side-rail.component.html',
  styleUrl: './a1-side-rail.component.scss'
})
export class A1SideRailComponent {
  readonly stats = input.required<ClaimStats>();
  readonly rangeLabel = input.required<string>();
  readonly events = input.required<CalendarEvent[]>();
  readonly expenses = input.required<ProviderExpense[]>();
  readonly quickLinks = input.required<QuickLink[]>();
  readonly headsUp = input.required<HeadsUpItem[]>();
  readonly recovery = input.required<RecoveryAttentionItem[]>();

  readonly year = new Date().getFullYear();
  /** Same window as the NDBX calendar widget: today to today + 14 days. */
  readonly upcoming = computed(() => {
    const today = new Date(new Date().toDateString());
    const cutoff = new Date(today);
    cutoff.setDate(cutoff.getDate() + 14);
    return this.events()
      .filter(e => {
        const d = new Date(e.date + 'T00:00:00');
        return d >= today && d <= cutoff;
      })
      .sort((a, b) => a.date.localeCompare(b.date));
  });
  readonly expenseMax = computed(() => Math.max(1, ...this.expenses().map(e => e.amount)));
  readonly expenseTotal = computed(() => this.expenses().reduce((s, e) => s + e.amount, 0));
  readonly expenseCurrency = computed(() => this.expenses()[0]?.currency ?? 'EUR');

  eventIcon(ev: CalendarEvent): string {
    return EVENT_ICON[ev.type] ?? 'calendar';
  }

  severityType(item: HeadsUpItem): 'critical' | 'warning' | 'info' {
    return item.severity;
  }
}
