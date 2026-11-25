import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { WsDesignNote } from '../../core/models/workspace.model';
import { WorkspaceDataService } from './workspace-data.service';

// audit-exempt: section titles of the Notes tab (view definitions), not lookup data.
const GROUPS = [
  { kind: 'assumed', title: 'Assumed', hint: 'The ticket is unclear here; the design picked a reading.' },
  { kind: 'added', title: 'Added', hint: 'Not asked for in the ticket; put in on purpose.' },
  { kind: 'open', title: 'Open questions', hint: 'Needs an answer before Final.' }
] as const;

/**
 * Design notes tab: what the prototype follows from the ticket, what it
 * assumed, what it added and what is still open (ticket schema v2.8), so a
 * BA can tell "the ticket says" from "the designer proposes".
 */
@Component({
  selector: 'app-ws-notes',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    <p class="wn-follow">
      <strong>{{ followed() }} of {{ total() }}</strong> ACs are built as the ticket says.
      @if (proto()?.aheadOfTicket) {
        <span class="wn-ahead">Designed ahead of the ticket</span>
      }
    </p>
    @for (g of groups; track g.kind) {
      @let list = byKind(g.kind);
      @if (list.length) {
        <section class="wn-group">
          <h4 class="wn-h">{{ g.title }} <span class="wn-count">{{ list.length }}</span> <span class="wn-hint">{{ g.hint }}</span></h4>
          <ul class="wn-list">
            @for (n of list; track n.id) {
              <li class="wn-item">
                <code>{{ n.id }}</code>
                <div class="wn-body">
                  <p class="wn-text">{{ n.text }}</p>
                  @if (n.why) {
                    <p class="wn-why">{{ n.why }}</p>
                  }
                  <p class="wn-meta">
                    @if (n.acs?.length) {
                      <span>{{ n.acs!.join(', ') }}</span>
                    }
                    @if (n.askWho) {
                      <span>ask {{ n.askWho }}</span>
                    }
                  </p>
                </div>
                <span class="wn-status" [class]="'wn-status wn-status--' + n.status">
                  {{ n.status === 'waiting' ? 'Waiting' : n.status === 'confirmed' ? 'Confirmed' : 'Not taken' }}{{ n.decidedBy ? ' · ' + n.decidedBy : '' }}
                </span>
              </li>
            }
          </ul>
        </section>
      }
    }
    @if (!notes().length) {
      <p class="wn-empty">No design notes on this ticket yet: nobody has written down what was assumed or added.</p>
    }
  `,
  styleUrl: './ws-notes.component.scss'
})
export class WsNotesComponent {
  readonly key = input.required<string>();
  private readonly ws = inject(WorkspaceDataService);
  readonly groups = GROUPS;

  readonly proto = computed(() => this.ws.data()?.repo[this.key()]?.prototype ?? null);
  readonly notes = computed<WsDesignNote[]>(() => this.proto()?.designNotes ?? []);
  readonly total = computed(() => this.proto()?.acs.length ?? 0);
  readonly followed = computed(() => (this.proto()?.acs ?? []).filter(a => a.buildStatus === 'done' && !a.deviation).length);

  byKind(kind: WsDesignNote['kind']): WsDesignNote[] {
    return this.notes().filter(n => n.kind === kind);
  }
}
