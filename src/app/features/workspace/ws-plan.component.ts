import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { DatePipe } from '@angular/common';
import { WorkspaceDataService } from './workspace-data.service';
import { groupByPriority, planFor, priorityClass, priorityLabel } from './ws-plan';
import { jiraUrl } from './ws-links';

/**
 * PI plan (2026-11-26): the PI's "UI/UX Alignment Open Points" Confluence
 * table, grouped by priority so the team sees what comes first. Confluence
 * stays the one place to change priority or sprint (everyone already edits
 * it, and company data must not leave Allianz): the block says which page
 * version it shows, who edited it last, and links straight to the page.
 * Data: scripts/workspace-open-points.mjs, via jira.json (internal link only).
 */
@Component({
  selector: 'app-ws-plan',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [DatePipe],
  templateUrl: './ws-plan.component.html',
  styleUrl: './ws-plan.component.scss'
})
export class WsPlanComponent {
  readonly pi = input.required<string>();
  readonly selectKey = output<string>();
  readonly ws = inject(WorkspaceDataService);

  readonly page = computed(() => planFor(this.ws.jira(), this.pi()));
  readonly groups = computed(() => {
    const p = this.page();
    return p ? groupByPriority(p) : [];
  });
  readonly unset = computed(() => this.page()?.rows.filter(r => !r.priority).length ?? 0);

  readonly label = priorityLabel;
  readonly pillClass = priorityClass;
  readonly jiraUrl = jiraUrl;

  known(key: string): boolean {
    return this.ws.issues().has(key);
  }

  title(key: string): string {
    const i = this.ws.issues().get(key);
    return i ? this.ws.cleanTitle(i.title, null).text : '';
  }
}
