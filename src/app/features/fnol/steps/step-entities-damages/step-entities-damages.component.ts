import { selectedSectionGroups } from '../../../../shared/components/entities-selection/selected-section-groups';
import {
  Component,
  computed,
  effect,
  inject,
  OnDestroy,
  OnInit,
  signal,
  viewChild,
  ChangeDetectionStrategy
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { Subject, catchError, forkJoin, map, of, switchMap, firstValueFrom } from 'rxjs';
import { FnolCoverageReviewComponent } from '../../../../shared/coverage-review/fnol-coverage-review.component';
import { NxSpinnerModule } from '@allianz/ng-aquila/spinner';
import { NxButtonModule } from '@allianz/ng-aquila/button';
import { NxIconModule } from '@allianz/ng-aquila/icon';
import { NxMessageModule } from '@allianz/ng-aquila/message';
import { NxContextMenuModule } from '@allianz/ng-aquila/context-menu';
import { NxSwitcherModule } from '@allianz/ng-aquila/switcher';
import { NxModalModule, NxDialogService } from '@allianz/ng-aquila/modal';
import { FnolStateService } from '../../../../core/services/fnol-state.service';
import { MockEntitiesDamagesService } from '../../../../core/mock/services/mock-entities-damages.service';
import { MockLookupService } from '../../../../core/mock/services/mock-lookup.service';
import {
  EntitiesDamagesData,
  EntityRow,
  EntityType,
  SubItem,
  ENTITY_TYPE_LABELS
} from '../../../../core/models';
import { EntityDetailPanelComponent } from '../../components/entity-detail-panel/entity-detail-panel.component';
import {
  EntitiesFilterBarComponent,
  EntitySearchCriteria
} from '../../components/entities-filter-bar/entities-filter-bar.component';
import { EntitiesTableComponent } from '../../../../shared/components/entities-selection/entities-table/entities-table.component';
import { EntitiesTreePanelComponent } from '../../components/entities-tree-panel/entities-tree-panel.component';
import { askMove, confirmRemove, pickEntities, warnSelectEntity } from './entity-dialogs';
import { ensureDevSamplePolicy } from './dev-sample-policy';
import { ToastService } from '../../../../shared/components/toast/toast.service';
import { WizardFooterComponent } from '../../../../shared/components/wizard-footer/wizard-footer.component';
import { PolicyChooserComponent } from '../../components/policy-chooser/policy-chooser.component';
import { ImpactedPoliciesBannerComponent } from '../../components/impacted-policies-banner/impacted-policies-banner.component';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';
import {
  EntityFilter,
  NO_FILTER,
  TreeGroup,
  buildTree,
  countEntities,
  seedEmptyGroups,
  setGroupExpanded,
  toggleEntity,
  toggleSubItem
} from '../../../../shared/components/entities-selection/entity-tree';
const EMPTY: EntitiesDamagesData = { sections: [] };
@Component({
  selector: 'app-step-entities-damages',
  standalone: true,
  imports: [
    FnolCoverageReviewComponent,
    NxSpinnerModule,
    NxButtonModule,
    NxIconModule,
    NxMessageModule,
    NxContextMenuModule,
    NxSwitcherModule,
    NxModalModule,
    EntityDetailPanelComponent,
    EntitiesFilterBarComponent,
    EntitiesTableComponent,
    EntitiesTreePanelComponent,
    WizardFooterComponent,
    ImpactedPoliciesBannerComponent,
    PolicyChooserComponent,
    EmptyStateComponent
  ],
  templateUrl: './step-entities-damages.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './step-entities-damages.component.scss'
})
export class StepEntitiesDamagesComponent implements OnInit, OnDestroy {
  private readonly fnolState = inject(FnolStateService);
  private readonly entitiesSvc = inject(MockEntitiesDamagesService);
  private readonly lookupSvc = inject(MockLookupService);
  private readonly router = inject(Router);
  private readonly dialog = inject(NxDialogService);
  private readonly toast = inject(ToastService);

  policyNumber = '';
  readonly entityTypes = Object.keys(ENTITY_TYPE_LABELS) as EntityType[];
  readonly entityTypeLabels = ENTITY_TYPE_LABELS;
  /** BMPCC-22665: other policies cover this loss, so one must be chosen here first. */
  get hasChooser(): boolean {
    return false; // strip off 2026-12-22; restore: !!this.fnolState.policyStep
  }
  get needsPolicy(): boolean {
    return this.hasChooser && !this.fnolState.policyStep?.selection;
  }
  private readonly chooser = viewChild(PolicyChooserComponent);

  get hasLossLocation(): boolean {
    return (this.fnolState.getLossLocationControl().value?.locations?.length ?? 0) > 0;
  }

  private readonly refresh$ = new Subject<void>();
  private readonly filter = signal<EntityFilter>(NO_FILTER);
  /** Ticks and expand/collapse change cached objects in place; this re-reads them. */
  private readonly rev = signal(0);
  private pendingTimeouts: ReturnType<typeof setTimeout>[] = [];

  readonly vm = toSignal(this.refresh$.pipe(switchMap(() => this.load())), {
    initialValue: { data: EMPTY, loading: true, error: false }
  });
  readonly selectedOnly = computed(() => this.filter().selectedOnly);
  readonly groups = computed<TreeGroup[]>(() => {
    this.rev();
    return buildTree(this.vm().data, this.filter());
  });
  readonly entityCount = computed(() => countEntities(this.groups()));
  /** The entity whose details are open; the page shows list + details side by side. */
  readonly activeEntity = signal<EntityRow | null>(null);

  constructor() {
    effect(() => this.fnolState.stepperCompact.set(!!this.activeEntity()));
  }

  ngOnInit(): void {
    if (ensureDevSamplePolicy(this.fnolState)) this.reload();
    else this.router.navigate(['/fnol/search']);
  }

  /** The policy number changes when a policy is chosen, so read it again. */
  private reload(): void {
    this.policyNumber = this.fnolState.selectedPolicy?.policyNumber ?? '';
    this.refresh$.next();
  }

  /** Reads the cache and adds an empty group for each chosen type the policy has none for. */
  private load() {
    const types = (this.fnolState.fnolForm.get('lossInformation.typeOfDamage')?.value ??
      []) as string[];
    const labels = this.lookupSvc.getTypeOfDamageSync();
    const labelFor = (key: string) => labels.find(o => o.value === key)?.label ?? key;
    return this.entitiesSvc.getByPolicyId(this.policyNumber).pipe(
      map(data => ({ data: seedEmptyGroups(data, types, labelFor), loading: false, error: false })),
      catchError(() => of({ data: EMPTY, loading: false, error: true }))
    );
  }

  ngOnDestroy(): void {
    this.fnolState.stepperCompact.set(false);
    this.pendingTimeouts.forEach(id => clearTimeout(id));
  }

  bump(): void {
    this.rev.update(n => n + 1);
  }

  onSearch(c: EntitySearchCriteria): void {
    this.filter.update(f => ({ ...f, text: c.text, status: c.status }));
  }

  onResetSearch(): void {
    this.filter.update(f => ({ ...NO_FILTER, selectedOnly: f.selectedOnly }));
  }

  onSelectedOnly(on: boolean): void {
    this.filter.update(f => ({ ...f, selectedOnly: on }));
  }

  onEntityToggle(e: { entity: EntityRow; checked: boolean }): void {
    toggleEntity(e.entity, e.checked);
    this.bump();
  }

  onSubItemToggle(e: { entity: EntityRow; sub: SubItem; checked: boolean }): void {
    toggleSubItem(e.entity, e.sub, e.checked);
    this.bump();
  }

  onToggleGroup(group: TreeGroup): void {
    setGroupExpanded(group, !group.expanded);
    this.bump();
  }

  onToggleAll(expanded: boolean): void {
    this.groups().forEach(g => setGroupExpanded(g, expanded));
    this.bump();
  }

  onToggleRule(rule: EntityRow): void {
    rule.expanded = !rule.expanded;
    this.bump();
  }

  async onAddEntity(req: { type: EntityType; rule?: EntityRow }): Promise<void> {
    const selected = await pickEntities(this.dialog, this.policyNumber, req.type, req.rule);
    if (!selected?.length) return;
    let added: EntityRow[];
    try {
      added = await firstValueFrom(
        forkJoin(
          selected.map(r =>
            this.entitiesSvc.addEntityFromSearch(this.policyNumber, r, req.type, req.rule?.entityId)
          )
        )
      );
    } catch {
      this.toast.error('Failed to add entities', 'Please try again.');
      return;
    }
    if (req.rule) req.rule.expanded = true;
    this.refresh$.next();
    // Added entities arrive ticked; show the first one's details straight away.
    this.activeEntity.set(added[0]);
  }

  onViewDetails(entity: EntityRow): void {
    this.activeEntity.set(entity);
  }

  onClosePanel(): void {
    this.activeEntity.set(null);
    this.scheduleClearHighlight();
  }

  onPolicyChosen(): void {
    this.activeEntity.set(null);
    this.reload();
  }

  onPoliciesAdded(): void {
    this.refresh$.next();
    this.scheduleClearHighlight();
  }

  /** Added rows stay highlighted for 3 seconds, then settle. */
  private scheduleClearHighlight(): void {
    this.pendingTimeouts.push(
      setTimeout(() => {
        this.vm()
          .data.sections.flatMap(s => s.damageGroups.flatMap(g => g.entities))
          .forEach(e => (e.recentlyAdded = false));
        this.bump();
      }, 3000)
    );
  }

  async onMoveEntity(entity: EntityRow): Promise<void> {
    const result = await askMove(this.dialog, entity);
    if (!result) return;
    try {
      await firstValueFrom(
        this.entitiesSvc.moveEntity(
          this.policyNumber,
          entity.entityId,
          result.section,
          result.damageGroupKey
        )
      );
      this.refresh$.next();
    } catch {
      this.toast.error('Failed to move entity', 'Please try again.');
    }
  }

  async onRemoveEntity(entity: EntityRow): Promise<void> {
    if (!(await confirmRemove(this.dialog, entity))) return;
    try {
      await firstValueFrom(this.entitiesSvc.removeEntity(this.policyNumber, entity.entityId));
      this.refresh$.next();
    } catch {
      this.toast.error('Failed to remove entity', 'Please try again.');
    }
  }

  onBack(): void {
    this.router.navigate(['/fnol/loss-information']);
  }

  onCancel(): void {
    this.router.navigate(['/dashboard']);
  }

  async onNext(): Promise<void> {
    if (this.needsPolicy) return this.chooser()?.flagNoneChosen();
    const data = await firstValueFrom(this.entitiesSvc.getByPolicyId(this.policyNumber));
    const selectedTypes = (this.fnolState.fnolForm.get('lossInformation.typeOfDamage')?.value ??
      []) as string[];
    if (!selectedSectionGroups(data, selectedTypes).size) {
      warnSelectEntity(this.dialog);
      return;
    }
    this.fnolState.markStepComplete('entities-damages');
    this.router.navigate(['/fnol/parties']);
  }
}
