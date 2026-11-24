import { ChangeDetectionStrategy, Component, inject, input, output, signal } from '@angular/core';
import { WsGroup, WsNode } from '../../core/models/workspace.model';
import { WorkspaceDataService } from './workspace-data.service';
import { WsBadgesComponent } from './ws-badges.component';

/**
 * Left column: groups (epic or sprint) > tickets > sub-tasks. Each ticket row
 * shows the three things a BA asks first: Jira status, is there a prototype
 * and how far is it, which version is the agreed one.
 */
@Component({
  selector: 'app-ws-tree',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [WsBadgesComponent],
  templateUrl: './ws-tree.component.html',
  styleUrl: './ws-tree.component.scss'
})
export class WsTreeComponent {
  readonly groups = input.required<WsGroup[]>();
  readonly selected = input<string | null>(null);
  readonly selectKey = output<string>();

  readonly ws = inject(WorkspaceDataService);
  readonly collapsed = signal<ReadonlySet<string>>(new Set());
  readonly openTasks = signal<ReadonlySet<string>>(new Set());

  toggle(set: 'collapsed' | 'openTasks', id: string): void {
    const s = new Set(this[set]());
    if (s.has(id)) s.delete(id);
    else s.add(id);
    this[set].set(s);
  }

  showChildren(n: WsNode): boolean {
    return n.children.length > 0 && (this.openTasks().has(n.key) || this.selected() === n.key);
  }
}
