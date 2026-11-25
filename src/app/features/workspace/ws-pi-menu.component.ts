import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { WorkspacePiService } from './workspace-pi.service';

/**
 * One PI button instead of 15 equal chips: shows the PI and the sprint
 * running in it; the menu groups PIs as Running now / Planned / Finished /
 * Other so the current one is obvious.
 */
@Component({
  selector: 'app-ws-pi-menu',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [DatePipe],
  template: `
    <button type="button" class="pm-btn" (click)="open.set(!open())" [attr.aria-expanded]="open()" aria-haspopup="listbox">
      <span class="pm-label">Program increment</span>
      <span class="pm-value">{{ current() }} <span class="pm-caret" aria-hidden="true">▾</span></span>
      @if (!team()) {
        <span class="pm-sprint">{{ teamCount() }} teams · pick one below</span>
      } @else if (sprint(); as s) {
        <span class="pm-sprint">
          @if (s.active) {
            <span class="pm-live" aria-hidden="true"></span>
          }
          {{ s.end ? (s.active ? 'ends ' : 'ended ') + (s.end | date: 'dd-MM') + ' · ' : '' }}{{ s.name }}
        </span>
      }
    </button>
    @if (open()) {
      <button type="button" class="pm-backdrop" aria-label="Close" (click)="open.set(false)"></button>
      <div class="pm-panel" role="listbox" [attr.aria-label]="'Program increments'" (keydown.escape)="open.set(false)">
        @for (sec of ws.piSections(); track sec.title) {
          <p class="pm-sec">{{ sec.title }}</p>
          @for (p of sec.items; track p.name) {
            <button type="button" role="option" class="pm-item" [class.is-on]="p.name === current()" [attr.aria-selected]="p.name === current()" (click)="pick(p.name)">
              <span>{{ p.name }}</span>
              <span class="pm-count">{{ p.count }} ticket{{ p.count === 1 ? '' : 's' }}</span>
            </button>
          }
        }
      </div>
    }
  `,
  styleUrl: './ws-pi-menu.component.scss'
})
export class WsPiMenuComponent {
  readonly current = input.required<string>();
  readonly team = input<string | null>(null);
  readonly picked = output<string>();
  readonly ws = inject(WorkspacePiService);
  readonly open = signal(false);
  readonly sprint = computed(() => this.ws.sprintOf(this.current(), this.team()));
  readonly teamCount = computed(() => this.ws.teamsOf(this.current()).length);

  pick(name: string): void {
    this.open.set(false);
    this.picked.emit(name);
  }
}
