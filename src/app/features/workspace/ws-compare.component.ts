import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { WsShot } from '../../core/models/workspace.model';
import { WorkspaceDataService } from './workspace-data.service';
import { WsDiffCanvasComponent } from './ws-diff-canvas.component';

/** Frozen versions first, then ideas, then the working copy. */
const rank = (n: string): number => (n === 'working' ? 2 : n.startsWith('p-') ? 1 : 0);

interface Row {
  ac: string;
  see: string;
  left: WsShot | null;
  right: WsShot | null;
  state: 'same' | 'changed' | 'new' | 'gone' | 'unsure';
  /** Which set could not open this AC directly (built before AC links existed, 24-11-2026). */
  unsureIn: string | null;
}

/**
 * Compare tab: two picture sets of the same ticket (a frozen version, or the
 * working copy) side by side, AC by AC. Each AC says Same / Changed / New /
 * Removed from the pictures' fingerprints; "Show differences" paints the
 * changed pixels red. This is the diff a BA can read.
 */
@Component({
  selector: 'app-ws-compare',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [DatePipe, WsDiffCanvasComponent],
  templateUrl: './ws-compare.component.html',
  styleUrl: './ws-compare.component.scss'
})
export class WsCompareComponent {
  readonly key = input.required<string>();
  private readonly ws = inject(WorkspaceDataService);

  readonly sets = computed(() => this.ws.data()?.repo[this.key()]?.shots ?? {});
  /** v1, v2, … then working. */
  readonly names = computed(() =>
    Object.keys(this.sets()).sort((a, b) => rank(a) - rank(b) || a.localeCompare(b, undefined, { numeric: true }))
  );
  private readonly pick = signal<{ key: string; left: string; right: string } | null>(null);
  readonly left = computed(() => {
    const p = this.pick();
    if (p?.key === this.key()) return p.left;
    const n = this.names();
    return n.length > 1 ? n[n.length - 2] : n[0];
  });
  readonly right = computed(() => {
    const p = this.pick();
    if (p?.key === this.key()) return p.right;
    return this.names()[this.names().length - 1];
  });
  readonly showDiff = signal<string | null>(null);

  readonly rows = computed<Row[]>(() => {
    const L = this.sets()[this.left()]?.acs ?? [];
    const R = this.sets()[this.right()]?.acs ?? [];
    const acs = this.ws.data()?.repo[this.key()]?.prototype?.acs ?? [];
    const ids = [...new Set([...L.map(s => s.ac), ...R.map(s => s.ac)])];
    return ids.map(ac => {
      const l = L.find(s => s.ac === ac) ?? null;
      const r = R.find(s => s.ac === ac) ?? null;
      const unsureIn = l?.flagged ? this.left() : r?.flagged ? this.right() : null;
      const state = unsureIn ? 'unsure' : !l ? 'new' : !r ? 'gone' : l.md5 === r.md5 ? 'same' : 'changed';
      const st = acs.find(a => a.id === ac)?.statement ?? '';
      const see = st.match(/You see:\s*(.*?)\s*(?=Try:|$)/)?.[1] ?? st;
      return { ac, see, left: l, right: r, state, unsureIn };
    });
  });
  readonly changedCount = computed(() => this.rows().filter(r => r.state === 'changed' || r.state === 'new' || r.state === 'gone').length);
  readonly unsureCount = computed(() => this.rows().filter(r => r.state === 'unsure').length);

  label(name: string): string {
    // p-bmpcc-22666-3 -> "Idea 3": the ticket key is already in the header,
    // and the long id wrapped every button onto two lines (11-12-2026).
    if (name === 'working') return 'Working copy';
    if (name.startsWith('p-')) return 'Idea ' + (name.match(/-(\d+)$/)?.[1] ?? name);
    return name;
  }

  set(side: 'left' | 'right', name: string): void {
    this.pick.set({ key: this.key(), left: side === 'left' ? name : this.left(), right: side === 'right' ? name : this.right() });
    this.showDiff.set(null);
  }

  url(set: string, file: string): string {
    return `workspace/shots/${this.key()}/${set}/${file}`;
  }

  takenAt(set: string): string | null {
    return this.sets()[set]?.takenAt ?? null;
  }
}
