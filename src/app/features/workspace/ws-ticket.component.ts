import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { WsAc } from '../../core/models/workspace.model';
import { WorkspaceDataService } from './workspace-data.service';
import { WsVersionsComponent } from './ws-versions.component';
import { WsCompareComponent } from './ws-compare.component';
import { WsAnswerComponent } from './ws-answer.component';
import { WsAcFilter, WsTicketSummaryComponent, WsTicketTab } from './ws-ticket-summary.component';
import { ToastService } from '../../shared/components/toast/toast.service';
import { WsNotesComponent } from './ws-notes.component';
import { WsBoardComponent } from './ws-board.component';
import { copyText, jiraUrl } from './ws-links';
import { pointsOf, priorityClass, priorityLabel } from './ws-plan';

type Tab = WsTicketTab;
const AC_LABEL = { done: 'Built', partial: 'Partly built', todo: 'Not built' } as const;

/**
 * Details of one ticket, ordered by the BA's questions (redesigned 2026-11-26):
 *   1. What is it            title, one meta line (Jira facts + PI plan priority), Jira / Confluence links
 *   2. Try it / Is it right? / What changed    ws-ticket-summary (design ticket with a prototype),
 *                            else ws-answer (build ticket: which agreed design it follows)
 *   3. ACs / Changes / Versions / Notes / ...  tabs, ACs first
 */
@Component({
  selector: 'app-ws-ticket',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [DatePipe, RouterLink, WsVersionsComponent, WsCompareComponent, WsAnswerComponent, WsTicketSummaryComponent, WsNotesComponent, WsBoardComponent],
  templateUrl: './ws-ticket.component.html',
  styleUrl: './ws-ticket.component.scss'
})
export class WsTicketComponent {
  readonly key = input.required<string>();
  readonly selectKey = output<string>();
  readonly closed = output<void>();

  readonly ws = inject(WorkspaceDataService);
  private readonly toast = inject(ToastService);

  readonly issue = computed(() => this.ws.issues().get(this.key()) ?? null);
  readonly repo = computed(() => this.ws.data()?.repo[this.key()] ?? null);
  readonly proto = computed(() => this.repo()?.prototype ?? null);
  readonly progress = computed(() => this.ws.progress(this.key()));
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
  /** PI plan rows (Confluence open points) that name this ticket. */
  readonly planPoints = computed(() => pointsOf(this.ws.jira(), this.key()));
  readonly priorityLabel = priorityLabel;
  readonly priorityClass = priorityClass;

  readonly sprint = computed(() => {
    const s = this.issue()?.sprints ?? [];
    return s.length ? s[s.length - 1] : null;
  });
  readonly title = computed(() => this.issue()?.title ?? this.proto()?.title ?? this.key());
  readonly role = computed(() => this.ws.role(this.key()));
  readonly tabs = computed(() => {
    const t: { id: Tab; label: string; count: string }[] = [];
    const pr = this.progress();
    if (pr) t.push({ id: 'acs', label: 'ACs', count: String(pr.total) });
    if (this.repo()?.commitCount) t.push({ id: 'history', label: 'Changes', count: String(this.repo()!.commitCount) });
    if (this.role() === 'design') {
      const ideas = this.ws.proposalsFor(this.key()).length;
      t.push({ id: 'versions', label: 'Versions', count: String(this.ws.versionsFor(this.key()).length) + (ideas ? ` + ${ideas} ideas` : '') });
    }
    const notes = this.proto()?.designNotes ?? [];
    // same count as the summary: assumed + open notes nobody decided yet
    if (this.proto()) t.push({ id: 'notes', label: 'Notes', count: String(notes.filter(n => n.kind !== 'added' && n.status === 'waiting').length) + ' to decide' });
    const shotSets = Object.keys(this.repo()?.shots ?? {}).length;
    if (shotSets) t.push({ id: 'compare', label: 'Compare', count: String(shotSets) });
    if (shotSets > 1) t.push({ id: 'options', label: 'Options', count: String(shotSets) });
    if (this.subtasks().length) t.push({ id: 'subs', label: 'Sub-tasks', count: String(this.subtasks().length) });
    return t;
  });
  readonly versionCount = computed(() => this.ws.versionsFor(this.key()).length + this.ws.proposalsFor(this.key()).length);

  private readonly tabPick = signal<{ key: string; tab: Tab } | null>(null);
  readonly tab = computed<Tab>(() => {
    const pick = this.tabPick();
    if (pick?.key === this.key()) return pick.tab;
    return this.tabs()[0]?.id ?? 'versions';
  });
  readonly openAc = signal<string | null>(null);
  readonly acFilter = signal<WsAcFilter>(null);
  readonly shownAcs = computed(() => {
    const f = this.acFilter();
    return (this.proto()?.acs ?? []).filter(a => !f || (f === 'differ' ? a.deviation : !a.deviation && a.buildStatus === f));
  });
  readonly openCommit = signal<string | null>(null);
  readonly showSweeps = signal(false);
  /** History: changes made for this ticket; sweeps across many tickets kept apart. */
  readonly ownCommits = computed(() => (this.repo()?.commits ?? []).filter(c => !c.bulk));
  readonly sweepCommits = computed(() => (this.repo()?.commits ?? []).filter(c => c.bulk));

  toggleCommit(sha: string): void {
    this.openCommit.set(this.openCommit() === sha ? null : sha);
  }

  readonly jiraUrl = jiraUrl;

  /** "Saentree, Tanawitch (Allianz Technology ...)" -> "Tanawitch Saentree". */
  person(name: string | null): string {
    if (!name) return 'Unassigned';
    const base = name.replace(/\s*\(.*$/, '').trim();
    const [last, first] = base.split(',').map(x => x.trim());
    return first ? `${first} ${last}` : base;
  }

  setTab(tab: Tab): void {
    this.tabPick.set({ key: this.key(), tab });
    this.acFilter.set(null);
  }

  /** From the summary rows: open a tab, the ACs tab already filtered. */
  openTab(tab: Tab, filter: WsAcFilter = null): void {
    this.setTab(tab);
    this.acFilter.set(filter ?? null);
  }

  async copyFreezeRequest(): Promise<void> {
    const text = [
      `Please save a prototype version for ${this.key()} (${this.title()}).`,
      'Status wanted: Presented / Final (circle one)',
      'Agreed by (BA): ',
      'What it should show: '
    ].join('\n');
    if (await copyText(text)) this.toast.success('Request copied', 'Paste it into the Jira ticket or the team chat.');
    else this.toast.error('Could not copy', 'Select the text and copy it by hand.');
  }

  toggleAc(id: string): void {
    this.openAc.set(this.openAc() === id ? null : id);
  }

  /** Ticket ACs read "Opens: … You see: … Try: …"; the list shows the "You see" part. */
  acParts(ac: WsAc): { opens: string | null; see: string } {
    const opens = ac.statement.match(/Opens:\s*(.*?)\s*(?=You see:|$)/)?.[1] ?? null;
    const see = ac.statement.match(/You see:\s*(.*?)\s*(?=Try:|$)/)?.[1] ?? ac.statement;
    return { opens, see };
  }

  acLabel(ac: WsAc): string {
    return ac.deviation ? 'Built differently' : AC_LABEL[ac.buildStatus];
  }

  acTone(ac: WsAc): string {
    return ac.deviation ? 'differ' : ac.buildStatus;
  }

}
