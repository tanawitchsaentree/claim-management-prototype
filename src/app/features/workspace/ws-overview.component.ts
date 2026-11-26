import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { DatePipe } from '@angular/common';
import { WsGroup } from '../../core/models/workspace.model';
import { WS_FILTERS, WorkspaceDataService, WsFilter } from './workspace-data.service';
import { WorkspacePiService } from './workspace-pi.service';
import { WsPlanComponent } from './ws-plan.component';

/**
 * Right pane when no ticket is picked: the PI at a glance. The four tiles are
 * the same BA filters as the toolbar (click = filter the list); "Start here"
 * lists the riskiest case first: in progress in Jira, prototype exists, no
 * agreed version (the 2026-11-24 incident).
 */
@Component({
  selector: 'app-ws-overview',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [DatePipe, WsPlanComponent],
  templateUrl: './ws-overview.component.html',
  styleUrl: './ws-overview.component.scss'
})
export class WsOverviewComponent {
  readonly pi = input.required<string>();
  readonly team = input<string | null>(null);
  readonly groups = input.required<WsGroup[]>();
  readonly counts = input.required<Record<WsFilter, number>>();
  readonly selectKey = output<string>();
  readonly pickFilter = output<WsFilter>();
  private readonly ws = inject(WorkspaceDataService);
  private readonly piSvc = inject(WorkspacePiService);

  readonly tiles = WS_FILTERS.filter(f => f.id !== 'all');
  readonly sprint = computed(() => this.piSvc.sprintOf(this.pi(), this.team()));
  readonly teamCount = computed(() => this.piSvc.teamsOf(this.pi()).length);
  private readonly nodes = computed(() => this.groups().flatMap(g => g.nodes));

  readonly totals = computed(() => {
    const n = this.nodes();
    return {
      tickets: n.length,
      proto: n.filter(x => this.ws.flags(x.key).proto).length,
      agreed: n.filter(x => this.ws.currentVersion(x.key)).length
    };
  });

  readonly published = computed(() => (this.ws.data()?.versions ?? []).filter(v => v.published).length);

  readonly startHere = computed(() =>
    this.nodes()
      .filter(n => n.issue?.statusCategory === 'indeterminate' && this.ws.flags(n.key).unagreed)
      .slice(0, 8)
  );
}
