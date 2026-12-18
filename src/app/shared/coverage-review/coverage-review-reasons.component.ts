import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { NxMessageModule } from '@allianz/ng-aquila/message';
import { NxIconModule } from '@allianz/ng-aquila/icon';
import { CoverageReviewAssessment } from './coverage-review';

/** BMPCC-24751 AC01 to AC09: the result and its reasons, full or compact. */
@Component({
  selector: 'app-coverage-review-reasons',
  standalone: true,
  imports: [NxMessageModule, NxIconModule],
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: './coverage-review-reasons.component.html',
  styleUrl: './coverage-review-reasons.component.scss'
})
export class CoverageReviewReasonsComponent {
  readonly assessment = input.required<CoverageReviewAssessment>();
  readonly compact = input(false);

  /** More than this many reasons fold behind "Show all" (AC08). */
  protected readonly foldAfter = 3;
  protected readonly expanded = signal(false);

  protected readonly enhanced = computed(() => this.assessment().result === 'Enhanced Review');
  protected readonly visible = computed(() => {
    const all = this.assessment().reasons;
    return this.expanded() || all.length <= this.foldAfter ? all : all.slice(0, this.foldAfter);
  });
  protected readonly hidden = computed(
    () => this.assessment().reasons.length - this.visible().length
  );

  protected toggle(): void {
    this.expanded.update(v => !v);
  }
}
