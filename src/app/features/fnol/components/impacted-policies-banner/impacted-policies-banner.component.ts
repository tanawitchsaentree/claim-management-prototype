import {
  Component,
  EventEmitter,
  Input,
  OnInit,
  Output,
  inject,
  signal,
  ChangeDetectionStrategy
} from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  BehaviorSubject,
  Observable,
  catchError,
  firstValueFrom,
  forkJoin,
  of,
  switchMap
} from 'rxjs';
import { NxMessageModule } from '@allianz/ng-aquila/message';
import { NxDialogService } from '@allianz/ng-aquila/modal';
import { MockImpactedPoliciesService } from '../../../../core/mock/services/mock-impacted-policies.service';
import { MockEntitiesDamagesService } from '../../../../core/mock/services/mock-entities-damages.service';
import { ImpactedPolicy, AddedPolicyEntities } from '../../../../core/models/impacted-policy.model';
import { ToastService } from '../../../../shared/components/toast/toast.service';
import {
  AddPoliciesModalComponent,
  AddPoliciesModalData
} from '../add-policies-modal/add-policies-modal.component';

/**
 * "Other policies may be impacted" — the banner on Entities & damages.
 *
 * Sits above the entity tree because it explains an absence: the entity the
 * handler is looking for may be insured under a sibling policy, which is why it
 * is not in the list below. Renders nothing at all when there is nothing to
 * offer, so it never becomes furniture the handler learns to ignore.
 */
@Component({
  selector: 'app-impacted-policies-banner',
  standalone: true,
  imports: [CommonModule, NxMessageModule],
  templateUrl: './impacted-policies-banner.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './impacted-policies-banner.component.scss'
})
export class ImpactedPoliciesBannerComponent implements OnInit {
  @Input({ required: true }) policyNumber!: string;

  /** Emitted after entities were pulled in — the host must refresh its tree. */
  @Output() policiesAdded = new EventEmitter<AddedPolicyEntities>();

  private readonly impactedSvc = inject(MockImpactedPoliciesService);
  private readonly entitiesSvc = inject(MockEntitiesDamagesService);
  private readonly dialog = inject(NxDialogService);
  private readonly toast = inject(ToastService);

  /** Handler dismissed it for this visit — deliberately not persisted. */
  readonly dismissed = signal(false);

  private readonly refresh$ = new BehaviorSubject<void>(undefined);
  policies$!: Observable<ImpactedPolicy[]>;

  ngOnInit(): void {
    this.policies$ = this.refresh$.pipe(
      switchMap(() =>
        this.impactedSvc
          .getForPolicy(this.policyNumber)
          .pipe(catchError(() => of([] as ImpactedPolicy[])))
      )
    );
  }

  async openModal(policies: ImpactedPolicy[]): Promise<void> {
    const data: AddPoliciesModalData = {
      basePolicyNumber: this.policyNumber,
      baseCoverages: this.impactedSvc.coveragesOf(this.policyNumber),
      policies,
      add: nums => this.addPolicies(nums)
    };
    this.dialog.open<AddPoliciesModalComponent, AddPoliciesModalData, boolean>(
      AddPoliciesModalComponent,
      { data, width: '900px', maxWidth: '95vw' }
    );
  }

  /**
   * Runs inside the open modal. On failure it says nothing itself: the modal
   * shows the error next to the kept selection, which a toast behind a closed
   * modal could not do.
   */
  private async addPolicies(policyNumbers: string[]): Promise<boolean> {
    let counts: number[];
    try {
      if (this.impactedSvc.takeAddFailure()) {
        await new Promise(r => setTimeout(r, 600));
        throw new Error('simulated add failure');
      }
      counts = await firstValueFrom(
        forkJoin(
          policyNumbers.map(p => this.entitiesSvc.addEntitiesFromPolicy(this.policyNumber, p))
        )
      );
    } catch {
      return false;
    }
    const entityCount = counts.reduce((a, b) => a + b, 0);

    // Mark added only after the entities actually landed — a failed pull that
    // still hid the policy from the banner would leave the handler with no
    // route back to it.
    this.impactedSvc.markAdded(this.policyNumber, policyNumbers);
    this.refresh$.next();

    const policyLabel = policyNumbers.length === 1 ? 'policy' : 'policies';
    this.toast.success(
      `${policyNumbers.length} ${policyLabel} added`,
      `${entityCount} entities are now available for selection.`
    );
    this.policiesAdded.emit({ policyNumbers, entityCount });
    return true;
  }

  policyList(policies: ImpactedPolicy[]): string {
    return policies.map(p => p.policyNumber).join(', ');
  }

  entityTotal(policies: ImpactedPolicy[]): number {
    return policies.reduce((sum, p) => sum + p.availableEntityCount, 0);
  }
}
