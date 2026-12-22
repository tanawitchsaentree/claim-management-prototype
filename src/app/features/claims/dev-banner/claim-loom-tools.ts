import { computed, inject } from '@angular/core';
import { LoomToolSource } from '../../../core/models/loom-tool.model';
import { REFERENCE_VARIANTS, ReferenceVariant, ReferenceViewService } from '../claim-reference-panel/reference-view.service';
import { CHECK_VARIANTS, CheckConceptService, CheckVariant } from '../claim-overview/components/check-pills/check-concept.service';
import { OVERVIEW_VARIANTS, OverviewConceptService, OverviewVariant } from '../claim-overview/overview-concept.service';
import { ClaimDevHelperService } from './claim-dev-helper.service';

/**
 * The claims part's tools for Loom (Loom docs/app-tools.md): Reference view, only while Claim overview is open.
 * The DEV bar's Reset is not offered: Loom's own Reset clears the same state and reopens the case.
 * Call in an injection context.
 */
export function claimLoomTools(): LoomToolSource {
  const helper = inject(ClaimDevHelperService);
  const ref = inject(ReferenceViewService);
  const checks = inject(CheckConceptService);
  const overview = inject(OverviewConceptService);
  return {
    tools: computed(() => [
      ...(helper.isOverviewRoute() ? [{
        id: 'claims.reference-view', label: 'Reference view', kind: 'variant' as const, scope: 'page' as const, group: 'Claim overview',
        value: ref.variant(), options: REFERENCE_VARIANTS.map((v) => ({ value: v.value, label: v.label })),
        hint: 'How a second claim shows next to this one. Three ideas, try each.',
      }] : []),
      ...(helper.isOverviewRoute() ? [{
        id: 'claims.overview-layout', label: 'Overview layout', kind: 'variant' as const, scope: 'page' as const, group: 'Claim overview',
        value: overview.variant(), options: OVERVIEW_VARIANTS.map((v) => ({ value: v.value, label: v.label })),
        hint: 'Concept 2 puts Edit, Create Heads-Up, Close and Reject in one menu; the Heads-Up card shows only when one exists.',
      }] : []),
      ...(helper.isOverviewRoute() ? [{
        id: 'claims.check-cards', label: 'Check cards', kind: 'variant' as const, scope: 'page' as const, group: 'Claim overview',
        value: checks.variant(), options: CHECK_VARIANTS.map((v) => ({ value: v.value, label: v.label })),
        hint: 'Trade sanctions, Recovery potential and File restriction, four ways. Try each.',
      }] : []),
    ]),
    run(id, value) {
      if (id === 'claims.reference-view' && REFERENCE_VARIANTS.some((v) => v.value === value)) {
        ref.setVariant(value as ReferenceVariant, helper.currentClaimId());
        return true;
      }
      if (id === 'claims.overview-layout' && OVERVIEW_VARIANTS.some((v) => v.value === value)) {
        overview.variant.set(value as OverviewVariant);
        return true;
      }
      if (id === 'claims.check-cards' && CHECK_VARIANTS.some((v) => v.value === value)) {
        checks.variant.set(value as CheckVariant);
        return true;
      }
      return false;
    },
  };
}
