import { inject } from '@angular/core';
import { Router, Routes } from '@angular/router';
import { claimAliasGuard } from './core/guards/claim-alias.guard';
import { editLossInformationCanDeactivate } from './features/claims/edit-loss-information/edit-loss-information.guard';
import { trackerGuard } from './core/guards/tracker.guard';

export const routes: Routes = [
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  // Full-page standalone layouts (own header + sidebar — no Shell wrapper)
  {
    path: 'dashboard',
    // BMPCC-22395: picks the Claims Manager or the (unchanged) handler dashboard by role.
    loadComponent: () =>
      import('./features/dashboard/dashboard-home').then(m => m.DashboardHomeComponent)
  },
  {
    path: 'tasks',
    loadComponent: () =>
      import('./features/tasks/task-manager.component').then(m => m.TaskManagerComponent)
  },
  {
    path: 'administration',
    loadComponent: () =>
      import('./features/administration/administration.component').then(
        m => m.AdministrationComponent
      )
  },
  {
    path: 'administration/mass-events',
    loadComponent: () =>
      import('./features/administration/mass-events/mass-events.component').then(
        m => m.MassEventsComponent
      )
  },
  {
    path: 'claims',
    loadComponent: () =>
      import('./features/claims/claims-list/claims-list.component').then(m => m.ClaimsListComponent)
  },
  {
    path: 'loss-events',
    loadComponent: () =>
      import('./features/loss-events/loss-events-list/loss-events-list.component').then(
        m => m.LossEventsListComponent
      )
  },
  {
    path: 'approvals',
    loadComponent: () =>
      import('./features/approvals/approvals.component').then(m => m.ApprovalsComponent)
  },
  {
    path: 'approvals/claims/:claimId',
    loadComponent: () =>
      import('./features/approvals/rejection-detail/rejection-detail.component').then(
        m => m.RejectionDetailComponent
      )
  },
  // FNOL wizard (own layout shell, no sidebar)
  {
    path: 'fnol',
    loadChildren: () => import('./features/fnol/fnol.routes').then(m => m.FNOL_ROUTES)
  },
  // BMPCC-FNOL-SUMMARY (2026-05-27): placeholder Loss Event Overview — landing
  // page when an FNOL submission produces multiple derived claims.
  {
    path: 'loss-events/:id/overview',
    loadComponent: () =>
      import('./features/loss-events/loss-event-overview/loss-event-overview.component').then(
        m => m.LossEventOverviewComponent
      )
  },
  // Shell layout routes
  {
    path: '',
    loadComponent: () => import('./features/layout/shell/shell').then(m => m.Shell),
    children: [
      {
        path: 'claims/:id',
        redirectTo: 'claims/:id/overview',
        pathMatch: 'full'
      },
      {
        path: 'claims/:id/overview',
        canActivate: [claimAliasGuard],
        loadComponent: () =>
          import('./features/claims/claim-overview/claim-overview.component').then(
            m => m.ClaimOverviewComponent
          )
      },
      {
        path: 'claims/:id/loss-information/edit',
        canActivate: [claimAliasGuard],
        loadComponent: () =>
          import('./features/claims/edit-loss-information/edit-loss-information.component').then(
            m => m.EditLossInformationComponent
          ),
        canDeactivate: [editLossInformationCanDeactivate]
      },
      {
        path: 'claims/:id/sections',
        canActivate: [claimAliasGuard],
        loadComponent: () => import('./features/sections/sections').then(m => m.Sections)
      },
      {
        path: 'claims/:id/policy',
        canActivate: [claimAliasGuard],
        loadComponent: () =>
          import('./features/claims/policy-overview/policy-overview.component').then(
            m => m.PolicyOverviewComponent
          )
      },
      // Stub route — redirects to overview until a dedicated page is built.
      // Parties is another team's MFE in production (wc-cc-party-embedded),
      // so there is no claims-management surface to model it against.
      { path: 'claims/:id/parties', redirectTo: 'claims/:id/overview', pathMatch: 'full' },
      {
        path: 'claims/:id/financial',
        canActivate: [claimAliasGuard],
        loadComponent: () =>
          import('./features/claims/financial-overview/financial-overview.component').then(
            m => m.FinancialOverviewComponent
          )
      },
      // Make Payment is a full page; the DEV banner, old links and the Pay buttons all land here.
      {
        path: 'claims/:id/financial/new-payment',
        canActivate: [claimAliasGuard],
        loadComponent: () =>
          import('./features/claims/make-payment/make-payment-page.component').then(
            m => m.MakePaymentPageComponent
          )
      },
      // BMPCC-22350 Large Loss Heads-Up: a full page like Make payment (long form, draft + submit).
      {
        path: 'claims/:id/heads-up',
        canActivate: [claimAliasGuard],
        loadComponent: () =>
          import('./features/claims/heads-up/heads-up-page.component').then(m => m.HeadsUpPageComponent)
      },
      // "View all notes" is a bottom-sheet dialog now (claim-notes-panel opens it);
      // the component needs dialog data, so rendering it as a page threw NG0201.
      // Old links and typed URLs land on the claim overview instead.
      { path: 'claims/:id/notes', redirectTo: 'claims/:id/overview', pathMatch: 'full' },
      {
        path: 'claims/:id/limits',
        canActivate: [claimAliasGuard],
        loadComponent: () =>
          import('./features/claims/limits-deductibles/limits-deductibles.component').then(
            m => m.LimitsDeductiblesComponent
          )
      },
      {
        path: 'claims/:id/recoveries',
        canActivate: [claimAliasGuard],
        loadComponent: () =>
          import('./features/claims/recoveries/recoveries.component').then(
            m => m.RecoveriesComponent
          )
      },
      {
        path: 'claims/:id/providers',
        canActivate: [claimAliasGuard],
        loadComponent: () =>
          import('./features/claims/provider-management/provider-management.component').then(
            m => m.ProviderManagementComponent
          )
      },
      {
        path: 'claims/:id/risk',
        canActivate: [claimAliasGuard],
        loadComponent: () =>
          import('./features/claims/risk-analysis/risk-analysis.component').then(
            m => m.RiskAnalysisComponent
          )
      },
      {
        path: 'claims/:id/litigation',
        canActivate: [claimAliasGuard],
        loadComponent: () =>
          import('./features/claims/litigation/litigation.component').then(
            m => m.LitigationComponent
          )
      }
    ]
  },
  // Short links for the team: /w opens the workspace, /w/22395 (or
  // /w/BMPCC-22395) opens that ticket in it (2026-12-01).
  { path: 'w', redirectTo: 'workspace', pathMatch: 'full' },
  {
    path: 'w/:key',
    redirectTo: ({ params }) => {
      const raw = String(params['key'] ?? '').toUpperCase();
      const key = /^\d+$/.test(raw) ? `BMPCC-${raw}` : raw;
      return inject(Router).createUrlTree(['/workspace'], { queryParams: { t: key } });
    }
  },
  {
    // Team workspace for BA + design: PI > sprint/epic > ticket > sub-task,
    // prototype versions and proposals (docs/ux/prototype-versions.md).
    path: 'workspace',
    loadComponent: () =>
      import('./features/workspace/workspace-page.component').then(m => m.WorkspacePageComponent)
  },
  {
    path: 'tracker',
    canActivate: [trackerGuard],
    loadChildren: () => import('./features/tracker/tracker.routes').then(m => m.TRACKER_ROUTES)
  },
  {
    path: 'mock/accordion-compare',
    loadComponent: () =>
      import('./features/mock/accordion-compare/accordion-compare.component').then(
        m => m.AccordionCompareComponent
      )
  },
  {
    path: 'mock/vendor-dropdown',
    loadComponent: () =>
      import('./features/mock/vendor-dropdown/vendor-dropdown.component').then(
        m => m.VendorDropdownComponent
      )
  },
  {
    path: 'mock/a1-native',
    loadComponent: () =>
      import('./features/mock/a1-native/a1-native.component').then(m => m.A1NativeComponent)
  },
  { path: '**', redirectTo: 'dashboard' }
];
