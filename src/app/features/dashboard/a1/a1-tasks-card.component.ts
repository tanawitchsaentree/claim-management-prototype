import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { NxBadgeModule } from '@allianz/ng-aquila/badge';
import { NxCardModule } from '@allianz/ng-aquila/card';
import { NxHeadlineModule } from '@allianz/ng-aquila/headline';
import { NxLinkModule } from '@allianz/ng-aquila/link';
import { NxSignalButtonModule } from '@allianz/ng-aquila/signal-button';
// Not NxTableModule: it also exports a legacy nx-toggle-button that clashes with
// the A1 toggle-button-group's (NG8023).
import { NxHeaderCellDirective, NxTableCellComponent, NxTableComponent, NxTableRowComponent } from '@allianz/ng-aquila/table';
import { NxTextModule } from '@allianz/ng-aquila/text';
import { NxToggleButtonComponent, NxToggleButtonGroupComponent } from '@allianz/ng-aquila/toggle-button';
import { AuthService } from '../../../core/services/auth';
import { Task } from '../../../core/models';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { ClaimNumberPipe } from '../../../shared/pipes/claim-number.pipe';

type TaskScope = 'mine' | 'all';
type BadgeType = 'info' | 'positive' | 'warning' | 'critical' | 'active' | '';

const STATUS_LABEL: Record<string, string> = {
  open: 'Open',
  'in-progress': 'In progress',
  done: 'Done',
  cancelled: 'Cancelled',
  deferred: 'Deferred'
};

/**
 * A1 dashboard: task list. Same sort as Dashboard.displayedTasks (open before
 * done, soonest due first, top 7); the scope is an A1 toggle-button group and
 * lateness is an A1 badge instead of a red date + triangle.
 */
@Component({
  selector: 'app-a1-tasks-card',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    DatePipe,
    ReactiveFormsModule,
    RouterLink,
    NxBadgeModule,
    NxCardModule,
    NxHeadlineModule,
    NxLinkModule,
    NxSignalButtonModule,
    NxTableComponent,
    NxTableRowComponent,
    NxHeaderCellDirective,
    NxTableCellComponent,
    NxTextModule,
    NxToggleButtonGroupComponent,
    NxToggleButtonComponent,
    EmptyStateComponent,
    ClaimNumberPipe
  ],
  templateUrl: './a1-tasks-card.component.html',
  styleUrl: './a1-cards.scss'
})
export class A1TasksCardComponent {
  readonly tasks = input.required<Task[]>();
  private readonly auth = inject(AuthService);

  // 'all' first, same default as the NDBX list (showMyTasksOnly = false).
  readonly scope = new FormControl<TaskScope>('all', { nonNullable: true });
  private readonly scopeValue = toSignal(this.scope.valueChanges, { initialValue: this.scope.value });

  private readonly open = computed(() =>
    this.tasks().filter(t => t.status !== 'done' && t.status !== 'cancelled')
  );

  readonly overdueCount = computed(
    () => this.open().filter(t => t.assignee === this.auth.user()?.name && this.daysLate(t.dueDate) > 0).length
  );

  readonly shown = computed<Task[]>(() => {
    const me = this.auth.user()?.name ?? '';
    const list = this.scopeValue() === 'mine' ? this.tasks().filter(t => t.assignee === me) : this.tasks();
    return [...list]
      .sort((a, b) => {
        const ad = a.status === 'done' ? 1 : 0;
        const bd = b.status === 'done' ? 1 : 0;
        return ad - bd || a.dueDate.localeCompare(b.dueDate);
      })
      .slice(0, 7);
  });

  readonly showAssignee = computed(() => this.scopeValue() === 'all');

  statusLabel(t: Task): string {
    return STATUS_LABEL[t.status] ?? t.status;
  }

  statusType(t: Task): BadgeType {
    if (t.status === 'done') return 'positive';
    if (t.status === 'in-progress') return 'active';
    if (t.status === 'cancelled' || t.status === 'deferred') return '';
    return 'info';
  }

  /** Whole days past the due date; 0 when not late or done. */
  daysLate(dueDate: string, status?: string): number {
    if (!dueDate || status === 'done' || status === 'cancelled') return 0;
    const due = new Date(dueDate);
    const today = new Date(new Date().toDateString());
    return due < today ? Math.floor((today.getTime() - due.getTime()) / 86400000) : 0;
  }
}
