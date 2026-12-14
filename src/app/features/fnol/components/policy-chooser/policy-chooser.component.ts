import {
  Component,
  OnInit,
  output,
  computed,
  inject,
  signal,
  ChangeDetectionStrategy
} from '@angular/core';
import { LiveAnnouncer } from '@angular/cdk/a11y';
import { firstValueFrom } from 'rxjs';
import { NxButtonModule } from '@allianz/ng-aquila/button';
import { NxIconModule } from '@allianz/ng-aquila/icon';
import { NxMessageModule } from '@allianz/ng-aquila/message';
import { NxTableModule } from '@allianz/ng-aquila/table';
import { NxRadioModule } from '@allianz/ng-aquila/radio-button';
import { NxBadgeModule } from '@allianz/ng-aquila/badge';
import { NxSpinnerModule } from '@allianz/ng-aquila/spinner';
import { NxDialogService } from '@allianz/ng-aquila/modal';
import { FnolStateService } from '../../../../core/services/fnol-state.service';
import { MockImpactedPoliciesService } from '../../../../core/mock/services/mock-impacted-policies.service';
import { PolicyChoice } from '../../../../core/models';
import { StatusChipComponent } from '../../../../shared/components/status-chip/status-chip.component';
import { AppDatePipe } from '../../../../shared/pipes/app-date.pipe';
import { ToastService } from '../../../../shared/components/toast/toast.service';
import {
  ConfirmDialogComponent,
  ConfirmDialogData
} from '../../../../shared/components/confirm-dialog/confirm-dialog.component';
import { PolicySelectionService } from '../../services/policy-selection.service';
import {
  FindPolicyModalComponent,
  FindPolicyModalData
} from '../find-policy-modal/find-policy-modal.component';

/**
 * BMPCC-22665: policy chooser on top of Entities & Damages (Jira: the selection is on that page, not its own step). One table of the searched policy, the
 * policies the coverage check suggests, and any found with policy search;
 * the handler chooses ONE policy and exactly one claim is created on it (Jira
 * rewrite of 2026-12: it used to be one claim per ticked policy). Decisions
 * are recorded in public/tickets/bmpcc-22665.json and in the code they shape.
 */
@Component({
  selector: 'app-policy-chooser',
  standalone: true,
  imports: [
    NxButtonModule,
    NxIconModule,
    NxMessageModule,
    NxTableModule,
    NxRadioModule,
    NxBadgeModule,
    NxSpinnerModule,
    StatusChipComponent,
    AppDatePipe
  ],
  templateUrl: './policy-chooser.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './policy-chooser.component.scss'
})
export class PolicyChooserComponent implements OnInit {
  private readonly fnolState = inject(FnolStateService);
  private readonly impactedSvc = inject(MockImpactedPoliciesService);
  private readonly selectionSvc = inject(PolicySelectionService);
  private readonly dialog = inject(NxDialogService);
  private readonly toast = inject(ToastService);
  private readonly live = inject(LiveAnnouncer);

  readonly loading = signal(true);
  readonly error = signal(false);
  readonly saving = signal(false);
  readonly rows = signal<PolicyChoice[]>([]);
  /** The one chosen policy number, or null until the handler chooses. */
  readonly selected = signal<string | null>(null);
  readonly showNoneError = signal(false);
  /** Emits the policy number once a choice is applied. */
  readonly chosen = output<string>();
  /** Entities & Damages calls this when Next is pressed with nothing chosen. */
  flagNoneChosen(): void {
    this.showNoneError.set(true);
    this.live.announce('Select a policy to continue.', 'assertive');
  }

  readonly selectedRow = computed(
    () => this.rows().find(r => r.policyNumber === this.selected()) ?? null
  );

  /** Client flow: the handler started from the client, no policy was searched. */
  get isClientFlow(): boolean {
    return this.fnolState.policyStep?.flow === 'client';
  }

  get searchedNumber(): string {
    return this.fnolState.policyStep?.searched.policyNumber ?? '';
  }

  ngOnInit(): void {
    if (!this.fnolState.policyStep) {
      return;
    }
    void this.load();
  }

  async load(): Promise<void> {
    const step = this.fnolState.policyStep!;
    this.loading.set(true);
    this.error.set(false);
    const searched = this.impactedSvc.toChoice(step.searched.policyNumber, 'searched');
    const added = step.added
      .map(p =>
        this.impactedSvc.toChoice(
          p,
          'search',
          'Added from policy search. Not checked by the coverage check.'
        )
      )
      .filter((c): c is PolicyChoice => !!c);
    try {
      const suggested = await firstValueFrom(
        this.impactedSvc.getSuggestions(step.searched.policyNumber)
      );
      this.rows.set([...(searched ? [searched] : []), ...suggested, ...added]);
      // DESIGN DECISION IMP-2 (changed): nothing starts chosen. Jira AC02: the
      // claim cannot be submitted until the handler chooses a policy, so the
      // handler reads each policy and why it was suggested first. A choice
      // already confirmed (handler came back with Back) stays chosen.
      this.selected.set(step.selection?.[0] ?? null);
    } catch {
      this.rows.set(searched ? [searched] : []);
      this.selected.set(null);
      this.error.set(true);
      this.live.announce("We couldn't check the client's other policies.", 'assertive');
    } finally {
      this.loading.set(false);
    }
  }

  isSelected(p: string): boolean {
    return this.selected() === p;
  }

  /** Applies the choice at once: Entities & Damages below reloads for this policy. */
  async choose(p: string): Promise<void> {
    const before = this.selected();
    if (p === before) return;
    this.showNoneError.set(false);
    // AC-02: changing the policy takes the entities already chosen for the old one off the page. Say so first.
    const lost = await this.selectionSvc.entitiesLostBy([p]);
    if (lost.length && !(await this.confirmRemoval(this.lostSentence(lost)))) {
      this.selected.set(null);
      await Promise.resolve();
      this.selected.set(before);
      return;
    }
    this.selected.set(p);
    await this.selectionSvc.applySelection([p]);
    this.live.announce(`${p} chosen. Entities and damages now list this policy.`);
    if (!(p === this.searchedNumber && !this.isClientFlow)) {
      this.toast.success(`${p} selected`, 'Entities & Damages now lists the entities of this policy.');
    }
    this.chosen.emit(p);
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

  /** Error state: carry on as a normal FNOL on the searched policy. */
  async continueSearchedOnly(): Promise<void> {
    await this.choose(this.searchedNumber);
  }

  private lostSentence(lost: { policyNumber: string; names: string[] }[]): string {
    const n = lost.reduce((sum, l) => sum + l.names.length, 0);
    const parts = lost.map(l => `${l.policyNumber}: ${l.names.join(', ')}`).join('; ');
    return `${n === 1 ? 'The entity' : `The ${n} entities`} you chose on Entities & Damages will be removed (${parts}).`;
  }

  /** Back to the searched policy only, but entities were chosen: same remove confirm as Entities & Damages (entity-dialogs.ts confirmRemove). */
  private async confirmRemoval(lostText: string): Promise<boolean> {
    const data: ConfirmDialogData = {
      title: 'Remove the chosen entities?',
      message: lostText,
      confirmLabel: 'Remove',
      cancelLabel: 'Keep my choice',
      confirmDanger: true
    };
    const ref = this.dialog.open(ConfirmDialogComponent, {
      data,
      width: '440px',
      maxWidth: '92vw'
    });
    return !!(await firstValueFrom(ref.afterClosed()));
  }
}
