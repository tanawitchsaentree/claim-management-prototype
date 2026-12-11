import { ChangeDetectionStrategy, Component } from '@angular/core';

/** Set on the deployed main link by scripts/stamp-main.mjs: when it was built and from which commit. */
interface ProtoBuild { commit: string; when: string }
const BUILD = (globalThis as { __PROTO_BUILD__?: ProtoBuild }).__PROTO_BUILD__ ?? null;
import { RouterLink } from '@angular/router';

/**
 * Tells everyone who opens the main prototype link what they are looking at
 * (2026-11-24 review: dev built from this link while it kept changing).
 * Frozen versions carry their own stamp (scripts/version-build.mjs) and the
 * exploration build has its own banner, so this shows on the main build only.
 * 2026-12-11: it also says it is the main link and, on the deployed link, when it was updated and from
 * which commit (scripts/stamp-main.mjs), so a link or a screenshot says which version it is.
 */
@Component({
  selector: 'app-working-copy-stamp',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [RouterLink],
  template: `
    <div class="wcs" role="note">
      <span><strong>Main link, working copy</strong> · changes daily, not a reference for dev@if (build) { · updated {{ build.when }} · {{ build.commit }}}</span>
      <a routerLink="/workspace" target="_blank">Agreed versions ↗</a>
    </div>
  `,
  styleUrl: './working-copy-stamp.component.scss'
})
export class WorkingCopyStampComponent {
  protected readonly build = BUILD;
}
