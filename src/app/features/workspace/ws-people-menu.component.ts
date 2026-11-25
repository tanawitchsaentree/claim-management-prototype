import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { toSignal } from '@angular/core/rxjs-interop';
import { NxInputModule } from '@allianz/ng-aquila/input';
import { WorkspacePiService } from './workspace-pi.service';
import { personName } from './ws-text';

/**
 * Person filter: who to show work for. People are listed under their team
 * (the picked team first), never mixed in one long list; a search narrows it.
 */
@Component({
  selector: 'app-ws-people-menu',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [ReactiveFormsModule, NxInputModule],
  templateUrl: './ws-people-menu.component.html',
  styleUrl: './ws-people-menu.component.scss'
})
export class WsPeopleMenuComponent {
  readonly pi = input.required<string>();
  readonly team = input<string | null>(null);
  readonly who = input<string | null>(null);
  readonly picked = output<string | null>();

  private readonly piSvc = inject(WorkspacePiService);
  readonly open = signal(false);
  readonly search = new FormControl('', { nonNullable: true });
  private readonly q = toSignal(this.search.valueChanges, { initialValue: '' });
  readonly personName = personName;

  readonly groups = computed(() => {
    const q = this.q().trim().toLowerCase();
    const team = this.team();
    return this.piSvc
      .peopleOf(this.pi())
      .map(g => ({ ...g, people: g.people.filter(p => !q || personName(p.name).toLowerCase().includes(q)) }))
      .filter(g => g.people.length)
      .sort((a, b) => (a.team === team ? -1 : b.team === team ? 1 : 0));
  });

  pick(name: string | null): void {
    this.open.set(false);
    this.search.setValue('');
    this.picked.emit(name);
  }
}
