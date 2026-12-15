import { computed, inject } from '@angular/core';
import { LoomToolSource } from '../models/loom-tool.model';
import { APP_THEMES, AppTheme, ThemeService } from './theme.service';

/** Theme, for the whole app (Loom docs/app-tools.md). Call in an injection context. */
export function themeLoomTools(): LoomToolSource {
  const theme = inject(ThemeService);
  return {
    tools: computed(() => [{
      id: 'theme', label: 'Theme', kind: 'choice' as const, scope: 'app' as const, value: theme.theme(),
      options: APP_THEMES.map((t) => ({ value: t.value, label: t.label })),
    }]),
    run(id, value) {
      if (id !== 'theme' || typeof value !== 'string' || !APP_THEMES.some((t) => t.value === value)) return false;
      theme.set(value as AppTheme);
      return true;
    },
  };
}
