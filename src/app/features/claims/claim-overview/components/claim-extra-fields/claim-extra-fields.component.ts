import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ClaimOverview } from '../../../../../core/models/claim-overview.model';
import { AppDatePipe } from '../../../../../shared/pipes/app-date.pipe';

/**
 * The four General information fields production's card does not have yet: Broker, Notification date, Client
 * contact, Policy. They sit after Risk status in the last row (ASSUMPTION GI-1), so row 1 and row 2 read like
 * production's and no ticket loses a field. A grid item of the parent's `.co-grid`, like the mass event card.
 */
@Component({
  selector: 'app-claim-extra-fields',
  standalone: true,
  imports: [RouterLink, AppDatePipe],
  templateUrl: './claim-extra-fields.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './claim-extra-fields.component.scss'
})
export class ClaimExtraFieldsComponent {
  @Input({ required: true }) claim!: ClaimOverview;
}
