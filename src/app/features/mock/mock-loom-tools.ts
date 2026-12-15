import { computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import { LoomToolSource } from '../../core/models/loom-tool.model';

/** The test pages under /mock: ways to try a piece of UI away from any claim. One entry per route in app.routes.ts. */
export const MOCK_PAGES: readonly { path: string; label: string }[] = [
  { path: '/mock/vendor-dropdown', label: 'Vendor dropdown: ways to clear it' },
  { path: '/mock/accordion-compare', label: 'Accordion: compared' },
  { path: '/mock/a1-native', label: 'A1 native components' },
];

/** Opening a test page, from Loom's tool line (Loom docs/app-tools.md). Call in an injection context. */
export function mockLoomTools(): LoomToolSource {
  const router = inject(Router);
  return {
    tools: computed(() => [{
      id: 'mock.open', label: 'Test pages', kind: 'action' as const, scope: 'app' as const,
      hint: 'Pages for trying one piece of UI away from any claim.',
      options: MOCK_PAGES.map((p) => ({ value: p.path, label: p.label })),
    }]),
    run(id, value) {
      if (id !== 'mock.open' || typeof value !== 'string' || !MOCK_PAGES.some((p) => p.path === value)) return false;
      void router.navigateByUrl(value);
      return true;
    },
  };
}
