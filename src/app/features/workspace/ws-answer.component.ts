import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ToastService } from '../../shared/components/toast/toast.service';
import { WorkspaceDataService } from './workspace-data.service';
import { copyText, versionUrl } from './ws-links';

/**
 * The answer a BA opens a ticket for (split out of ws-ticket):
 *   design ticket  which saved version dev builds from, or that there is none
 *   build ticket   which agreed design it follows
 * plus the working copy line.
 */
@Component({
  selector: 'app-ws-answer',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [DatePipe, RouterLink],
  templateUrl: './ws-answer.component.html',
  styleUrl: './ws-answer.component.scss'
})
export class WsAnswerComponent {
  readonly key = input.required<string>();
  readonly selectKey = output<string>();
  readonly showVersions = output<void>();

  readonly ws = inject(WorkspaceDataService);
  private readonly toast = inject(ToastService);

  readonly issue = computed(() => this.ws.issues().get(this.key()) ?? null);
  readonly repo = computed(() => this.ws.data()?.repo[this.key()] ?? null);
  readonly proto = computed(() => this.repo()?.prototype ?? null);
  readonly role = computed(() => this.ws.role(this.key()));
  readonly current = computed(() => this.ws.currentVersion(this.key()));
  readonly drift = computed(() => this.ws.driftCount(this.key()));
  readonly follows = computed(() => (this.role() === 'build' ? this.ws.designFor(this.issue()?.epic ?? null) : null));
  private readonly title = computed(() => this.issue()?.title ?? this.proto()?.title ?? this.key());

  readonly waiting = computed(() => (this.proto()?.designNotes ?? []).filter(n => n.kind !== 'added' && n.status === 'waiting').length);

  noteCount(kind: 'assumed' | 'added' | 'open'): number {
    return (this.proto()?.designNotes ?? []).filter(n => n.kind === kind).length;
  }

  readonly versionUrl = versionUrl;

  async copy(text: string, what: string): Promise<void> {
    if (await copyText(text)) this.toast.success(`${what} copied`, 'Paste it into the Jira ticket or the team chat.');
    else this.toast.error('Could not copy', 'Select the text and copy it by hand.');
  }

  requestFreeze(key = this.key(), title = this.title()): string {
    return [
      `Please save a prototype version for ${key} (${title}).`,
      `Status wanted: Presented / Final (circle one)`,
      `Agreed by (BA): `,
      `What it should show: `
    ].join('\n');
  }
}
