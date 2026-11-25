import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { NxInputModule } from '@allianz/ng-aquila/input';
import { NO_PI, PROTO_ONLY, WS_FILTERS, WorkspaceDataService, WsFilter, WsView } from './workspace-data.service';
import { WorkspacePiService } from './workspace-pi.service';
import { countFilters, filterGroups } from './ws-filters';
import { WsListComponent } from './ws-list.component';
import { WsTicketComponent } from './ws-ticket.component';
import { WsOverviewComponent } from './ws-overview.component';
import { WsGuideComponent } from './ws-guide.component';
import { WsPiMenuComponent } from './ws-pi-menu.component';
import { WsPeopleMenuComponent } from './ws-people-menu.component';

/**
 * /workspace (2026-11-24): the team's map of the work, for BA and design.
 * Layout, read top to bottom: which PI (and its running sprint) > what needs
 * a look (BA task filters with counts) > the list (aligned columns: ticket,
 * Jira, prototype progress, agreed version) | the answer for the selected
 * ticket ("dev builds from vN") and its tabs. State lives in the URL
 * (?pi, ?t, ?view, ?f) so any view can be pasted into Jira or Confluence.
 * UX: docs/ux/prototype-versions.md.
 */
@Component({
  selector: 'app-workspace-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    DatePipe,
    ReactiveFormsModule,
    NxInputModule,
    WsListComponent,
    WsTicketComponent,
    WsOverviewComponent,
    WsGuideComponent,
    WsPiMenuComponent,
    WsPeopleMenuComponent
  ],
  templateUrl: './workspace-page.component.html',
  styleUrl: './workspace-page.component.scss'
})
export class WorkspacePageComponent {
  private static readonly PIN_KEY = 'ws:pinned-teams';
  readonly ws = inject(WorkspaceDataService);
  private readonly piSvc = inject(WorkspacePiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  readonly filters = WS_FILTERS;

  readonly query = new FormControl('', { nonNullable: true });
  private readonly queryValue = toSignal(this.query.valueChanges, { initialValue: '' });

  private readonly params = toSignal(this.route.queryParamMap, { requireSync: true });
  readonly selected = computed(() => this.params().get('t'));
  readonly view = computed<WsView>(() => (this.params().get('view') === 'sprint' ? 'sprint' : 'epic'));
  readonly filter = computed<WsFilter>(() => {
    const f = this.params().get('f') as WsFilter | null;
    return f && WS_FILTERS.some(x => x.id === f) ? f : 'all';
  });

  readonly team = computed(() => this.params().get('team'));
  readonly wide = computed(() => this.params().get('wide') === '1' && !!this.selected());
  readonly who = computed(() => this.params().get('who'));
  /** Teams pinned by this person stay first in the bar (kept in this browser). */
  readonly pinned = signal<string[]>(JSON.parse(localStorage.getItem(WorkspacePageComponent.PIN_KEY) ?? '[]'));
  readonly teams = computed(() => {
    const list = this.ws.loading() ? [] : this.piSvc.teamsOf(this.pi());
    const pins = this.pinned();
    return [...list].sort((a, b) => Number(pins.includes(b.name)) - Number(pins.includes(a.name)));
  });
  readonly showGuide = signal(false);
  readonly searching = computed(() => this.queryValue().trim() !== '');

  /** PI from the URL, else the selected ticket's PI, else the running PI, else the newest. */
  readonly pi = computed(() => {
    const list = this.piSvc.pis();
    const fromUrl = this.params().get('pi');
    if (fromUrl && list.some(p => p.name === fromUrl)) return fromUrl;
    const sel = this.selected();
    const selPi = sel ? this.ws.issues().get(sel)?.pis[0] : null;
    if (selPi) return selPi;
    if (sel && this.ws.protoOnlyKeys().includes(sel)) return PROTO_ONLY;
    return this.piSvc.activePi() ?? list.find(p => p.name !== NO_PI && p.name !== PROTO_ONLY)?.name ?? PROTO_ONLY;
  });

  private readonly allGroups = computed(() =>
    this.ws.loading() ? [] : this.ws.groups(this.pi(), this.view(), this.queryValue(), this.team(), this.who())
  );
  readonly counts = computed(() => countFilters(this.ws, this.allGroups()));
  readonly groups = computed(() => filterGroups(this.ws, this.allGroups(), this.filter()));
  readonly noJira = computed(() => !this.ws.loading() && this.ws.jira() === null);
  readonly activeHint = computed(() => WS_FILTERS.find(f => f.id === this.filter())?.hint ?? '');

  setPi(pi: string): void {
    this.go({ pi, t: null });
  }

  setView(view: WsView): void {
    this.go({ view });
  }

  setTeam(team: string | null): void {
    this.go({ team });
  }

  setWho(who: string | null): void {
    this.go({ who });
  }

  togglePin(team: string): void {
    const pins = this.pinned().includes(team) ? this.pinned().filter(t => t !== team) : [...this.pinned(), team];
    this.pinned.set(pins);
    localStorage.setItem(WorkspacePageComponent.PIN_KEY, JSON.stringify(pins));
  }

  setFilter(f: WsFilter): void {
    this.go({ f: f === 'all' ? null : f });
  }

  select(key: string | null): void {
    this.go({ t: key });
  }

  clearSearch(): void {
    this.query.setValue('');
  }

  private go(params: Record<string, string | null>): void {
    this.router.navigate([], { queryParams: params, queryParamsHandling: 'merge' });
  }
}
