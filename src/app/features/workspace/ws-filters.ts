// BA task filters over the list groups (split out of WorkspaceDataService).
import { WsGroup } from '../../core/models/workspace.model';
import { WorkspaceDataService, WsFilter } from './workspace-data.service';

export function filterGroups(ws: WorkspaceDataService, groups: WsGroup[], filter: WsFilter): WsGroup[] {
  if (filter === 'all') return groups;
  return groups
    .map(g => ({ ...g, nodes: g.nodes.filter(n => ws.flags(n.key)[filter]) }))
    .filter(g => g.nodes.length);
}

export function countFilters(ws: WorkspaceDataService, groups: WsGroup[]): Record<WsFilter, number> {
  const nodes = groups.flatMap(g => g.nodes);
  const c = { all: nodes.length, unagreed: 0, drift: 0, waiting: 0, differ: 0 };
  for (const n of nodes) {
    const f = ws.flags(n.key);
    (['unagreed', 'drift', 'waiting', 'differ'] as const).forEach(k => f[k] && c[k]++);
  }
  return c;
}
