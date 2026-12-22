import { Component, inject, signal, ChangeDetectionStrategy } from '@angular/core';

import { NxModalModule, NxModalRef, NX_MODAL_DATA } from '@allianz/ng-aquila/modal';
import { NxButtonModule } from '@allianz/ng-aquila/button';
import { NxIconModule } from '@allianz/ng-aquila/icon';
import { NxTableModule } from '@allianz/ng-aquila/table';
import { NxCheckboxModule } from '@allianz/ng-aquila/checkbox';
import { NxMessageModule } from '@allianz/ng-aquila/message';
import { StatusChipComponent } from '../../../../shared/components/status-chip/status-chip.component';
import { AppDatePipe } from '../../../../shared/pipes/app-date.pipe';
import { CoverageLine, ImpactedPolicy } from '../../../../core/models/impacted-policy.model';

export interface AddPoliciesModalData {
  basePolicyNumber: string;
  /** Cover on the policy already chosen, the reference for the comparison. */
  baseCoverages: CoverageLine[];
  policies: ImpactedPolicy[];
  /**
   * Does the pulling. Resolves true when the entities landed, false when they
   * did not. The modal stays open while it runs and only closes on true, so a
   * failure is shown where the handler made the choice and the choice is kept.
   */
  add: (policyNumbers: string[]) => Promise<boolean>;
}

/** Entity names shown before "+N more" in the Brings in column. */
const NAME_PREVIEW = 1;

/**
 * Pick which of the impacted policies to pull onto the claim.
 *
 * Closes with true after a successful add, false on Cancel or close.
 */
@Component({
  selector: 'app-add-policies-modal',
  standalone: true,
  imports: [
    NxModalModule,
    NxButtonModule,
    NxIconModule,
    NxTableModule,
    NxCheckboxModule,
    NxMessageModule,
    StatusChipComponent,
    AppDatePipe
  ],
  templateUrl: './add-policies-modal.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './add-policies-modal.component.scss'
})
export class AddPoliciesModalComponent {
  readonly data = inject<AddPoliciesModalData>(NX_MODAL_DATA);
  readonly modalRef = inject<NxModalRef<AddPoliciesModalComponent, boolean>>(NxModalRef);

  private readonly selected = signal<ReadonlySet<string>>(new Set());
  readonly adding = signal(false);
  readonly error = signal(false);

  isSelected(policyNumber: string): boolean {
    return this.selected().has(policyNumber);
  }

  toggle(policyNumber: string): void {
    if (this.adding()) return;
    const next = new Set(this.selected());
    if (next.has(policyNumber)) next.delete(policyNumber);
    else next.add(policyNumber);
    this.selected.set(next);
  }

  get allSelected(): boolean {
    return this.selected().size === this.data.policies.length;
  }

  get someSelected(): boolean {
    return this.selected().size > 0 && !this.allSelected;
  }

  toggleAll(): void {
    if (this.adding()) return;
    this.selected.set(
      this.allSelected ? new Set() : new Set(this.data.policies.map(p => p.policyNumber))
    );
  }

  get selectedCount(): number {
    return this.selected().size;
  }

  /** Entities the handler would gain from the current selection. */
  get selectedEntityCount(): number {
    return this.chosen().reduce((sum, p) => sum + p.availableEntityCount, 0);
  }

  get addLabel(): string {
    if (this.adding()) return 'Adding…';
    const n = this.selectedCount;
    if (n === 0) return 'Add to claim';
    return n === 1 ? 'Add policy' : `Add ${n} policies`;
  }

  entityLabel(n: number): string {
    return `${n} ${n === 1 ? 'entity' : 'entities'}`;
  }

  /** "Warehouse A +5 more": the names decide, the count only sizes. Full list on hover. */
  namePreview(policy: ImpactedPolicy): string {
    const names = policy.entityNames;
    const shown = names.slice(0, NAME_PREVIEW).join(', ');
    const rest = names.length - NAME_PREVIEW;
    return rest > 0 ? `${shown} +${rest} more` : shown;
  }

  money(n: number, currency: string): string {
    return `${n.toLocaleString('en-GB')} ${currency}`;
  }

  /** How one cover line differs from the same cover on the chosen policy. */
  diff(line: CoverageLine): string {
    const base = this.data.baseCoverages.find(c => c.coverage === line.coverage);
    if (!base) return `Not on ${this.data.basePolicyNumber}`;
    const parts: string[] = [];
    if (line.sumInsured !== base.sumInsured) {
      parts.push(`sum insured ${line.sumInsured > base.sumInsured ? 'higher' : 'lower'} by ${this.money(Math.abs(line.sumInsured - base.sumInsured), line.currency)}`);
    }
    if (line.deductible !== base.deductible) {
      parts.push(`deductible ${line.deductible > base.deductible ? 'higher' : 'lower'} by ${this.money(Math.abs(line.deductible - base.deductible), line.currency)}`);
    }
    return parts.length ? parts.join(', ') : `Same as ${this.data.basePolicyNumber}`;
  }

  isNew(line: CoverageLine): boolean {
    return !this.data.baseCoverages.some(c => c.coverage === line.coverage);
  }

  onCancel(): void {
    if (this.adding()) return;
    this.modalRef.close(false);
  }

  async onAdd(): Promise<void> {
    if (this.selectedCount === 0 || this.adding()) return;
    this.adding.set(true);
    this.error.set(false);
    // Display order rather than click order: the success message counts them
    // in the order the handler just read down the table.
    const ok = await this.data.add(this.chosen().map(p => p.policyNumber));
    this.adding.set(false);
    if (ok) this.modalRef.close(true);
    else this.error.set(true);
  }

  private chosen(): ImpactedPolicy[] {
    const set = this.selected();
    return this.data.policies.filter(p => set.has(p.policyNumber));
  }
}
