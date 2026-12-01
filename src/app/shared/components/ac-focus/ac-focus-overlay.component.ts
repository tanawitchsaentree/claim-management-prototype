import { ChangeDetectionStrategy, Component, HostListener, inject } from '@angular/core';
import { AcFocusService } from '../../../core/services/ac-focus.service';

/**
 * Draws the AC focus (see AcFocusService): the rest of the page dims and a
 * ring frames the part of the UI the AC is about. Click-through, like the
 * tour's highlight ring (tour-step-renderer.component.scss), so nothing on the
 * page is blocked. Esc or any click clears it; it also fades by itself.
 */
@Component({
  selector: 'app-ac-focus-overlay',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    @if (focus.rect(); as r) {
      <div
        class="acf-ring"
        aria-hidden="true"
        [style.top.px]="r.top - 6"
        [style.left.px]="r.left - 6"
        [style.width.px]="r.width + 12"
        [style.height.px]="r.height + 12"
      ></div>
    }
  `,
  styleUrl: './ac-focus-overlay.component.scss'
})
export class AcFocusOverlayComponent {
  readonly focus = inject(AcFocusService);

  @HostListener('document:keydown.escape')
  @HostListener('document:pointerdown')
  clear(): void {
    if (this.focus.rect()) this.focus.clear();
  }
}
