import { Injectable, computed, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, map, of } from 'rxjs';
import {
  WsData,
  WsGroup,
  WsIssue,
  WsJira,
  WsNode,
  WsProposal,
  WsVersion
} from '../../core/models/workspace.model';

export type WsView = 'epic' | 'sprint';
/** BA task filters, in the order shown. */
export type WsFilter = 'all' | 'unagreed' | 'drift' | 'waiting' | 'differ';
export const WS_FILTERS: readonly { id: WsFilter; label: string; hint: string }[] = [
  { id: 'all', label: 'All tickets', hint: '' },
  { id: 'unagreed', label: 'No agreed version', hint: 'Has a prototype, but no Presented or Final version: nobody can point at what was agreed.' },
  { id: 'drift', label: 'Changed after agreed', hint: 'The main link moved on after the version dev builds from.' },
  { id: 'waiting', label: 'Waiting for decision', hint: 'Comments or ideas not decided yet.' },
  { id: 'differ', label: 'Differs from AC', hint: 'Built differently from the AC, waiting for product sign-off.' }
];
export const NO_PI = '(no PI)';
export const PROTO_ONLY = 'Prototype only';

const isTicket = (i: WsIssue) => i.type !== 'Epic' && i.type !== 'Sub-Task' && i.type !== 'Portfolio Epic';
/** Newest first: 2027.1 > 2026.5 > 2026.X (unplanned, after its year's numbered PIs) > no PI. */
const piRank = (name: string): number => {
  const m = name.match(/(\d{4})\.(\d+|X)/i);
  if (!m) return -1;
  return Number(m[1]) * 100 + (m[2].toUpperCase() === 'X' ? 0 : Number(m[2]));
};
const lastSprint = (i: WsIssue) => i.sprints[i.sprints.length - 1] ?? null;

/**
 * Loads the workspace snapshot (scripts/workspace-sync.mjs) and answers the
 * questions the page asks. jira.json is optional: the deployed link does not
 * carry it (company data), so the page falls back to prototype tickets only.
 */
@Injectable({ providedIn: 'root' })
export class WorkspaceDataService {
  private readonly http = inject(HttpClient);

  readonly data = toSignal(
    this.http.get<WsData>('workspace/data.json').pipe(catchError(() => of(null))),
    { initialValue: undefined }
  );
  readonly jira = toSignal(
    this.http.get<WsJira>('workspace/jira.json').pipe(
      map(j => (j && Array.isArray(j.issues) ? j : null)),
      catchError(() => of(null))
    ),
    { initialValue: undefined }
  );

  readonly loading = computed(() => this.data() === undefined || this.jira() === undefined);

  readonly issues = computed(() => {
    const m = new Map<string, WsIssue>();
    for (const i of this.jira()?.issues ?? []) m.set(i.key, i);
    return m;
  });

  private readonly subtasksByParent = computed(() => {
    const m = new Map<string, WsIssue[]>();
    for (const i of this.issues().values()) {
      if (i.type !== 'Sub-Task' || !i.parent) continue;
      m.set(i.parent, [...(m.get(i.parent) ?? []), i]);
    }
    return m;
  });

  /** PI names, newest first, with ticket counts; plus the no-PI and prototype-only buckets. */
  readonly pis = computed(() => {
    const counts = new Map<string, number>();
    for (const i of this.issues().values()) {
      if (!isTicket(i)) continue;
      const names = i.pis.length ? i.pis : [NO_PI];
      names.forEach(n => counts.set(n, (counts.get(n) ?? 0) + 1));
    }
    const list = [...counts.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => piRank(b.name) - piRank(a.name));
    const protoOnly = this.protoOnlyKeys().length;
    return protoOnly ? [...list, { name: PROTO_ONLY, count: protoOnly }] : list;
  });

