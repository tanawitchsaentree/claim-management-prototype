import { ChangeDetectionStrategy, Component, output } from '@angular/core';

/** "How versions work": the rules in plain words, for anyone opening the workspace. */
@Component({
  selector: 'app-ws-guide',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <section class="wg" aria-labelledby="wg-h">
      <div class="wg-head">
        <h2 id="wg-h" class="wg-h2">How prototype versions work</h2>
        <button type="button" class="wg-close" (click)="closed.emit()" aria-label="Close the guide">✕</button>
      </div>
      <ol class="wg-steps">
        <li><strong>Working copy</strong> is the prototype as it is today. It changes every day. Never hand it to dev as the reference.</li>
        <li><strong>Save a version</strong> (like Figma version history) when a ticket is ready to show: it gets its own link that never changes (v1, v2, …).</li>
        <li><strong>Presented</strong> = shown to stakeholders. <strong>Final</strong> = agreed by the BA, dev builds this one. Older ones become <strong>Superseded</strong>, they stay readable.</li>
        <li><strong>Comments and new ideas</strong> become proposals (like a branch waiting to merge). They are tried on the Ideas link only. Take it: it goes into the next version. Not take it: it is kept with the reason.</li>
        <li><strong>A closed ticket that has to change</strong> gets a new Jira ticket and its own v1.</li>
      </ol>
      <p class="wg-note">
        Every request button copies a ready text: paste it into the Jira ticket, so the decision is written where the team works.
        The designer then records it (scripts/proto-version.mjs) and this page shows it after the next sync.
      </p>
    </section>
  `,
  styleUrl: './ws-guide.component.scss'
})
export class WsGuideComponent {
  readonly closed = output<void>();
}
