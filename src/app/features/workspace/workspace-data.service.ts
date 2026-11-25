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
  { id: 'drift', label: 'Changed after agreed', hint: 'The working copy moved on after the version dev builds from.' },
  { id: 'waiting', label: 'Waiting for decision', hint: 'Comments or ideas not decided yet.' },
  { id: 'differ', label: 'Differs from AC', hint: 'Built differently from the AC, waiting for product sign-off.' }
];
export const NO_PI = '(no PI)';
export const PROTO_ONLY = 'Prototype only';
export const OTHER_WORK = '~other-work';

export const isTicket = (i: WsIssue) => i.type !== 'Epic' && i.type !== 'Sub-Task' && i.type !== 'Portfolio Epic';
/** Newest first: 2027.1 > 2026.5 > 2026.X (unplanned, after its year's numbered PIs) > no PI. */
export const piRank = (name: string): number => {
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

  /** Prototype tickets that Jira does not know (CHAMP-*, GG-*, demo presets). */
  readonly protoOnlyKeys = computed(() =>
    Object.entries(this.data()?.repo ?? {})
      .filter(([key, r]) => r.prototype && !this.issues().has(key))
      .map(([key]) => key)
      .sort()
  );

  /** Design = has a prototype ticket file, or is a UX/UI / Figma ticket. Build = everything dev builds. */
  role(key: string): 'design' | 'build' {
    if (this.data()?.repo[key]?.prototype) return 'design';
    const t = this.issues().get(key)?.title ?? '';
    return /\b(UX\s*\/\s*UI|UI\s*\/\s*UX|Figma)\b/i.test(t) ? 'design' : 'build';
  }

  private readonly designByEpic = computed(() => {
    const m = new Map<string, string[]>();
    const add = (epic: string, key: string) => m.set(epic, [...(m.get(epic) ?? []), key]);
    for (const i of this.issues().values()) {
      if (i.epic && isTicket(i) && this.role(i.key) === 'design') add(i.epic, i.key);
    }
    // Prototype ticket files without a Jira key (FNOL-CBI-FIELDS, GG-1, ...)
    // belong to the epic their file names.
    for (const k of this.protoOnlyKeys()) {
      const e = this.data()?.repo[k]?.prototype?.epicId;
      if (e) add(e, k);
    }
    return m;
  });

  /** Other prototype files of the same feature (for a design ticket that has none itself). */
  featurePrototypes(epic: string | null, except: string): { key: string; title: string }[] {
    if (!epic) return [];
    return (this.designByEpic().get(epic) ?? [])
      .filter(k => k !== except && this.data()?.repo[k]?.prototype)
      .map(k => ({ key: k, title: this.issues().get(k)?.title ?? this.data()!.repo[k].prototype!.title }));
  }

  /**
   * The design an epic's build tickets follow: the design ticket with an
   * agreed version (Final before Presented), else one with a prototype, else
   * any design ticket (Figma only).
   */
  designFor(epic: string | null): { key: string; title: string; proto: boolean; version: WsVersion | null } | null {
    if (!epic) return null;
    const keys = this.designByEpic().get(epic) ?? [];
    if (!keys.length) return null;
    const score = (k: string) => {
      const v = this.currentVersion(k);
      return (v?.status === 'Final' ? 4 : v ? 3 : 0) + (this.data()?.repo[k]?.prototype ? 1 : 0);
    };
    const key = [...keys].sort((a, b) => score(b) - score(a))[0];
    return {
      key,
      title: this.issues().get(key)?.title ?? this.data()?.repo[key]?.prototype?.title ?? key,
      proto: !!this.data()?.repo[key]?.prototype,
      version: this.currentVersion(key)
    };
  }

  /**
   * One state per feature (epic), so an alarm shows once, at the feature,
   * instead of on every row. Red only when dev already started.
   */
  featureState(epic: string | null, nodes: WsNode[]): { tone: 'ok' | 'risk' | 'needs' | 'muted'; label: string } {
    const d = this.designFor(epic);
    if (d?.version) return { tone: 'ok', label: `Agreed · v${d.version.version} ${d.version.status}` };
    const devStarted = nodes.some(n => this.role(n.key) === 'build' && n.issue && n.issue.statusCategory !== 'new');
    const anyProto = !!d?.proto || nodes.some(n => this.data()?.repo[n.key]?.prototype);
    if (anyProto && devStarted) return { tone: 'risk', label: 'Dev started, design not agreed' };
    if (anyProto) return { tone: 'needs', label: 'No saved version' };
    if (d) return { tone: 'muted', label: 'Design in Figma only' };
    return { tone: 'muted', label: 'No design ticket' };
  }

  /** Title without what the group already says: the epic name, "Claims Commercial - Baseline -", [FE][FNOL] tags (kept apart). */
  cleanTitle(title: string, epicTitle: string | null): { text: string; tags: string[] } {
    const tags: string[] = [];
    const sep = '\\s*[-\u2013\u2014:]\\s*';
    let t = title.replace(/^\s*((\[[^\]]+\])\s*)+/, m => {
      tags.push(...(m.match(/\[([^\]]+)\]/g) ?? []).map(x => x.slice(1, -1)));
      return '';
    });
    const strip = (x: string) => x.replace(new RegExp(`^(${sep})+|(${sep})+$`, 'g'), '').trim();
    t = strip(t).replace(new RegExp(`^(Figma Design|UI\\/UX|UX\\/UI)${sep}`, 'i'), '');
    t = strip(t.replace(new RegExp(`^(Claims Commercial${sep})?(Baseline${sep})?`, 'i'), ''));
    if (epicTitle) {
      const e = strip(epicTitle.replace(new RegExp(`^(Claims Commercial${sep})?(Baseline${sep})?`, 'i'), ''));
      const without = e.length > 6 ? strip(t.replace(new RegExp(e.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'), '')) : t;
      if (without) t = without;
    }
    return { text: t || title, tags };
  }

  /** Build ticket in progress or done while its epic's design has a prototype but nothing agreed. */
  buildRisk(key: string): boolean {
    const i = this.issues().get(key);
    if (!i || this.role(key) !== 'build' || i.statusCategory === 'new') return false;
    const d = this.designFor(i.epic);
    return !!d && d.proto && !d.version;
  }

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
    if (view === 'epic') {
      for (const k of this.protoOnlyKeys()) {
        const e = this.data()?.repo[k]?.prototype?.epicId;
        const g = e ? groups.get(e) : undefined;
        const n = this.node(k, null);
        if (g && this.matches(n, q)) g.nodes.push(n);
      }
    }
    const list = [...groups.values()];
    const roleRank = (k: string) => (this.role(k) === 'design' ? 0 : 1);
    list.forEach(g => g.nodes.sort((a, b) => roleRank(a.key) - roleRank(b.key) || a.key.localeCompare(b.key, undefined, { numeric: true })));
    list.sort((a, b) =>
      a.id.startsWith('~') ? 1 : b.id.startsWith('~') ? -1 : view === 'sprint' ? (a.sublabel ?? '').localeCompare(b.sublabel ?? '') : a.label.localeCompare(b.label)
    );
    if (view === 'sprint' || q) return list;
    // Epics where no ticket has a prototype go into one closed bucket at the
    // bottom: they are real work, but nothing here to refer to.
    const hasProto = (g: WsGroup) => g.nodes.some(n => this.data()?.repo[n.key]?.prototype) || !!this.designFor(g.epic?.key ?? g.id)?.proto;
    const main = list.filter(hasProto);
    const rest = list.filter(g => !hasProto(g));
    if (!rest.length) return main;
    return [
      ...main,
      { id: OTHER_WORK, label: 'Work with no prototype', sublabel: `${rest.length} epics, built from Jira and Confluence only`, epic: null, nodes: rest.flatMap(g => g.nodes) }
    ];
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
