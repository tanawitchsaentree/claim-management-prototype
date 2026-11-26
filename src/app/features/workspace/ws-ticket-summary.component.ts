import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { WorkspaceDataService } from './workspace-data.service';
import { versionUrl } from './ws-links';

export type WsTicketTab = 'versions' | 'notes' | 'options' | 'compare' | 'acs' | 'subs' | 'history';
/** AC filter of the ACs tab, picked from a row of "Is it right?". */
export type WsAcFilter = 'done' | 'differ' | 'partial' | 'todo' | null;

// audit-exempt: row labels of the "Is it right?" block (view definitions), not lookup data.
const AC_ROWS = [
  { id: 'done', label: 'built as written' },
  { id: 'differ', label: 'built differently, needs sign-off' },
  { id: 'partial', label: 'partly built' },
  { id: 'todo', label: 'not built yet' }
] as const;

/**
 * Top of a design ticket with a prototype (2026-11-26 redesign, the designer
 * "could not read" the old stack). Three blocks in the order a BA works:
 *   Try it          one primary button: the agreed version, else the latest design
 *   Is it right?    one set of AC numbers (as written / differently / partly / not built)
 *   What changed    saved versions and the change log, each opening its tab
 * "Save a version" is the designer's job, so it lives in the Versions tab.
 */
@Component({
  selector: 'app-ws-ticket-summary',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [DatePipe, RouterLink],
  templateUrl: './ws-ticket-summary.component.html',
  styleUrl: './ws-ticket-summary.component.scss'
})
export class WsTicketSummaryComponent {
  readonly key = input.required<string>();
  readonly openTab = output<{ tab: WsTicketTab; filter?: WsAcFilter }>();
  readonly ws = inject(WorkspaceDataService);

  readonly repo = computed(() => this.ws.data()?.repo[this.key()] ?? null);
  readonly proto = computed(() => this.repo()?.prototype ?? null);
  readonly current = computed(() => this.ws.currentVersion(this.key()));
  readonly drift = computed(() => this.ws.driftCount(this.key()));
  readonly versions = computed(() => this.ws.versionsFor(this.key()).length);
  readonly ideas = computed(() => this.ws.proposalsFor(this.key()).filter(p => p.status === 'open').length);
  readonly waiting = computed(
    () => (this.proto()?.designNotes ?? []).filter(n => n.kind !== 'added' && n.status === 'waiting').length
  );

  readonly acRows = computed(() => {
    const acs = this.proto()?.acs ?? [];
    const count = (id: Exclude<WsAcFilter, null>) =>
      acs.filter(a => (id === 'differ' ? a.deviation : !a.deviation && a.buildStatus === id)).length;
    return AC_ROWS.map(r => ({ ...r, n: count(r.id) })).filter(r => r.n);
  });
  readonly acTotal = computed(() => this.proto()?.acs.length ?? 0);

  readonly versionUrl = versionUrl;
}
