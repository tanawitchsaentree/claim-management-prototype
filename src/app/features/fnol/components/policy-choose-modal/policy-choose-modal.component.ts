import { Component, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import {
  NxModalModule,
  NxModalRef,
  NxDialogService,
  NX_MODAL_DATA
} from '@allianz/ng-aquila/modal';
import { NxButtonModule } from '@allianz/ng-aquila/button';
import { NxIconModule } from '@allianz/ng-aquila/icon';
import { NxTableModule } from '@allianz/ng-aquila/table';
import { NxRadioModule } from '@allianz/ng-aquila/radio-button';
import { NxBadgeModule } from '@allianz/ng-aquila/badge';
import { FnolStateService } from '../../../../core/services/fnol-state.service';
import { MockImpactedPoliciesService } from '../../../../core/mock/services/mock-impacted-policies.service';
import { PolicyChoice } from '../../../../core/models';
import { StatusChipComponent } from '../../../../shared/components/status-chip/status-chip.component';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';
import { AppDatePipe } from '../../../../shared/pipes/app-date.pipe';
import { ToastService } from '../../../../shared/components/toast/toast.service';
import {
  FindPolicyModalComponent,
  FindPolicyModalData
} from '../find-policy-modal/find-policy-modal.component';

export interface PolicyChooseModalData {
  rows: PolicyChoice[];
  /** The policy already chosen, or null. */
  selected: string | null;
  isClientFlow: boolean;
}

/** `pick` is null when the handler cancelled; `rows` carries policies found with the search. */
export interface PolicyChooseModalResult {
  pick: string | null;
  rows: PolicyChoice[];
}

/**
 * BMPCC-22665: the policy list is a modal, not a table on the page. The page
 * keeps one strip (chosen policy, or "No policy chosen yet") so Entities &
 * Damages stays the only table. Cancel changes nothing; Choose policy hands
 * the pick back and the chooser applies it (same remove-entities confirm as before).
 * Shell and footer copy find-policy-modal (BLESSED.md § Modal dialog).
 */
@Component({
  selector: 'app-policy-choose-modal',
  standalone: true,
  imports: [
    NxModalModule,
    NxButtonModule,
    NxIconModule,
    NxTableModule,
    NxRadioModule,
    NxBadgeModule,
    StatusChipComponent,
    EmptyStateComponent,
    AppDatePipe
  ],
  templateUrl: './policy-choose-modal.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './policy-choose-modal.component.scss'
})
export class PolicyChooseModalComponent {
  readonly data = inject<PolicyChooseModalData>(NX_MODAL_DATA);
  private readonly modalRef =
    inject<NxModalRef<PolicyChooseModalComponent, PolicyChooseModalResult>>(NxModalRef);
  private readonly dialog = inject(NxDialogService);
  private readonly fnolState = inject(FnolStateService);
  private readonly impactedSvc = inject(MockImpactedPoliciesService);
  private readonly toast = inject(ToastService);

  readonly rows = signal<PolicyChoice[]>(this.data.rows);
  /** The radio the handler is on. Nothing is applied until Choose policy. */
  readonly pick = signal<string | null>(this.data.selected);

  /** Choose policy stays off until the radio is on a policy other than the chosen one. */
  get canChoose(): boolean {
    return !!this.pick() && this.pick() !== this.data.selected;
  }

  async openSearch(): Promise<void> {
    const step = this.fnolState.policyStep!;
    const data: FindPolicyModalData = {
      clientName: this.rows()[0]?.clientName ?? '',
      inList: this.rows().map(r => r.policyNumber)
    };
    const ref = this.dialog.open<FindPolicyModalComponent, FindPolicyModalData, string[]>(
      FindPolicyModalComponent,
      { data, width: '900px', maxWidth: '95vw' }
    );
    const picked = (await firstValueFrom(ref.afterClosed())) ?? [];
    if (!picked.length) return;
    step.added = [...step.added, ...picked];
    const choices = picked
      .map(p =>
        this.impactedSvc.toChoice(
          p,
          'search',
          'Added from policy search. Not checked by the coverage check.'
        )
      )
      .filter((c): c is PolicyChoice => !!c);
    this.rows.update(r => [...r, ...choices]);
    const what = picked.length === 1 ? picked[0] : `${picked.length} policies`;
    this.toast.success(`${what} added to the list`, 'Choose the one that gets the claim.');
  }

  /** Cancel / close: nothing is chosen, but policies found with the search stay in the list. */
  onCancel(): void {
    this.modalRef.close({ pick: null, rows: this.rows() });
  }

  onChoose(): void {
    this.modalRef.close({ pick: this.pick(), rows: this.rows() });
  }
}
