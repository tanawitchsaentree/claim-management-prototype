import { WsJira, WsOpenPoint, WsOpenPointPage, WsPriority } from '../../core/models/workspace.model';

/** Display order of the plan: what the PI must deliver first. */
export const PRIORITY_ORDER: readonly WsPriority[] = ['High', 'Medium', 'Low', null];
export const priorityLabel = (p: WsPriority): string => p ?? 'No priority yet';
export const priorityClass = (p: WsPriority): string =>
  p === 'High' ? 'ws-pill--danger' : p === 'Medium' ? 'ws-pill--warn' : p === 'Low' ? 'ws-pill--accent' : 'ws-pill--none';

const sprintNo = (s: string): number => Number(s.match(/\d+/)?.[0] ?? 99);

/** Workspace PI names read "PI 2026.5 CM"; plan pages are keyed "2026.5". */
export function planFor(jira: WsJira | null | undefined, pi: string): WsOpenPointPage | null {
  return jira?.openPoints?.find(p => pi.includes(p.pi)) ?? null;
}

export interface WsPlanGroup {
  priority: WsPriority;
  rows: WsOpenPoint[];
}

export function groupByPriority(page: WsOpenPointPage): WsPlanGroup[] {
  return PRIORITY_ORDER.map(priority => ({
    priority,
    rows: page.rows.filter(r => r.priority === priority).sort((a, b) => sprintNo(a.sprint) - sprintNo(b.sprint))
  })).filter(g => g.rows.length);
}

/** Open points that name this ticket (as UI/UX ticket or as epic), any PI. */
export function pointsOf(jira: WsJira | null | undefined, key: string): { page: WsOpenPointPage; row: WsOpenPoint }[] {
  return (jira?.openPoints ?? []).flatMap(page =>
    page.rows.filter(r => r.uxTickets.includes(key) || r.epics.includes(key)).map(row => ({ page, row }))
  );
}
