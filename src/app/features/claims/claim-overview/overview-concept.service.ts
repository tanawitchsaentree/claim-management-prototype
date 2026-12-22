import { Injectable, signal } from '@angular/core';

export type OverviewVariant = 'a' | 'b';

/** The Claim overview concepts: Loom's This page lists these (claim-loom-tools.ts). */
export const OVERVIEW_VARIANTS: readonly { value: OverviewVariant; label: string }[] = [
  { value: 'a', label: 'Concept 1: Buttons in the card' },
  { value: 'b', label: 'Concept 2: One menu, Heads-Up only when it exists' }
];

@Injectable({ providedIn: 'root' })
export class OverviewConceptService {
  // ?overview=b picks concept 2 on load; the main link shows concept 1.
  readonly variant = signal<OverviewVariant>(this.initialVariant());

  private initialVariant(): OverviewVariant {
    const q = new URLSearchParams(globalThis.location?.search ?? '').get('overview');
    return q === 'b' ? 'b' : 'a';
  }
}
