import { Component, computed, inject, ChangeDetectionStrategy } from '@angular/core';
import { AuthService } from '../../core/services/auth';
import { Dashboard } from './dashboard';
import { ManagerDashboardComponent } from './manager/manager-dashboard.component';
import { DashboardA1Component } from './a1/dashboard-a1.component';
import { ThemeService } from '../../core/services/theme.service';

// BMPCC-22395 Scenario 1 + AC5: a Claims Manager lands on their own
// dashboard without navigating; everyone else gets the handler dashboard,
// whose files are untouched by this story.
@Component({
  selector: 'app-dashboard-home',
  standalone: true,
  imports: [Dashboard, DashboardA1Component, ManagerDashboardComponent],
  template: `
    @if (auth.isClaimsManager()) {
      <app-manager-dashboard />
    } @else if (a1Layout()) {
      <app-dashboard-a1 />
    } @else {
      <app-dashboard />
    }
  `,
  changeDetection: ChangeDetectionStrategy.Eager
})
export class DashboardHomeComponent {
  readonly auth = inject(AuthService);
  // A1 compact gets the A1 handler dashboard (a1/dashboard-a1.component.ts).
  private readonly theme = inject(ThemeService).theme;
  readonly a1Layout = computed(() => this.theme() === 'a1-compact');
}
