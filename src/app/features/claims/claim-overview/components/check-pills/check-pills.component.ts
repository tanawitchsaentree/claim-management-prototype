import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, inject } from '@angular/core';
import { ClaimOverview, FileRestriction } from '../../../../../core/models/claim-overview.model';
import { NamedThirdParty } from '../../../../../core/models/section.model';
import { StatusChipComponent } from '../../../../../shared/components/status-chip/status-chip.component';
import { CheckConceptService } from './check-concept.service';
import { OverviewConceptService } from '../../overview-concept.service';
import { FileRestrictionCardComponent } from '../file-restriction-card/file-restriction-card.component';
import {
  RecoveryPotentialCardComponent,
  RecoveryPotentialUpdated
} from '../recovery-potential-card/recovery-potential-card.component';
import {
  TradeSanctionsCardComponent,
  TradeSanctionsUpdated
} from '../trade-sanctions-card/trade-sanctions-card.component';

interface Pill {
  key: 'ts' | 'rp' | 'fr';
  name: string;
  answered: boolean;
  status: string;
  expanded: boolean;
}

/**
 * Check cards, three concepts (Figma "Check cards: three concepts", Concept C, 2026-12-14).
 * Trade sanctions, Recovery potential and File restriction collapse to one row
 * of slim pills: name, status, Review (not answered) or Change (answered).
 * A pill opens the existing full card below the row; the cards keep all
 * their own form logic. Parent keeps the expanded flags and the save handlers.
 */
@Component({
  selector: 'app-check-pills',
  standalone: true,
  imports: [
    NgTemplateOutlet,
    StatusChipComponent,
    TradeSanctionsCardComponent,
    RecoveryPotentialCardComponent,
    FileRestrictionCardComponent
  ],
  templateUrl: './check-pills.component.html',
  styleUrl: './check-pills.component.scss',
  changeDetection: ChangeDetectionStrategy.Eager
})
export class CheckPillsComponent {
  // Dev-only compare of the concepts: A tiles, B strip, C pills, D stacked list.
  // Picked from Loom's This page (claim-loom-tools.ts), not from a switch on the page.
  // ASSUMPTION [D-1]: Concept D was asked for without a written brief. Built as
  // one stacked list (one row per check, name left, chip, action right) because
  // it is the one layout A, B and C do not cover. Change here if the design differs.
  readonly variant = inject(CheckConceptService).variant;
  private readonly overview = inject(OverviewConceptService);

  @Input({ required: true }) claim!: ClaimOverview;
  @Input() namedThirdParties: NamedThirdParty[] = [];
  @Input() tsExpanded = false;
  @Input() rpExpanded = false;
  @Input() frExpanded = false;
  @Output() tsToggled = new EventEmitter<void>();
  @Output() rpToggled = new EventEmitter<void>();
  @Output() frToggled = new EventEmitter<void>();
  @Output() tsUpdated = new EventEmitter<TradeSanctionsUpdated>();
  @Output() rpUpdated = new EventEmitter<RecoveryPotentialUpdated>();
  @Output() frChanged = new EventEmitter<FileRestriction>();

  get pills(): Pill[] {
    const ts = this.claim.tradeSanctions?.exposure;
    const rp = this.claim.recoveryPotential;
    const restricted = !!this.claim.restriction?.isRestricted;
    return [
      {
        key: 'ts',
        name: 'Trade sanctions',
        answered: !!ts,
        status: ts === 'yes' ? 'Exposure' : ts === 'no' ? 'No exposure' : 'Not answered',
        expanded: this.tsExpanded
      },
      {
        key: 'rp',
        name: 'Recovery potential',
        answered: !!rp,
        status: rp === 'yes' ? 'Recovery' : rp === 'no' ? 'No recovery' : 'Not answered',
        expanded: this.rpExpanded
      },
      {
        key: 'fr',
        name: 'File restriction',
        answered: restricted,
        status: restricted ? 'Restricted' : 'Not restricted',
        expanded: this.frExpanded
      }
    ];
  }

  /** Overview concept 2: Recovery potential and File restriction live in the General Information menu, so only Trade sanctions is a row. */
  get shown(): Pill[] {
    return this.overview.variant() === 'b' ? this.pills.filter((p) => p.key === 'ts') : this.pills;
  }

  /** Their cards still open here, under the rows, when the menu asks for them. */
  get hiddenOpen(): Pill[] {
    return this.overview.variant() === 'b' ? this.pills.filter((p) => p.key !== 'ts' && p.expanded) : [];
  }

  toggle(key: Pill['key']): void {
    if (key === 'ts') this.tsToggled.emit();
    else if (key === 'rp') this.rpToggled.emit();
    else this.frToggled.emit();
  }
}
