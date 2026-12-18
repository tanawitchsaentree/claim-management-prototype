/**
 * BMPCC-24751: loss information a ticket scenario fills in before the Coverage
 * Review card on Entities & Damages is read. One location is added per source.
 */
export interface FnolLossInfoSeed {
  causeOfLoss?: string[];
  typeOfDamage?: string[];
  dateOfOccurrence?: string;
  locationSources?: ('policy' | 'manual' | 'coordinates' | 'cwb')[];
}
