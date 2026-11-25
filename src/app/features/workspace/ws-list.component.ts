import { ChangeDetectionStrategy, Component, inject, input, output, signal } from '@angular/core';
import { WsGroup, WsIssue, WsNode } from '../../core/models/workspace.model';
import { OTHER_WORK, WorkspaceDataService } from './workspace-data.service';

/**
 * The ticket list, built on what each thing means:
 *   Epic      = one feature. Its header answers: is the design agreed, how
 *               far is the build (done / all build tickets).
 *   Design    = ticket with a prototype (or a Figma/UX ticket). Shows how
 *               many ACs the prototype has and its own agreed version.
 *   Build     = FE / BE / TECH / test tickets. They have no prototype of
 *               their own; they show which agreed design they follow, and
 *               warn (amber) when dev is moving while the design is not agreed.
 * Epics with no prototype at all sit in one closed group at the bottom.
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
  /** Show the team on build rows (off when the list is already one team). */
  readonly showTeam = input(true);
  readonly selectKey = output<string>();

  readonly ws = inject(WorkspaceDataService);
  readonly collapsed = signal<ReadonlySet<string>>(new Set([OTHER_WORK]));
  readonly openSubs = signal<ReadonlySet<string>>(new Set());
  readonly otherWork = OTHER_WORK;

  toggle(which: 'collapsed' | 'openSubs', id: string): void {
    const s = new Set(this[which]());
    if (s.has(id)) s.delete(id);
    else s.add(id);
    this[which].set(s);
  }

  /** "Saentree, Tanawitch (Allianz ...)" -> "Tanawitch Saentree". */
  person(name: string): string {
    const [last, first] = name.replace(/\s*\(.*$/, '').split(',').map(x => x.trim());
    return first ? `${first} ${last}` : last;
  }

  jiraTone(i: WsIssue | null): string {
    const c = i?.statusCategory;
    return c === 'done' ? 'done' : c === 'indeterminate' ? 'doing' : 'todo';
  }

  designs(g: WsGroup): WsNode[] {
    return g.nodes.filter(n => this.ws.role(n.key) === 'design');
  }

  builds(g: WsGroup): WsNode[] {
    return g.nodes.filter(n => this.ws.role(n.key) === 'build');
  }

  /** The epic title the rows can drop from their own titles. */
  epicTitle(g: WsGroup): string | null {
    return g.epic?.title ?? null;
  }

  /** A closed group opens by itself when the selected ticket is inside it. */
  hasSelected(g: WsGroup): boolean {
    const k = this.selected();
    return !!k && g.nodes.some(n => n.key === k || n.children.some(c => c.key === k));
  }

  /** Build progress of an epic group: done / all build tickets in it. */
  build(g: WsGroup): { done: number; total: number } {
    const b = g.nodes.filter(n => this.ws.role(n.key) === 'build');
    return { done: b.filter(n => n.issue?.statusCategory === 'done').length, total: b.length };
  }
}
