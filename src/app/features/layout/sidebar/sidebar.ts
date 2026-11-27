import { Component, computed, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, NavigationEnd } from '@angular/router';
import { NxIconModule } from '@allianz/ng-aquila/icon';
import { NxButtonModule } from '@allianz/ng-aquila/button';

import { filter, map, startWith } from 'rxjs/operators';
import { toSignal } from '@angular/core/rxjs-interop';

interface NavItem {
  label: string;
  icon: string;
  path: string;
  exact?: boolean;
  queryParams?: Record<string, string>;
}

interface NavGroup {
  label: string;
  icon: string;
  groupKey: string;
  children: NavItem[];
}

type NavEntry = NavItem | NavGroup;

function isGroup(e: NavEntry): e is NavGroup {
  return 'children' in e;
}

// audit-exempt: side menu items (navigation config), not lookup data.
const GLOBAL_NAV: NavItem[] = [
  { label: 'Dashboard', icon: 'home', path: '/dashboard', exact: true },
  { label: 'New Claim', icon: 'plus-circle', path: '/fnol', exact: true }
];

// Icons match production: each MFE's navigation.json as loaded by the Commercial
// shell (foundation-helm preprod shell-config sidebar[], checked 2026-11-27).
// audit-exempt: claim side menu items (navigation config), not lookup data.
const CLAIM_NAV_TEMPLATE: NavEntry[] = [
  { label: 'Claim overview', icon: 'product-stock-data-graph', path: 'overview' },
  { label: 'Policy overview', icon: 'file-text', path: 'policy' },
  { label: 'Sections', icon: 'card-o', path: 'sections' },
  { label: 'Parties', icon: 'users-o', path: 'parties' },
  {
    label: 'Financial',
    icon: 'product-share-graph-arrow-up',
    groupKey: 'financial',
    children: [
      {
        label: 'Financial Overview',
        icon: '',
        path: 'financial',
        queryParams: { view: 'overview' }
      },
      { label: 'Payments', icon: '', path: 'financial', queryParams: { view: 'payments' } },
      { label: 'Reserves', icon: '', path: 'financial', queryParams: { view: 'reserves' } },
      {
        label: 'Recovery bookings',
        icon: '',
        path: 'financial',
        queryParams: { view: 'recovery' }
      }
    ]
  },
  { label: 'Limits and Deductibles', icon: 'product-shield-money', path: 'limits' },
  { label: 'Recoveries', icon: 'undo', path: 'recoveries' },
  { label: 'Provider management', icon: 'file-arrow', path: 'providers' },
  { label: 'Risk analysis and investigation', icon: 'exclamation-triangle-o', path: 'risk' },
  { label: 'Litigation', icon: 'policy-processing-03', path: 'litigation' }
];

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, NxIconModule, NxButtonModule],
  templateUrl: './sidebar.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './sidebar.scss'
})
export class Sidebar {
  private readonly router = inject(Router);

  collapsed = false;
  readonly expandedGroups = signal<Set<string>>(new Set());
  readonly collapsedGroups = signal<Set<string>>(new Set());

  private readonly fullUrl$ = this.router.events.pipe(
    filter(e => e instanceof NavigationEnd),
    map(e => (e as NavigationEnd).urlAfterRedirects),
    startWith(this.router.url)
  );
  private readonly fullUrlSignal = toSignal(this.fullUrl$, { initialValue: this.router.url });

  // path only, no query string
  readonly pathSignal = computed(() => this.fullUrlSignal().split('?')[0]);

  readonly claimId = computed(() => {
    const match = this.pathSignal().match(/^\/claims\/([^/]+)/);
    return match ? match[1] : null;
  });

  readonly isClaimRoute = computed(() => {
    const id = this.claimId();
    return !!id && id !== 'new';
  });

  readonly globalNav = GLOBAL_NAV;
  readonly isGroup = isGroup;

  readonly claimNavItems = computed<NavEntry[]>(() => {
    const id = this.claimId();
    if (!id) return [];
    return CLAIM_NAV_TEMPLATE.map(entry => {
      if (isGroup(entry)) {
        return {
          ...entry,
          children: entry.children.map(c => ({ ...c, path: `/claims/${id}/${c.path}` }))
        } as NavGroup;
      }
      return { ...entry, path: `/claims/${id}/${(entry as NavItem).path}` } as NavItem;
    });
  });

  isGroupExpanded(key: string): boolean {
    if (this.collapsedGroups().has(key)) return false;
    if (this.expandedGroups().has(key)) return true;
    if (key === 'financial' && this.pathSignal().includes('/financial')) return true;
    return false;
  }

  // Was hardcoded to '/financial' — harmless today (Financial is the only
  // NavGroup that exists), but meant every future group would show as
  // active whenever the path contained '/financial', not its own path.
  // Lint's unused-param flag on `group` surfaced that groupKey was never
  // actually read.
  isGroupActive(group: NavGroup): boolean {
    return this.pathSignal().includes('/' + group.groupKey);
  }

  isChildActive(child: NavItem): boolean {
    const url = this.fullUrlSignal();
    const [pathPart, queryPart] = url.split('?');
    if (!pathPart.endsWith('/financial')) return false;
    const params = new URLSearchParams(queryPart ?? '');
    const current = params.get('view') ?? 'overview';
    return (child.queryParams?.['view'] ?? 'overview') === current;
  }

  toggleGroup(key: string): void {
    if (this.isGroupExpanded(key)) {
      const c = new Set(this.collapsedGroups());
      c.add(key);
      this.collapsedGroups.set(c);
      const e = new Set(this.expandedGroups());
      e.delete(key);
      this.expandedGroups.set(e);
    } else {
      const c = new Set(this.collapsedGroups());
      c.delete(key);
      this.collapsedGroups.set(c);
      const e = new Set(this.expandedGroups());
      e.add(key);
      this.expandedGroups.set(e);
    }
  }

  toggleCollapse(): void {
    this.collapsed = !this.collapsed;
  }
}
