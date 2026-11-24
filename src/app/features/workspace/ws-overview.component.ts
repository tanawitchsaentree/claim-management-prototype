import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { WsGroup, WsNode } from '../../core/models/workspace.model';
import { WorkspaceDataService } from './workspace-data.service';
import { WsBadgesComponent } from './ws-badges.component';

interface Bucket {
  id: string;
  title: string;
  hint: string;
  tone: 'warn' | 'branch' | 'danger' | 'neutral';
  nodes: WsNode[];
}

/**
 * Landing view for a PI: the counts and, more useful, the lists of tickets
 * that need a look. "In progress in Jira with no frozen version" is the
 * 2026-11-24 incident: dev built from a link that kept changing.
 */
@Component({
  selector: 'app-ws-overview',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [WsBadgesComponent],
  templateUrl: './ws-overview.component.html',
  styleUrl: './ws-overview.component.scss'
})
export class WsOverviewComponent {
  readonly pi = input.required<string>();
  readonly groups = input.required<WsGroup[]>();
  readonly selectKey = output<string>();
  private readonly ws = inject(WorkspaceDataService);

  private readonly nodes = computed(() => this.groups().flatMap(g => g.nodes));
  private readonly withProto = computed(() => this.nodes().filter(n => this.ws.data()?.repo[n.key]?.prototype));

  readonly stats = computed(() => [
    { label: 'Tickets', value: this.nodes().length },
    { label: 'With a prototype', value: this.withProto().length },
    { label: 'Agreed version (Presented or Final)', value: this.nodes().filter(n => this.ws.currentVersion(n.key)).length },
    { label: 'Proposals waiting', value: this.nodes().reduce((s, n) => s + this.ws.openProposals(n.key), 0) }
  ]);

  readonly buckets = computed<Bucket[]>(() => {
    // audit-exempt: view definitions (titles and explanations of the check lists), not lookup data.
    const list: Bucket[] = [
      {
        id: 'drift',
        title: 'Changed after the agreed version',
        hint: 'The main link moved on after the version dev builds from. Check the change list before anyone compares.',
        tone: 'warn',
        nodes: this.nodes().filter(n => this.ws.driftCount(n.key) > 0)
      },
      {
        id: 'unfrozen',
        title: 'In progress in Jira, prototype has no frozen version',
        hint: 'Dev may be building from a link that keeps changing. Freeze a version and put its link in the ticket.',
        tone: 'danger',
        nodes: this.withProto().filter(n => n.issue?.statusCategory === 'indeterminate' && !this.ws.currentVersion(n.key))
      },
      {
        id: 'waiting',
        title: 'Proposals waiting for a decision',
        hint: 'Comments and ideas tried on the Ideas link. Take them into a new version, or not.',
        tone: 'branch',
        nodes: this.nodes().filter(n => this.ws.openProposals(n.key) > 0)
      },
      {
        id: 'differ',
        title: 'Prototype built differently from the AC',
        hint: 'Accepted deviations still waiting for product sign-off.',
        tone: 'neutral',
        nodes: this.withProto().filter(n => this.ws.data()!.repo[n.key].prototype!.acs.some(a => a.deviation))
      }
    ];
    return list.filter(b => b.nodes.length);
  });
}
