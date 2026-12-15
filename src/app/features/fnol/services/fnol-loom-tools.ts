import { computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { LoomTool, LoomToolSource } from '../../../core/models/loom-tool.model';
import { SEARCH_PRESETS } from '../config/search-presets';
import { SCENARIO_LIST } from '../config/dev-scenarios';
import { FnolDevHelperService } from './fnol-dev-helper.service';

/**
 * FNOL's tools for Loom (Loom docs/app-tools.md), the same as its fill-sample bar, only on the step they fill:
 * Search (a client and policy), Loss information (by cause of loss), Entities & Damages. Call in an injection context.
 */
export function fnolLoomTools(): LoomToolSource {
  const helper = inject(FnolDevHelperService);
  const page = toSignal(helper.currentPage$, { initialValue: 'other' as const });
  return {
    tools: computed<LoomTool[]>(() => {
      const p = page();
      if (p === 'search' && helper.isReady('search')) return [{
        id: 'fnol.fill-search', label: 'Fill the search with', kind: 'action', scope: 'page', group: 'Sample data',
        options: Object.entries(SEARCH_PRESETS).filter(([k]) => k !== 'auto').map(([value, s]) => ({ value, label: s.label })),
      }];
      if (p === 'loss-info' && helper.isReady('loss-info')) return [{
        id: 'fnol.fill-loss', label: 'Fill loss information as', kind: 'action', scope: 'page', group: 'Sample data',
        options: SCENARIO_LIST.map((s) => ({ value: s.key, label: s.label })),
      }];
      if (p === 'entities' && helper.isReady('entities')) return [{ id: 'fnol.fill-entities', label: 'Fill entities and damages', kind: 'action', scope: 'page', group: 'Sample data' }];
      return [];
    }),
    run(id, value) {
      if (id === 'fnol.fill-search' && typeof value === 'string') { helper.fillSearchForm(value); return true; }
      if (id === 'fnol.fill-loss' && typeof value === 'string') { void helper.fillLossInfo(value); return true; }
      if (id === 'fnol.fill-entities') { void helper.fillEntities(); return true; }
      return false;
    },
  };
}