  /** Prototype tickets that Jira does not know (CHAMP-*, GG-*, demo presets). */
  /** The PI with the most tickets in a sprint that is running now. */
  readonly activePi = computed(() => {
    const counts = new Map<string, number>();
    for (const i of this.issues().values()) {
      if (!isTicket(i) || !i.sprints.some(s => s.state === 'ACTIVE')) continue;
      i.pis.forEach(n => counts.set(n, (counts.get(n) ?? 0) + 1));
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  });

  readonly protoOnlyKeys = computed(() =>
    Object.entries(this.data()?.repo ?? {})
      .filter(([key, r]) => r.prototype && !this.issues().has(key))
      .map(([key]) => key)
      .sort()
  );

  /** What a ticket needs, used by the filters and the row flags. */
  flags(key: string): { proto: boolean; unagreed: boolean; drift: boolean; waiting: boolean; differ: boolean } {
    const p = this.data()?.repo[key]?.prototype ?? null;
    return {
      proto: !!p,
      unagreed: !!p && !this.currentVersion(key),
      drift: this.driftCount(key) > 0,
      waiting: this.openProposals(key) > 0,
      differ: !!p?.acs.some(a => a.deviation)
    };
  }

  progress(key: string): { done: number; total: number; differ: number } | null {
    const acs = this.data()?.repo[key]?.prototype?.acs;
    if (!acs?.length) return null;
    return { done: acs.filter(a => a.buildStatus === 'done').length, total: acs.length, differ: acs.filter(a => a.deviation).length };
  }

  filtered(groups: WsGroup[], filter: WsFilter): WsGroup[] {
    if (filter === 'all') return groups;
    return groups
      .map(g => ({ ...g, nodes: g.nodes.filter(n => this.flags(n.key)[filter]) }))
      .filter(g => g.nodes.length);
  }

  counts(groups: WsGroup[]): Record<WsFilter, number> {
    const nodes = groups.flatMap(g => g.nodes);
    const c = { all: nodes.length, unagreed: 0, drift: 0, waiting: 0, differ: 0 };
    for (const n of nodes) {
      const f = this.flags(n.key);
      (['unagreed', 'drift', 'waiting', 'differ'] as const).forEach(k => f[k] && c[k]++);
    }
    return c;
  }

  /** The sprint running now in a PI (most tickets), else its latest one. */
  sprintOf(pi: string): { name: string; end: string | null; active: boolean } | null {
    const counts = new Map<string, { n: number; end: string | null; active: boolean; start: string }>();
    for (const i of this.issues().values()) {
      if (!i.pis.includes(pi)) continue;
      for (const s of i.sprints) {
        if (!s.name) continue;
        const cur = counts.get(s.name) ?? { n: 0, end: s.end, active: s.state === 'ACTIVE', start: s.start ?? '' };
        cur.n++;
        counts.set(s.name, cur);
      }
    }
    const list = [...counts.entries()];
    const active = list.filter(([, v]) => v.active).sort((a, b) => b[1].n - a[1].n)[0];
    const pick = active ?? list.sort((a, b) => b[1].start.localeCompare(a[1].start))[0];
    return pick ? { name: pick[0], end: pick[1].end, active: pick[1].active } : null;
  }

  /** PI menu sections: running now, planned, finished, other buckets. */
  readonly piSections = computed(() => {
    const active = this.activePi();
    const rank = (n: string) => piRank(n);
    const all = this.pis();
    const named = all.filter(p => rank(p.name) >= 0);
    const ar = active ? rank(active) : Infinity;
    return [
      { title: 'Running now', items: named.filter(p => p.name === active) },
      { title: 'Planned', items: named.filter(p => p.name !== active && rank(p.name) > ar) },
      { title: 'Finished', items: named.filter(p => p.name !== active && rank(p.name) < ar) },
      { title: 'Other', items: all.filter(p => rank(p.name) < 0) }
    ].filter(sec => sec.items.length);
  });

  groups(pi: string, view: WsView, query: string): WsGroup[] {
    const q = query.trim().toLowerCase();
    if (pi === PROTO_ONLY) {
      const nodes = this.protoOnlyKeys()
        .map(k => this.node(k, null))
        .filter(n => this.matches(n, q));
      const label = this.jira() ? 'Not in Jira' : 'Prototype tickets';
      const sub = this.jira() ? 'Prototype ticket files only' : 'Jira is not part of this link';
      return nodes.length ? [{ id: PROTO_ONLY, label, sublabel: sub, epic: null, nodes }] : [];
    }
    // A search looks in every PI: a BA searching a key or a word should not
    // have to know which PI the ticket is in first.
    const tickets = [...this.issues().values()].filter(
      i => isTicket(i) && (q !== '' || (pi === NO_PI ? i.pis.length === 0 : i.pis.includes(pi)))
    );
    const groups = new Map<string, WsGroup>();
    for (const t of tickets) {
      const node = this.node(t.key, t);
      if (!this.matches(node, q)) continue;
      const [id, label, sublabel, epic] = view === 'epic' ? this.epicGroup(t) : this.sprintGroup(t);
      if (!groups.has(id)) groups.set(id, { id, label, sublabel, epic, nodes: [] });
      groups.get(id)!.nodes.push(node);
    }
    const list = [...groups.values()];
    list.forEach(g => g.nodes.sort((a, b) => a.key.localeCompare(b.key, undefined, { numeric: true })));
    return list.sort((a, b) =>
      a.id.startsWith('~') ? 1 : b.id.startsWith('~') ? -1 : view === 'sprint' ? (a.sublabel ?? '').localeCompare(b.sublabel ?? '') : a.label.localeCompare(b.label)
    );
  }

  private epicGroup(t: WsIssue): [string, string, string | null, WsIssue | null] {
    if (!t.epic) return ['~no-epic', 'No epic', null, null];
    const e = this.issues().get(t.epic) ?? null;
    return e ? [t.epic, e.title, t.epic, e] : [t.epic, t.epic, 'Epic not in the Jira snapshot', null];
  }

  private sprintGroup(t: WsIssue): [string, string, string | null, WsIssue | null] {
    const s = lastSprint(t);
    if (!s?.name) return ['~no-sprint', 'No sprint', null, null];
    const dmy = (d: string) => d.split('-').reverse().join('-');
    const dates = s.start && s.end ? `${dmy(s.start)} to ${dmy(s.end)}` : null;
    return [s.name, s.name, [dates, s.state?.toLowerCase()].filter(Boolean).join(' · ') || null, null];
  }

  private node(key: string, issue: WsIssue | null): WsNode {
    return {
      key,
      issue,
      title: issue?.title ?? this.data()?.repo[key]?.prototype?.title ?? key,
      children: (this.subtasksByParent().get(key) ?? []).map(s => ({ key: s.key, issue: s, title: s.title, children: [] }))
    };
  }

  private matches(n: WsNode, q: string): boolean {
    if (!q) return true;
    const hit = (k: string, t: string) => k.toLowerCase().includes(q) || t.toLowerCase().includes(q);
    return hit(n.key, n.title) || n.children.some(c => hit(c.key, c.title));
  }

  // ── Versions ─────────────────────────────────────────────────────────────
  versionsFor(key: string): WsVersion[] {
    return (this.data()?.versions ?? []).filter(v => v.ticket === key).sort((a, b) => b.version - a.version);
  }

  proposalsFor(key: string): WsProposal[] {
    return (this.data()?.proposals ?? []).filter(p => p.ticket === key);
  }

  /** The version dev should build: the newest Final, else the newest Presented. */
  currentVersion(key: string): WsVersion | null {
    const vs = this.versionsFor(key);
    return vs.find(v => v.status === 'Final') ?? vs.find(v => v.status === 'Presented') ?? null;
  }

  openProposals(key: string): number {
    return this.proposalsFor(key).filter(p => p.status === 'open').length;
  }

  /** Commits on the main link for this ticket after its current version was frozen. */
  driftCount(key: string): number {
    return this.currentVersion(key)?.changesSince?.length ?? 0;
  }
}
