import { Component, inject, ChangeDetectionStrategy } from '@angular/core';
import { NxModalModule, NxModalRef, NX_MODAL_DATA } from '@allianz/ng-aquila/modal';
import { NxButtonModule } from '@allianz/ng-aquila/button';
import { NxIconModule } from '@allianz/ng-aquila/icon';
import { FnolAcknowledgementPanelComponent } from '../fnol-acknowledgement-panel/fnol-acknowledgement-panel.component';

export interface FnolAckWindowData {
  claimIds: string[];
}

// BMPCC-22635: full-screen window that opens after Submit on the FNOL Summary.
// In production this is the document service (AOMS) micro-frontend; here it is
// the same mock panel as on Claim Overview, so both places behave the same.
// Screen text never says "AOMS" (docs/ux/bmpcc-22635.md, Checks).
@Component({
  selector: 'app-fnol-acknowledgement-window',
  standalone: true,
  imports: [NxModalModule, NxButtonModule, NxIconModule, FnolAcknowledgementPanelComponent],
  templateUrl: './fnol-acknowledgement-window.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './fnol-acknowledgement-window.component.scss'
})
export class FnolAcknowledgementWindowComponent {
  readonly data = inject<FnolAckWindowData>(NX_MODAL_DATA);
  private readonly modalRef = inject<NxModalRef<FnolAcknowledgementWindowComponent>>(NxModalRef);

  close(): void {
    this.modalRef.close();
  }
}
