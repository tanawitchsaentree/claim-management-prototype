import { computed, inject } from '@angular/core';
import { LoomToolSource } from '../../../core/models/loom-tool.model';
import { REFERENCE_VARIANTS, ReferenceVariant, ReferenceViewService } from '../claim-reference-panel/reference-view.service';
import { ClaimDevHelperService } from './claim-dev-helper.service';

/**
 * The claims part's tools for Loom (Loom docs/app-tools.md): Reference view, only while Claim overview is open.
 * The DEV bar's Reset is not offered: Loom's own Reset clears the same state and reopens the case.
 * Call in an injection context.
 */
export function claimLoomTools(): LoomToolSource {
  const helper = inject(ClaimDevHelperService);
  const ref = inject(ReferenceViewService);
  return {
    tools: computed(() => [
      ...(helper.isOverviewRoute() ? [{
        id: 'claims.reference-view', label: 'Reference view', kind: 'variant' as const, scope: 'page' as const, group: 'Claim overview',
        value: ref.variant(), options: REFERENCE_VARIANTS.map((v) => ({ value: v.value, label: v.label })),
        hint: 'How a second claim shows next to this one. Three ideas, try each.',
      }] : []),
    ]),
    run(id, value) {
      if (id === 'claims.reference-view' && REFERENCE_VARIANTS.some((v) => v.value === value)) {
        ref.setVariant(value as ReferenceVariant, helper.currentClaimId());
        return true;
      }
      return false;
    },
  };
}
