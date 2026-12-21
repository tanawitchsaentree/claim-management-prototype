import { Injectable, signal } from '@angular/core';

export type CheckVariant = 'a' | 'b' | 'c' | 'd';

/** The check card concepts: Loom's This page lists these (Loom docs/app-tools.md), the page no longer draws its own switch. */
export const CHECK_VARIANTS: readonly { value: CheckVariant; label: string }[] = [
  { value: 'a', label: 'Concept A: Tiles' },
  { value: 'b', label: 'Concept B: One strip' },
  { value: 'c', label: 'Concept C: Pills' },
  { value: 'd', label: 'Concept D: Stacked list' }
];

@Injectable({ providedIn: 'root' })
export class CheckConceptService {
  // ?checks=a|b|c|d still picks one on load; the main link shows D (card opens in place under its row).
  readonly variant = signal<CheckVariant>(this.initialVariant());

  private initialVariant(): CheckVariant {
    const q = new URLSearchParams(globalThis.location?.search ?? '').get('checks');
    return q === 'a' || q === 'b' || q === 'c' ? q : 'd';
  }
}
