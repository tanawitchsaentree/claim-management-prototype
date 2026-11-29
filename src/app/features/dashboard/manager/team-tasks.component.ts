import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { NxIconModule } from '@allianz/ng-aquila/icon';
import { NxSwitcherModule } from '@allianz/ng-aquila/switcher';
import { NxTableModule } from '@allianz/ng-aquila/table';
import { StatusChipComponent } from '../../../shared/components/status-chip/status-chip.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { MockStateService } from '../../../core/mock/state/mock-state.service';
import { Task } from '../../../core/models';

const SHOWN = 7;

/**
 * Team task requests (BMPCC-22395 AC-16, from dev stories BMPCC-23537 / 23538,
 * added to the epic 2026-11-23). A copy of the handler dashboard's Task list
 * (dashboard.html, "Task list" card: same table, columns, overdue cell, footer
 * link), scoped to the manager's direct team.
 *
 * ASSUMPTION [CM-TASK-1]: "task requests of my team" = the open and
 * in-progress tasks assigned to the manager's direct team members. Done tasks
 * stay out. Recorded as design note AN-7 for the BA.
 * ASSUMPTION [CM-TASK-2]: the widget follows the member picked in Team
 * workload, so drilling into Lena shows Lena's claims and Lena's tasks.
 */
@Component({
  selector: 'app-team-tasks',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [DatePipe, RouterLink, NxIconModule, NxSwitcherModule, NxTableModule, StatusChipComponent, EmptyStateComponent],
  templateUrl: './team-tasks.component.html',
  styleUrls: ['../dashboard.scss', './team-tasks.component.scss']
})
export class TeamTasksComponent {
  /** Direct team members (team.memberNames). */
  readonly members = input.required<string[]>();
  /** Member picked in Team workload, or null for the whole team. */
  readonly member = input<string | null>(null);

  private readonly state = inject(MockStateService);
  readonly overdueOnly = signal(false);

  // Compare yyyy-mm-dd strings, the same way manager-cases.builder.ts marks a
  // claim Overdue, so the card and the claim flags always agree. (Parsing the
  // date as a local Date put a 1-day-late task at "0d overdue" east of UTC.)
  private readonly today = new Date().toISOString().split('T')[0];
  isOverdue(t: Task): boolean {
    return !!t.dueDate && t.dueDate < this.today;
  }
  daysOverdue(t: Task): number {
    return Math.round((Date.parse(this.today) - Date.parse(t.dueDate)) / 86400000);
  }

  /** Open team tasks for the current scope (whole team or one member). */
  private readonly scoped = computed(() => {
    const m = this.member();
    const names = new Set(m && m !== 'Team queue' ? [m] : this.members());
    return this.state.state().tasks.filter(t => t.status !== 'done' && names.has(t.assignee));
  });
  readonly openCount = computed(() => this.scoped().length);
  readonly overdueCount = computed(() => this.scoped().filter(t => this.isOverdue(t)).length);

  /** Same order as the handler Task list: what needs attention first (overdue, then soonest due). */
  private readonly ordered = computed(() =>
    this.scoped()
      .filter(t => !this.overdueOnly() || this.isOverdue(t))
      .sort((a, b) => Number(this.isOverdue(b)) - Number(this.isOverdue(a)) || a.dueDate.localeCompare(b.dueDate))
  );
  readonly shown = computed(() => this.ordered().slice(0, SHOWN));
  readonly total = computed(() => this.ordered().length);

  readonly heading = computed(() => {
    const m = this.member();
    return m && m !== 'Team queue' ? `${m}'s open tasks` : 'Open team tasks';
  });
  readonly emptyMessage = computed(() => {
    if (!this.members().length) return 'No one reports to you yet.';
    const m = this.member();
    if (this.overdueOnly()) return m ? `${m} has no overdue tasks.` : 'No overdue tasks in your team.';
    return m ? `${m} has no open tasks.` : 'Your team has no open tasks.';
  });
}
