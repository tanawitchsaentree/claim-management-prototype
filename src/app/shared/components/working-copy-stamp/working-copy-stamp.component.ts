import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

/**
 * Tells everyone who opens the main prototype link what they are looking at
 * (2026-11-24 review: dev built from this link while it kept changing).
 * Frozen versions carry their own stamp (scripts/version-build.mjs) and the
 * exploration build has its own banner, so this shows on the main build only.
 */
@Component({
  selector: 'app-working-copy-stamp',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [RouterLink],
  template: `
    <div class="wcs" role="note">
      <span><strong>Working copy</strong> · changes daily, not a reference for dev</span>
      <a routerLink="/workspace" target="_blank">Agreed versions ↗</a>
    </div>
  `,
  styleUrl: './working-copy-stamp.component.scss'
})
export class WorkingCopyStampComponent {}
