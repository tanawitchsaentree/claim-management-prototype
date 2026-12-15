import { inject, Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { NxDialogService } from '@allianz/ng-aquila/modal';
import { firstValueFrom } from 'rxjs';

/**
 * BMPCC-22635: after Submit, open the acknowledgement as a full modal over the
 * Summary. The X closes it and the handler is back on the Summary (now showing what
 * was sent, with its own Go to claim); only "Go to claim" in the modal moves on, to
 * the claim, or to the Loss Event when several claims were opened.
 */
@Injectable({ providedIn: 'root' })
export class FnolAcknowledgementModalService {
  private readonly dialog = inject(NxDialogService);
  private readonly router = inject(Router);

  async openThenGo(claimIds: string[]): Promise<void> {
    const { FnolAcknowledgementModalComponent } =
      await import('./fnol-acknowledgement-modal.component');
    const ref = this.dialog.open(FnolAcknowledgementModalComponent, {
      data: { claimIds },
      panelClass: 'bottom-sheet-modal-panel',
      showCloseIcon: false,
      disableClose: true
    });
    const result = await firstValueFrom(ref.afterClosed());
    if (result === 'claim') this.goToClaim(claimIds);
  }

  goToClaim(claimIds: string[]): void {
    if (claimIds.length === 1) {
      this.router.navigate(['/claims', claimIds[0], 'overview']);
      return;
    }
    const lossEventId = `LE-${claimIds[0]?.replace(/^CL-/, '') ?? '2025-001'}`;
    this.router.navigate(['/loss-events', lossEventId, 'overview']);
  }
}
