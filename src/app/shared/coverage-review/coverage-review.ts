import type { LocationItem } from '../../core/models/location-picker.model';

/**
 * BMPCC-24751: Coverage Review result and the reasons behind it.
 *
 * Pure function so Entities & Damages (live form) and the Sections page
 * (saved claim) give the same answer from the same five rules. It never
 * changes the Standard/Enhanced result logic of the Conclusion Engine, it only
 * explains it (epic BMPCC-17930 R2).
 *
 * ASSUMPTION [BMPCC-24751-1]: the damage type lookup has no "Other" option
 * yet, so the damage rule is ready (key 'other') but cannot fire from today's
 * form. Not added to lookups.json: entity-damage-mapping assumes 7 types.
 * ASSUMPTION [BMPCC-24751-2]: a location with source 'policy' counts as
 * verified; 'manual', 'coordinates' (map pick) and 'cwb' (GIS search) count as
 * "manual or GIS".
 * ASSUMPTION [BMPCC-24751-3]: a missing date of loss or missing policy dates
 * give no date reason (nothing to compare), never a false one.
 */
export type CoverageReviewResult = 'Standard Review' | 'Enhanced Review';

export type CoverageReviewReasonId =
  | 'cause-other'
  | 'damage-other'
  | 'dol-outside-period'
  | 'location-manual'
  | 'location-missing';

export interface CoverageReviewReason {
  id: CoverageReviewReasonId;
  message: string;
}

export interface CoverageReviewFacts {
  causeOfLoss: string[] | null | undefined;
  typeOfDamage: string[] | null | undefined;
  /** ISO date, e.g. 2024-03-01 (a longer ISO string is cut to the day). */
  dateOfOccurrence: string | null | undefined;
  locations: Pick<LocationItem, 'source'>[] | null | undefined;
  policyEffective: string | null | undefined;
  policyExpiry: string | null | undefined;
}

export interface CoverageReviewAssessment {
  result: CoverageReviewResult;
  reasons: CoverageReviewReason[];
}

const OTHER_CAUSE = new Set(['other-event', 'other']);
const OTHER_DAMAGE = new Set(['other', 'other-damage']);
const ISO_DAY = /^\d{4}-\d{2}-\d{2}/;

function day(value: string | null | undefined): string | null {
  return value && ISO_DAY.test(value) ? value.slice(0, 10) : null;
}

export function assessCoverageReview(facts: CoverageReviewFacts): CoverageReviewAssessment {
  const reasons: CoverageReviewReason[] = [];

  if ((facts.causeOfLoss ?? []).some(c => OTHER_CAUSE.has(c))) {
    reasons.push({
      id: 'cause-other',
      message: 'The reported cause of loss requires additional review to determine coverage under the policy.'
    });
  }
  if ((facts.typeOfDamage ?? []).some(d => OTHER_DAMAGE.has(d))) {
    reasons.push({
      id: 'damage-other',
      message: 'The reported damage type requires additional review to determine coverage under the policy.'
    });
  }

  const dol = day(facts.dateOfOccurrence);
  const from = day(facts.policyEffective);
  const to = day(facts.policyExpiry);
  if (dol && from && to && (dol < from || dol > to)) {
    reasons.push({
      id: 'dol-outside-period',
      message: 'The reported date of loss falls outside the policy coverage period.'
    });
  }

  const locations = facts.locations ?? [];
  if (locations.length === 0) {
    reasons.push({
      id: 'location-missing',
      message: 'The loss location has not been provided. Additional review is required to confirm coverage.'
    });
  } else if (locations.some(l => l.source !== 'policy')) {
    reasons.push({
      id: 'location-manual',
      message:
        'The reported loss location requires additional verification against the policy coverage.'
    });
  }

  return { result: reasons.length ? 'Enhanced Review' : 'Standard Review', reasons };
}
