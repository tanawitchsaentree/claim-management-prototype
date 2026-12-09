import { Component, inject, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { Router } from '@angular/router';
import { NxButtonModule } from '@allianz/ng-aquila/button';
import { FnolStateService } from '../../../../core/services/fnol-state.service';
import { FnolAcknowledgementPanelComponent } from '../../../../shared/components/fnol-acknowledgement-panel/fnol-acknowledgement-panel.component';

// BMPCC-22635: the step after "Submit claim". In production this is the document
// service (AOMS) micro-frontend; here it is the same mock panel as on Claim Overview.
// Screen text never says "AOMS" (docs/ux/bmpcc-22635.md, Checks).
@Component({
  selector: 'app-step-acknowledgement',
  standalone: true,
  imports: [NxButtonModule, FnolAcknowledgementPanelComponent],
  templateUrl: './step-acknowledgement.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './step-acknowledgement.component.scss'
})
export class StepAcknowledgementComponent implements OnInit {
  private readonly router = inject(Router);
  private readonly fnolState = inject(FnolStateService);

  claimIds: string[] = [];

  ngOnInit(): void {
    this.claimIds = this.fnolState.submission?.claimIds ?? [];
    if (!this.claimIds.length) this.router.navigate(['/fnol/search']);
  }

  onGoToClaim(): void {
    if (this.claimIds.length === 1) {
      this.router.navigate(['/claims', this.claimIds[0], 'overview']);
      return;
    }
    const lossEventId = `LE-${this.claimIds[0]?.replace(/^CL-/, '') ?? '2025-001'}`;
    this.router.navigate(['/loss-events', lossEventId, 'overview']);
  }
}
