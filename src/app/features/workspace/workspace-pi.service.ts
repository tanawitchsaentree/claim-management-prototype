import { Injectable, computed, inject } from '@angular/core';
import { NO_PI, PROTO_ONLY, WorkspaceDataService, isTicket, piRank } from './workspace-data.service';

/** Program increments and sprints for the workspace (split from WorkspaceDataService). */
@Injectable({ providedIn: 'root' })
export class WorkspacePiService {
  private readonly ws = inject(WorkspaceDataService);

  /** PI names, newest first, with ticket counts; plus the no-PI and prototype-only buckets. */
  readonly pis = computed(() => {
    const counts = new Map<string, number>();
    for (const i of this.ws.issues().values()) {
      if (!isTicket(i)) continue;
      const names = i.pis.length ? i.pis : [NO_PI];
      names.forEach(n => counts.set(n, (counts.get(n) ?? 0) + 1));
    }
    const list = [...counts.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => piRank(b.name) - piRank(a.name));
    const protoOnly = this.ws.protoOnlyKeys().length;
    return protoOnly ? [...list, { name: PROTO_ONLY, count: protoOnly }] : list;
  });

  /** The PI with the most tickets in a sprint that is running now. */
  readonly activePi = computed(() => {
    const counts = new Map<string, number>();
    for (const i of this.ws.issues().values()) {
      if (!isTicket(i) || !i.sprints.some(s => s.state === 'ACTIVE')) continue;
      i.pis.forEach(n => counts.set(n, (counts.get(n) ?? 0) + 1));
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  });

  /** The sprint running now in a PI (most tickets), else its latest one. */
  sprintOf(pi: string, team: string | null = null): { name: string; end: string | null; active: boolean } | null {
    const counts = new Map<string, { n: number; end: string | null; active: boolean; start: string }>();
    for (const i of this.ws.issues().values()) {
      if (!i.pis.includes(pi) || (team && i.team !== team)) continue;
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

  /** Teams with tickets in a PI (Jira "Assigned Team"), most tickets first, with the sprint each is running. */
  teamsOf(pi: string): { name: string; count: number; sprint: { name: string; end: string | null; active: boolean } | null }[] {
    const c = new Map<string, number>();
    for (const i of this.ws.issues().values()) {
      if (isTicket(i) && i.team && i.pis.includes(pi)) c.set(i.team, (c.get(i.team) ?? 0) + 1);
    }
    return [...c.entries()]
      .map(([name, count]) => ({ name, count, sprint: this.sprintOf(pi, name) }))
      .sort((a, b) => b.count - a.count);
  }

  /** PI menu sections: running now, planned, finished, other buckets. */
  readonly piSections = computed(() => {
    const active = this.activePi();
    const rank = (n: string) => piRank(n);
    const all = this.pis();
    // the Claims CM PIs; other programmes' PIs ("PI 2026.2" without CM) go to Other
    const named = all.filter(p => rank(p.name) >= 0 && / CM$/.test(p.name));
    const ar = active ? rank(active) : Infinity;
    return [
      { title: 'Running now', items: named.filter(p => p.name === active) },
      { title: 'Planned', items: named.filter(p => p.name !== active && rank(p.name) > ar) },
      { title: 'Finished', items: named.filter(p => p.name !== active && rank(p.name) < ar) },
      { title: 'Other', items: all.filter(p => !named.includes(p)) }
    ].filter(sec => sec.items.length);
  });
}
