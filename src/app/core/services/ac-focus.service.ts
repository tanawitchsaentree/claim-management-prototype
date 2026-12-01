import { Injectable, signal } from '@angular/core';

export interface FocusRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

/** Containers a focus ring snaps to, so the ring frames the whole piece of UI, not one word. */
const CONTAINER =
  '[role="dialog"], [role="alert"], nx-message, .widget-card, section, nx-card, table, form, .cdk-overlay-pane';
const FIND_FOR_MS = 3000;
const TRACK_FOR_MS = 6000;

/**
 * AC focus layer (2026-12-01). When someone opens an AC in "Why you're here",
 * the screen is put in that AC's state (same path as a ?pt=&ac= link) and this
 * service points at the part of the UI the AC is about: it finds the element,
 * scrolls it to the middle of the screen and publishes its box for
 * AcFocusOverlayComponent, which dims the rest of the page.
 *
 * Kept apart from the tour on purpose (tour.service / tour-step-renderer):
 * the tour narrates step by step and needs data-tour-id on the page; this only
 * points, needs nothing on the page, and never blocks clicks.
 *
 * Target, in this order:
 *   1. howToTest.focus in the ticket JSON: a CSS selector, exact.
 *   2. A **bold** phrase from the AC's "You see" text that is on screen
 *      (bold phrases are the UI's own labels, e.g. **Team task requests**).
 *   3. Nothing found: no ring. A wrong ring would mislead, so it never guesses further.
 */
@Injectable({ providedIn: 'root' })
export class AcFocusService {
  readonly rect = signal<FocusRect | null>(null);
  /**
   * Which side the "Why you're here" panel sits on while an AC is shown: it
   * moves to the side that covers less of the focused UI (it stays bottom-left
   * otherwise). Decided once per AC, so the panel never jumps while scrolling.
   */
  readonly panelSide = signal<'left' | 'right'>('left');
  /** True from opening an AC until the panel is dismissed: the panel shrinks (arrival-panel.component.scss). */
  readonly focusing = signal(false);
  private run = 0;

  async show(selector: string | null, labels: string[]): Promise<void> {
    const id = ++this.run;
    this.rect.set(null);
    this.focusing.set(true);
    const el = await this.find(selector, labels, id);
    if (!el || id !== this.run) return;
    // To the top, below the fixed header, so the half-height panel at the
    // bottom does not cover it (scroll-margin is undone after the scroll).
    el.style.scrollMarginTop = 'calc(var(--space-xl) * 4)';
    el.scrollIntoView({ block: 'start', behavior: 'smooth' });
    setTimeout(() => (el.style.scrollMarginTop = ''), 1000);
    this.panelSide.set(this.lessCovered(el.getBoundingClientRect()));
    this.track(el, id);
  }

  clear(): void {
    this.run++;
    this.rect.set(null);
  }

  /** Panel box is ~380 px wide plus its margin (arrival-panel.component.scss :host). */
  private lessCovered(r: DOMRect): 'left' | 'right' {
    const panel = (document.querySelector('app-arrival-panel') as HTMLElement | null)?.getBoundingClientRect();
    const w = panel ? panel.width + (panel.left > window.innerWidth / 2 ? window.innerWidth - panel.right : panel.left) : 412;
    const overlap = (from: number, to: number) => Math.max(0, Math.min(r.right, to) - Math.max(r.left, from));
    return overlap(0, w) <= overlap(window.innerWidth - w, window.innerWidth) ? 'left' : 'right';
  }

  private async find(selector: string | null, labels: string[], id: number): Promise<HTMLElement | null> {
    const until = Date.now() + FIND_FOR_MS;
    while (Date.now() < until && id === this.run) {
      const el = (selector ? this.bySelector(selector) : null) ?? this.byLabel(labels);
      if (el) return el;
      await new Promise(r => setTimeout(r, 150));
    }
    return null;
  }

  private bySelector(selector: string): HTMLElement | null {
    try {
      const el = document.querySelector<HTMLElement>(selector);
      return el && this.visible(el) ? el : null;
    } catch {
      return null;
    }
  }

  private byLabel(labels: string[]): HTMLElement | null {
    const main = document.querySelector('main') ?? document.body;
    for (const label of labels) {
      const want = label.trim().toLowerCase();
      if (want.length < 3) continue;
      const walker = document.createTreeWalker(main, NodeFilter.SHOW_ELEMENT);
      let node = walker.nextNode() as HTMLElement | null;
      while (node) {
        // the element whose own text is the label (not a whole page that contains it)
        const text = (node.textContent ?? '').trim().toLowerCase();
        if (text.includes(want) && text.length <= want.length + 60 && this.visible(node) && !node.closest('app-arrival-panel')) {
          return (node.closest(CONTAINER) as HTMLElement | null) ?? node;
        }
        node = walker.nextNode() as HTMLElement | null;
      }
    }
    return null;
  }

  private visible(el: HTMLElement): boolean {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && !el.closest('app-arrival-panel');
  }

  /** Re-measure every frame for a few seconds: smooth scroll and late layout move the target. */
  private track(el: HTMLElement, id: number): void {
    const stop = Date.now() + TRACK_FOR_MS;
    const tick = (): void => {
      if (id !== this.run) return;
      if (!el.isConnected || Date.now() > stop) {
        this.rect.set(null);
        return;
      }
      const r = el.getBoundingClientRect();
      this.rect.set({ top: r.top, left: r.left, width: r.width, height: r.height });
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
}
