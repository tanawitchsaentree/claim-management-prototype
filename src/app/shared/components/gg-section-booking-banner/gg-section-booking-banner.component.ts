import { Component, computed, inject, input, signal, ChangeDetectionStrategy } from '@angular/core';
import { NxMessageModule } from '@allianz/ng-aquila/message';
import { NxButtonModule } from '@allianz/ng-aquila/button';
import { NxIconModule } from '@allianz/ng-aquila/icon';
import { MockStateService } from '../../../core/mock/state/mock-state.service';
import { MockBookingService } from '../../../core/mock/services/mock-booking.service';
import {
  GgSectionBooking,
  sectionCanRetry,
  sectionWithFinance
} from '../../../core/models/gg-section-booking.model';

interface SectionRow {
  booking: GgSectionBooking;
  name: string;
  reason: string;
  code: string;
  status: string;
  canRetry: boolean;
  retrying: boolean;
}

interface SectionBanner {
  context: 'error' | 'info';
  title: string;
  body: string;
  rows: SectionRow[];
  canRetryAll: boolean;
}

// Short tag on the right of the row. First failure says nothing: the Retry link is enough.
function shortStatus(b: GgSectionBooking): string {
  if (b.status === 'retrying') return 'Retrying…';
  if (sectionWithFinance(b)) return 'With Finance';
  if ((b.retryFailures ?? 0) === 1) return 'Retried once';
  return '';
}

// "BKG-5310 Section event rejected: section currency USD ..." -> the human
// reason first ("Section currency USD ..."), the code kept as a quiet reference.
function splitGg(msg: string): { reason: string; code: string } {
  const m = /^([A-Z]+-\d+)\s+(.*)$/.exec(msg.trim());
  if (!m) return { reason: msg, code: '' };
  const after = m[2].replace(/^[^:]*rejected:\s*/i, '');
  return { reason: after.charAt(0).toUpperCase() + after.slice(1), code: m[1] };
}

function sectionsWord(n: number): string {
  return n === 1 ? '1 section' : `${n} sections`;
}

// One section: say its name. Several: count them.
function subject(rows: SectionRow[]): string {
  return rows.length === 1 ? rows[0].name : sectionsWord(rows.length);
}

// Same wording rules as the claim-level banner (gg-claim-registration.model.ts),
// counted over all failed sections so there is only ever one banner.
function bannerFor(rows: SectionRow[]): SectionBanner {
  const failed = rows.filter(r => !r.retrying);
  const canRetryAll = rows.some(r => r.canRetry);
  if (!failed.length) {
    return {
      context: 'info',
      title: `Retrying ${subject(rows)} in Global Genius.`,
      body: "We'll tell you how it went.",
      rows,
      canRetryAll: false
    };
  }
  const allWithFinance = failed.every(r => sectionWithFinance(r.booking));
  const title = allWithFinance
    ? `${subject(failed)} still not booked in Global Genius: now with Finance.`
    : `${subject(failed)} couldn't be booked in Global Genius.`;
  const body = `Payments and reserves on ${failed.length === 1 ? 'it' : 'them'} are not in the books yet.`;
  return { context: 'error', title, body, rows, canRetryAll };
}

// BMPCC-22661: failed section bookings on Claim Overview, all in ONE
// nx-message (title counts them, one row per section). Sits right under the
// claim-level GG banner and uses the same nx-message layout and "Retry" link,
// so "something is wrong in Global Genius" always looks the same on this page.
// Reads the claim's live state (not the page's view model) so a retry in
// flight survives the Claim Overview reload. See DESIGN DECISION GG-SEC-1 in
// gg-section-booking.model.ts.
@Component({
  selector: 'app-gg-section-booking-banner',
  standalone: true,
  imports: [NxMessageModule, NxButtonModule, NxIconModule],
  templateUrl: './gg-section-booking-banner.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './gg-section-booking-banner.component.scss'
})
export class GgSectionBookingBannerComponent {
  private readonly stateSvc = inject(MockStateService);
  private readonly booking = inject(MockBookingService);

  readonly claimId = input.required<string>();

  private readonly claim = computed(() => this.stateSvc.state().overviews[this.claimId()]);

  readonly banner = computed<SectionBanner | null>(() => {
    const claim = this.claim();
    // Hidden while the claim itself is not (yet) in GG: section events follow it.
    const reg = claim?.ggRegistration;
    if (!claim || (reg && reg !== 'registered')) return null;
    const sections = this.stateSvc.state().sections;
    const rows = (claim.ggSectionBookings ?? [])
      .filter(b => b.status !== 'booked')
      .map(b => ({
        booking: b,
        name: sections.find(s => s.id === b.sectionId)?.name ?? b.sectionId,
        ...splitGg(b.failureMessage ?? ''),
        status: shortStatus(b),
        canRetry: sectionCanRetry(b),
        retrying: b.status === 'retrying'
      }));
    return rows.length ? bannerFor(rows) : null;
  });

  readonly open = signal(false);

  toggle(): void {
    this.open.update(v => !v);
  }

  retryAll(): void {
    for (const r of this.banner()?.rows ?? []) {
      if (r.canRetry) this.retry(r.booking.sectionId);
    }
  }

  retry(sectionId: string): void {
    this.booking.sendSectionAgain(this.claimId(), sectionId);
  }
}
