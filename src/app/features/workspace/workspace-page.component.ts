import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { map } from 'rxjs';
import { NxFormfieldModule } from '@allianz/ng-aquila/formfield';
import { NxInputModule } from '@allianz/ng-aquila/input';
import { NO_PI, PROTO_ONLY, WorkspaceDataService, WsView } from './workspace-data.service';
import { WsTreeComponent } from './ws-tree.component';
import { WsTicketComponent } from './ws-ticket.component';
import { WsOverviewComponent } from './ws-overview.component';
import { WsGuideComponent } from './ws-guide.component';

/**
 * /workspace (2026-11-24): the team's map of the work, for BA and design.
 * PI > Sprint or Epic > Ticket > Sub-task from Jira, joined with what is
 * really in this repo (prototype ACs, git history) and the prototype
 * versions (frozen links, proposals waiting to merge). The selected ticket
 * is in the URL (?t=KEY) so a BA can paste the link anywhere.
 * UX: docs/ux/prototype-versions.md.
 */
@Component({
  selector: 'app-workspace-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [
    DatePipe,
    ReactiveFormsModule,
    NxFormfieldModule,
    NxInputModule,
    WsTreeComponent,
    WsTicketComponent,
    WsOverviewComponent,
    WsGuideComponent
  ],
  templateUrl: './workspace-page.component.html',
  styleUrl: './workspace-page.component.scss'
})
export class WorkspacePageComponent {
  readonly ws = inject(WorkspaceDataService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly query = new FormControl('', { nonNullable: true });
  private readonly queryValue = toSignal(this.query.valueChanges, { initialValue: '' });

  private readonly params = toSignal(this.route.queryParamMap.pipe(map(p => p)), { requireSync: true });
  readonly selected = computed(() => this.params().get('t'));
  readonly view = computed<WsView>(() => (this.params().get('view') === 'sprint' ? 'sprint' : 'epic'));
  private readonly piParam = computed(() => this.params().get('pi'));

  readonly showGuide = signal(false);

  /** PI from the URL, else the PI holding an active sprint, else the newest. */
  readonly pi = computed(() => {
    const list = this.ws.pis();
    const fromUrl = this.piParam();
    if (fromUrl && list.some(p => p.name === fromUrl)) return fromUrl;
    const sel = this.selected();
    const selPi = sel ? this.ws.issues().get(sel)?.pis[0] : null;
    if (selPi) return selPi;
    if (sel && this.ws.protoOnlyKeys().includes(sel)) return PROTO_ONLY;
    const active = this.ws.activePi();
    if (active) return active;
    return list.find(p => p.name !== NO_PI && p.name !== PROTO_ONLY)?.name ?? list[0]?.name ?? PROTO_ONLY;
  });

  readonly groups = computed(() => (this.ws.loading() ? [] : this.ws.groups(this.pi(), this.view(), this.queryValue())));
  readonly ticketCount = computed(() => this.groups().reduce((s, g) => s + g.nodes.length, 0));
  readonly searching = computed(() => this.queryValue().trim() !== '');
  readonly noJira = computed(() => !this.ws.loading() && this.ws.jira() === null);

  setPi(pi: string): void {
    this.go({ pi, t: null });
  }

  setView(view: WsView): void {
    this.go({ view });
  }

  select(key: string | null): void {
    this.go({ t: key });
  }

  private go(params: Record<string, string | null>): void {
    this.router.navigate([], { queryParams: params, queryParamsHandling: 'merge', replaceUrl: false });
  }
}
