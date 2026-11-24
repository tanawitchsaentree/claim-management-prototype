import { ChangeDetectionStrategy, Component, inject, input, output, signal } from '@angular/core';
import { WsGroup, WsIssue } from '../../core/models/workspace.model';
import { WorkspaceDataService } from './workspace-data.service';

/**
 * The ticket list: groups (epic or sprint) with aligned columns, so a BA can
 * scan down one column at a time: Ticket | Jira | Prototype | Version.
 * Each column has one meaning and one colour family:
 *   Jira       grey / blue / green dot = to do / in progress / done
 *   Prototype  progress bar of ACs built
 *   Version    the agreed version (solid green = Final, blue = Presented),
 *              red "Not agreed" when a prototype exists but nothing is agreed
 * Flags under the title: changed after agreed (amber), waiting (purple),
 * differs from AC (grey).
 */
@Component({
  selector: 'app-ws-list',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './ws-list.component.html',
  styleUrl: './ws-list.component.scss'
})
export class WsListComponent {
  readonly groups = input.required<WsGroup[]>();
  readonly selected = input<string | null>(null);
  readonly selectKey = output<string>();

  readonly ws = inject(WorkspaceDataService);
  readonly collapsed = signal<ReadonlySet<string>>(new Set());
  readonly openSubs = signal<ReadonlySet<string>>(new Set());

  toggle(which: 'collapsed' | 'openSubs', id: string): void {
    const s = new Set(this[which]());
    if (s.has(id)) s.delete(id);
    else s.add(id);
    this[which].set(s);
  }

  jiraTone(i: WsIssue | null): string {
    const c = i?.statusCategory;
    return c === 'done' ? 'done' : c === 'indeterminate' ? 'doing' : 'todo';
  }
}
