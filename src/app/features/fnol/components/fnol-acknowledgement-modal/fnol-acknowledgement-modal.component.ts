import { Component, inject, ChangeDetectionStrategy } from '@angular/core';
import { NxModalRef, NX_MODAL_DATA } from '@allianz/ng-aquila/modal';
import { NxButtonModule } from '@allianz/ng-aquila/button';
import { FnolAcknowledgementPanelComponent } from '../../../../shared/components/fnol-acknowledgement-panel/fnol-acknowledgement-panel.component';

export interface FnolAcknowledgementModalData {
  claimIds: string[];
}

// BMPCC-22635: the full modal after "Submit claim" (was a page of its own at
// /fnol/acknowledgement). In production this is the document service (AOMS)
// micro-frontend; here it is the same mock panel as on Claim Overview.
// Screen text never says "AOMS" (docs/ux/bmpcc-22635.md, Checks).
// Shape copied from convert-skeleton-modal (bottom-sheet layout).
@Component({
  selector: 'app-fnol-acknowledgement-modal',
  standalone: true,
  imports: [NxButtonModule, FnolAcknowledgementPanelComponent],
  templateUrl: './fnol-acknowledgement-modal.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './fnol-acknowledgement-modal.component.scss'
})
export class FnolAcknowledgementModalComponent {
  readonly data = inject<FnolAcknowledgementModalData>(NX_MODAL_DATA);
  private readonly modalRef = inject<NxModalRef<FnolAcknowledgementModalComponent>>(NxModalRef);

  get claimIds(): string[] {
    return this.data.claimIds;
  }

  /** The X: back to the Summary, as before the acknowledgement was a modal. */
  onClose(): void {
    this.modalRef.close();
  }

  /** "Go to claim": the one exit that moves on. */
  onGoToClaim(): void {
    this.modalRef.close('claim');
  }
}
