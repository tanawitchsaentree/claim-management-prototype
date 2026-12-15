import { environment } from '../../../../../environments/environment';
import { FnolStateService } from '../../../../core/services/fnol-state.service';

/**
 * Dev only: opening Entities & Damages straight from a link has no client or policy yet,
 * so give it the sample one (Kaufmann, POL-2024-021). The deployed build never does this
 * and still sends the user back to Search.
 * Returns true when a policy is now set.
 */
export function ensureDevSamplePolicy(state: FnolStateService): boolean {
  if (state.selectedPolicy || state.selectedClient) return true;
  if (environment.buildTag !== 'dev' || environment.devBannerMode !== 'full') return false;
  const searched = { policyId: 'POL-2024-021', policyNumber: 'POL-2024-021' };
  state.setSelectedPolicy(searched);
  state.path = 'standard';
  // BMPCC-22665: show the one policy strip (chosen, with Change) and the entities, not the old banner.
  state.policyStep ??= { searched, selection: [searched.policyNumber], added: [] };
  return true;
}
