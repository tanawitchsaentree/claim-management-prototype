import { ChangeDetectionStrategy, Component, booleanAttribute, computed, inject, input } from '@angular/core';
import { WsIssue } from '../../core/models/workspace.model';
import { WorkspaceDataService } from './workspace-data.service';

/**
 * The status line of a ticket, same everywhere in the workspace: Jira
 * status, prototype progress, agreed version, changes after it, proposals
 * waiting. Colours: green = agreed/done, blue = presented/in progress,
 * amber = needs a look, purple = waiting to merge.
 */
@Component({
  selector: 'app-ws-badges',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    @if (issue(); as i) {
      <span class="ws-pill" [class]="'ws-pill ' + jiraClass()" [title]="'Jira: ' + i.status">{{ i.status }}</span>
    }
    @if (proto(); as p) {
      <span class="ws-pill ws-pill--accent" [title]="p.done + ' of ' + p.total + ' acceptance criteria built in the prototype'">
        Prototype {{ p.done }}/{{ p.total }}
      </span>
      @if (p.differ) {
        <span class="ws-pill ws-pill--warn" [title]="p.differ + ' built differently from the AC, waiting for sign-off'">{{ p.differ }} differ</span>
      }
    }
    @if (current(); as v) {
      <span class="ws-pill" [class]="'ws-pill ws-pill--' + v.status.toLowerCase()">v{{ v.version }} {{ v.status }}</span>
      @if (drift()) {
        <span class="ws-pill ws-pill--warn" [title]="drift() + ' changes on the main link after v' + v.version">changed after v{{ v.version }}</span>
      }
    } @else if (!compact() && proto()) {
      <span class="ws-pill">No frozen version</span>
    }
    @if (open()) {
      <span class="ws-pill ws-pill--branch" [title]="open() + ' proposals waiting for a decision'">{{ open() }} waiting</span>
    }
  `,
  styleUrl: './ws-badges.component.scss'
})
export class WsBadgesComponent {
  readonly key = input.required<string>();
  readonly issue = input<WsIssue | null>(null);
  readonly compact = input(false, { transform: booleanAttribute });

  private readonly ws = inject(WorkspaceDataService);

  readonly jiraClass = computed(() => {
    const c = this.issue()?.statusCategory;
    return c === 'done' ? 'ws-pill--final' : c === 'indeterminate' ? 'ws-pill--presented' : '';
  });

  readonly proto = computed(() => {
    const acs = this.ws.data()?.repo[this.key()]?.prototype?.acs;
    if (!acs?.length) return null;
    return {
      total: acs.length,
      done: acs.filter(a => a.buildStatus === 'done').length,
      differ: acs.filter(a => a.deviation).length
    };
  });

  readonly current = computed(() => (this.ws.data() ? this.ws.currentVersion(this.key()) : null));
  readonly drift = computed(() => (this.ws.data() ? this.ws.driftCount(this.key()) : 0));
  readonly open = computed(() => (this.ws.data() ? this.ws.openProposals(this.key()) : 0));
}
