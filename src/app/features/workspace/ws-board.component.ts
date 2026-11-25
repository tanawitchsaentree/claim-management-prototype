import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { WsNotesSummary } from '../../core/models/workspace.model';
import { WorkspaceDataService } from './workspace-data.service';

interface Column {
  set: string;
  title: string;
  sub: string;
  status: string;
  tone: 'base' | 'idea' | 'version' | 'gone';
  basedOn: string | null;
  notes: WsNotesSummary | null;
}

/**
 * Options board: every picture set of a ticket side by side, one column per
 * option (the baseline first, then each idea), one row per AC. Cells that look
 * the same as the baseline are faded, so the eye goes to what each option
 * changes. Column headers carry the option's status, what it was built on and
 * its design notes (assumed / added / open), so "the ticket says" and "the
 * designer proposes" stay apart.
 */
@Component({
  selector: 'app-ws-board',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './ws-board.component.html',
  styleUrl: './ws-board.component.scss'
})
export class WsBoardComponent {
  readonly key = input.required<string>();
  private readonly ws = inject(WorkspaceDataService);
  private readonly router = inject(Router);
  private readonly params = toSignal(inject(ActivatedRoute).queryParamMap, { requireSync: true });
  /** Full width: the page hides the ticket list (?wide=1) so all options fit. */
  readonly wide = computed(() => this.params().get('wide') === '1');

  toggleWide(): void {
    this.router.navigate([], { queryParams: { wide: this.wide() ? null : '1' }, queryParamsHandling: 'merge' });
  }

  private readonly sets = computed(() => this.ws.data()?.repo[this.key()]?.shots ?? {});

  readonly columns = computed<Column[]>(() => {
    const names = Object.keys(this.sets());
    const versions = this.ws.versionsFor(this.key());
    const proposals = this.ws.proposalsFor(this.key());
    const current = this.ws.currentVersion(this.key());
    const protoNotes = this.ws.data()?.repo[this.key()]?.prototype?.designNotes ?? [];
    const base: Column[] = [];
    // baseline: the agreed version if there is one, else the working copy
    const baseSet = current && names.includes(`v${current.version}`) ? `v${current.version}` : names.includes('working') ? 'working' : names[0];
    for (const n of names) {
      if (n.startsWith('v')) {
        const v = versions.find(x => `v${x.version}` === n);
        base.push({ set: n, title: n, sub: v?.summary ?? '', status: v?.status ?? '', tone: 'version', basedOn: null, notes: v?.notes ?? null });
      } else if (n.startsWith('p-')) {
        const p = proposals.find(x => x.id.toLowerCase() === n);
        base.push({
          set: n,
          title: p ? `Idea ${letter(proposals.indexOf(p))}` : n,
          sub: p?.title ?? '',
          status: p ? (p.status === 'open' ? 'Not decided' : p.status === 'merged' ? 'Taken' : 'Not taken') : '',
          tone: p?.status === 'rejected' ? 'gone' : 'idea',
          basedOn: p?.basedOn ? `Idea ${letter(proposals.findIndex(x => x.id === p.basedOn))}` : null,
          notes: p?.notes ?? null
        });
      } else {
        const count = (k: string) => protoNotes.filter(x => x.kind === k).length;
        base.push({
          set: n,
          title: 'Working copy',
          sub: 'as it is today',
          status: '',
          tone: 'base',
          basedOn: null,
          notes: { assumed: count('assumed'), added: count('added'), open: count('open'), waiting: protoNotes.filter(x => x.kind !== 'added' && x.status === 'waiting').length, ids: [] }
        });
      }
    }
    const order = (c: Column) => (c.set === baseSet ? 0 : c.tone === 'version' ? 1 : c.tone === 'idea' ? 2 : c.tone === 'base' ? 3 : 4);
    return base.sort((a, b) => order(a) - order(b) || a.set.localeCompare(b.set, undefined, { numeric: true }));
  });

  readonly rows = computed(() => {
    const cols = this.columns();
    const acs = this.ws.data()?.repo[this.key()]?.prototype?.acs ?? [];
    const ids = [...new Set(cols.flatMap(c => (this.sets()[c.set]?.acs ?? []).map(s => s.ac)))];
    return ids.map(ac => {
      const st = acs.find(a => a.id === ac)?.statement ?? '';
      const cells = cols.map(c => this.sets()[c.set]?.acs.find(s => s.ac === ac) ?? null);
      const baseMd5 = cells[0]?.md5;
      return {
        ac,
        see: st.match(/You see:\s*(.*?)\s*(?=Try:|$)/)?.[1] ?? st,
        cells: cells.map((s, i) => ({ shot: s, same: i > 0 && !!s && !!baseMd5 && s.md5 === baseMd5, url: s ? this.url(cols[i].set, s.file) : null }))
      };
    });
  });

  private url(set: string, file: string): string {
    return `workspace/shots/${this.key()}/${set}/${file}`;
  }
}

const letter = (i: number): string => String.fromCharCode(65 + Math.max(0, i));
