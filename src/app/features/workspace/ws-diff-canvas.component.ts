import { ChangeDetectionStrategy, Component, ElementRef, computed, effect, input, signal, viewChild } from '@angular/core';

/**
 * Picture B with every pixel that differs from picture A painted red, so a
 * BA sees where the screen changed without reading code. Drawn in the
 * browser (both images come from the same site).
 */
@Component({
  selector: 'app-ws-diff-canvas',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <canvas #c class="dc" [attr.aria-label]="'Differences: ' + changed() + ' percent of the screen changed'"></canvas>
    <p class="dc-note">{{ note() }}</p>
  `,
  styles: [
    '.dc{display:block;width:100%;height:auto;border:1px solid var(--ws-border);border-radius:var(--ws-radius)}',
    '.dc-note{margin:var(--space-xs) 0 0;color:var(--ws-muted);font-size:var(--ws-fs-xs)}'
  ]
})
export class WsDiffCanvasComponent {
  readonly a = input.required<string>();
  readonly b = input.required<string>();
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('c');
  readonly changed = signal<number | null>(null);
  readonly note = computed(() => {
    const c = this.changed();
    if (c === null) return 'Comparing…';
    if (c === 0) return 'No visible change';
    return (c < 0.1 ? 'Less than 0.1%' : c + '%') + ' of the screen changed (red)';
  });

  constructor() {
    effect(() => {
      const [a, b, el] = [this.a(), this.b(), this.canvas().nativeElement];
      Promise.all([load(a), load(b)]).then(([ia, ib]) => this.draw(el, ia, ib));
    });
  }

  private draw(el: HTMLCanvasElement, ia: HTMLImageElement, ib: HTMLImageElement): void {
    const w = Math.min(ia.naturalWidth, ib.naturalWidth);
    const h = Math.max(ia.naturalHeight, ib.naturalHeight);
    el.width = ib.naturalWidth;
    el.height = ib.naturalHeight;
    const ctx = el.getContext('2d')!;
    const off = document.createElement('canvas');
    off.width = w;
    off.height = h;
    const octx = off.getContext('2d')!;
    octx.drawImage(ia, 0, 0);
    const da = octx.getImageData(0, 0, w, h).data;
    ctx.drawImage(ib, 0, 0);
    const db = ctx.getImageData(0, 0, w, h).data;
    // Count changed pixels, but paint whole CELL x CELL squares in see-through
    // red over the new picture: painting each pixel solid red erased the text,
    // so a BA could see that something moved but not what (11-12-2026).
    const cols = Math.ceil(w / CELL);
    const hit = new Uint8Array(cols * Math.ceil(h / CELL));
    let diff = 0;
    for (let i = 0, p = 0; i < db.length; i += 4, p++) {
      const d = Math.abs(db[i] - da[i]) + Math.abs(db[i + 1] - da[i + 1]) + Math.abs(db[i + 2] - da[i + 2]);
      if (d > 48) {
        diff++;
        hit[Math.floor(p / w / CELL) * cols + Math.floor((p % w) / CELL)] = 1;
      }
    }
    ctx.fillStyle = 'rgba(230, 30, 40, 0.28)';
    hit.forEach((on, c) => on && ctx.fillRect((c % cols) * CELL, Math.floor(c / cols) * CELL, CELL, CELL));
    this.changed.set(diff === 0 ? 0 : Math.max(0.01, Math.round((diff / (w * h)) * 1000) / 10));
  }
}

/** Size of the red squares, in screenshot pixels. */
const CELL = 12;

function load(src: string): Promise<HTMLImageElement> {
  return new Promise((ok, fail) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = fail;
    i.src = src;
  });
}
