import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { WsAc } from '../../core/models/workspace.model';
import { ToastService } from '../../shared/components/toast/toast.service';
import { WorkspaceDataService } from './workspace-data.service';
import { WsBadgesComponent } from './ws-badges.component';
import { WsVersionsComponent } from './ws-versions.component';
import { copyText, jiraUrl, versionUrl } from './ws-links';

const AC_LABEL = { done: 'Built', partial: 'Partly built', todo: 'Not built' } as const;

/**
 * Right column for one ticket: what it is (Jira), which prototype link to use
 * (frozen version vs main link), the versions graph, what the repo really has
 * for each AC, sub-tasks and history.
 */
@Component({
  selector: 'app-ws-ticket',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [DatePipe, RouterLink, WsBadgesComponent, WsVersionsComponent],
  templateUrl: './ws-ticket.component.html',
  styleUrl: './ws-ticket.component.scss'
})
export class WsTicketComponent {
  readonly key = input.required<string>();
  readonly selectKey = output<string>();

  readonly ws = inject(WorkspaceDataService);
  private readonly toast = inject(ToastService);

  readonly issue = computed(() => this.ws.issues().get(this.key()) ?? null);
  readonly repo = computed(() => this.ws.data()?.repo[this.key()] ?? null);
  readonly proto = computed(() => this.repo()?.prototype ?? null);
  readonly epic = computed(() => {
    const e = this.issue()?.epic;
    return e ? (this.ws.issues().get(e) ?? { key: e, title: e }) : null;
  });
  readonly parent = computed(() => {
    const p = this.issue()?.parent;
    return p ? (this.ws.issues().get(p) ?? null) : null;
  });
  readonly subtasks = computed(() =>
    [...this.ws.issues().values()].filter(i => i.type === 'Sub-Task' && i.parent === this.key())
  );
  readonly sprint = computed(() => {
    const s = this.issue()?.sprints ?? [];
    return s.length ? s[s.length - 1] : null;
  });
  readonly current = computed(() => this.ws.currentVersion(this.key()));
  readonly title = computed(() => this.issue()?.title ?? this.proto()?.title ?? this.key());

  readonly jiraUrl = jiraUrl;
  readonly versionUrl = versionUrl;

  acLabel(ac: WsAc): string {
    return ac.deviation ? 'Built differently' : AC_LABEL[ac.buildStatus];
  }

  acClass(ac: WsAc): string {
    if (ac.deviation) return 'ws-pill--warn';
    return ac.buildStatus === 'done' ? 'ws-pill--final' : ac.buildStatus === 'partial' ? 'ws-pill--presented' : '';
  }

  async copy(text: string, what: string): Promise<void> {
    const ok = await copyText(text);
    if (ok) this.toast.success(`${what} copied`, 'Paste it into the Jira ticket or the team chat.');
    else this.toast.error('Could not copy', 'Select the text and copy it by hand.');
  }

  requestFreeze(): string {
    return [
      `Please freeze a prototype version for ${this.key()} (${this.title()}).`,
      `Status wanted: Presented / Final (circle one)`,
      `Agreed by (BA): `,
      `What it should show: `
    ].join('\n');
  }
}
