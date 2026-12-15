import { Injectable, computed, effect, signal } from '@angular/core';
import { LoomMessage, LoomTool, LoomToolSource } from '../models/loom-tool.model';

/**
 * The app side of Loom's tools contract (Loom docs/app-tools.md). Each part of the app registers the tools it
 * offers (features keep their own, so core imports no feature); this sends the list that makes sense now to
 * Loom and runs what Loom asks for. Outside Loom nobody says hello, so nothing changes: the deployed link and
 * a plain browser keep the DEV bar exactly as before.
 */
@Injectable({ providedIn: 'root' })
export class LoomBridgeService {
  private readonly sources: LoomToolSource[] = [];
  private readonly count = signal(0);
  /** Loom said hello: this page runs inside Loom's Preview. */
  readonly inLoom = signal(false);
  /** Loom's "Prototype tools" switch: show the app's own bar again. */
  private readonly ownBar = signal(false);
  /** Hide the DEV bars: Loom draws their tools. */
  readonly ownsTools = computed(() => this.inLoom() && !this.ownBar());
  readonly tools = computed<LoomTool[]>(() => { this.count(); return this.sources.flatMap((s) => s.tools()); });

  constructor() {
    effect(() => { const tools = this.tools(); if (this.inLoom()) window.postMessage({ source: 'loom-app', type: 'tools', tools }, '*'); });
  }

  register(...sources: LoomToolSource[]): void {
    this.sources.push(...sources);
    this.count.update((n) => n + 1);
  }

  /** Listen for Loom, then say ready (Loom's script may have said hello before the app was listening). */
  start(): void {
    window.addEventListener('message', (e: MessageEvent<LoomMessage>) => {
      const m = e.data;
      if (e.source !== window || !m || m.source !== 'loom') return;
      if (m.type === 'hello') this.inLoom.set(true);
      if (m.type === 'own-bar') this.ownBar.set(!!m.show);
      if (m.type === 'set' && typeof m.id === 'string') this.sources.some((s) => s.run(m.id as string, m.value));
    });
    window.postMessage({ source: 'loom-app', type: 'ready' }, '*');
  }
}
