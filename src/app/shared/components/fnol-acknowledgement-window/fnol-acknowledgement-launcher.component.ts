import { Component, inject, input, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { NxDialogService } from '@allianz/ng-aquila/modal';
import { MockStateService } from '../../../core/mock/state/mock-state.service';
import { FnolAcknowledgementPanelComponent } from '../fnol-acknowledgement-panel/fnol-acknowledgement-panel.component';
import { FnolAcknowledgementWindowComponent, FnolAckWindowData } from './fnol-acknowledgement-window.component';

// BMPCC-22635: sits on the FNOL Summary after Submit. Opens the full-screen
// window once (only while no letter was started for these claims, so Browser
// Back to the Summary does not pop it again) and keeps the panels on the page
// so the handler can reach them after closing the window.
@Component({
  selector: 'app-fnol-acknowledgement-launcher',
  standalone: true,
  imports: [FnolAcknowledgementPanelComponent],
  template: `
    @for (id of claimIds(); track id) {
      <app-fnol-acknowledgement-panel [claimId]="id" [showClaimId]="claimIds().length > 1" />
    }
  `,
  changeDetection: ChangeDetectionStrategy.Eager
})
export class FnolAcknowledgementLauncherComponent implements OnInit {
  private readonly dialogSvc = inject(NxDialogService);
  private readonly stateSvc = inject(MockStateService);

  readonly claimIds = input.required<string[]>();
  /** False right after a real Submit: the Summary opens the window itself then. */
  readonly autoOpen = input(true);

  ngOnInit(): void {
    if (!this.autoOpen()) return;
    const overviews = this.stateSvc.state().overviews;
    if (this.claimIds().length && this.claimIds().every(id => !overviews[id]?.fnolAck)) this.openWindow();
  }

  openWindow(): void {
    openFnolAckWindow(this.dialogSvc, this.claimIds());
  }
}

/** Opens the full-screen window (the document service MFE in production). */
export function openFnolAckWindow(dialogSvc: NxDialogService, claimIds: string[]): void {
  if (!claimIds.length) return;
  dialogSvc.open<FnolAcknowledgementWindowComponent, FnolAckWindowData>(FnolAcknowledgementWindowComponent, {
    data: { claimIds },
    fullscreen: true
  });
}
