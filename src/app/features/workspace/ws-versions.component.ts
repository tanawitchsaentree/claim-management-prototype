import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { WsProposal } from '../../core/models/workspace.model';
import { ToastService } from '../../shared/components/toast/toast.service';
import { WorkspaceDataService } from './workspace-data.service';
import { copyText, versionUrl } from './ws-links';

/**
 * The versions of one ticket, drawn like git: frozen versions are tags on the
 * main line (newest on top), proposals are branches waiting to merge. A BA
 * cannot change the registry here (scripts/proto-version.mjs is the only
 * writer); every action copies a ready request to paste into Jira or chat,
 * so the decision is written down where the team already works.
 */
@Component({
  selector: 'app-ws-versions',
  standalone: true,
  imports: [DatePipe],
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './ws-versions.component.html',
  styleUrl: './ws-versions.component.scss'
})
export class WsVersionsComponent {
  readonly key = input.required<string>();
  private readonly ws = inject(WorkspaceDataService);
  private readonly toast = inject(ToastService);

  readonly openDrift = signal<number | null>(null);
  readonly showRejected = signal(false);

  readonly versions = computed(() => this.ws.versionsFor(this.key()));
  readonly proposals = computed(() => this.ws.proposalsFor(this.key()));
  readonly open = computed(() => this.proposals().filter(p => p.status === 'open'));
  readonly rejected = computed(() => this.proposals().filter(p => p.status === 'rejected'));
  readonly merged = computed(() => this.proposals().filter(p => p.status === 'merged'));
  readonly pending = computed(() => this.merged().filter(p => p.mergedInto === null));
  readonly current = computed(() => this.ws.currentVersion(this.key()));

  readonly versionUrl = versionUrl;

  proposalTitle(id: string): string {
    return this.proposals().find(p => p.id === id)?.title ?? id;
  }

  toggleDrift(v: number): void {
    this.openDrift.set(this.openDrift() === v ? null : v);
  }

  async copy(text: string): Promise<void> {
    if (await copyText(text)) this.toast.success('Request copied', 'Paste it into the Jira ticket or the team chat.');
    else this.toast.error('Could not copy', 'Select the text and copy it by hand.');
  }

  proposeText(): string {
    return [`Proposal for ${this.key()}:`, `What should change: `, `Why / from which comment: `, `Not decided yet. Please try it on the Ideas link only.`].join('\n');
  }

  decideText(p: WsProposal, decision: 'take' | 'not take'): string {
    return [
      `Decision on ${p.id} (${this.key()}): ${decision} it.`,
      `Proposal: ${p.title}`,
      decision === 'take' ? `Goes into the next version of ${this.key()}.` : `Reason: `,
      `Decided by: `
    ].join('\n');
  }

  finalText(n: number): string {
    return [`Please mark ${this.key()} v${n} as Final.`, `Agreed by (BA): `, `Dev builds from: v${n}`].join('\n');
  }
}
