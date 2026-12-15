import { Signal } from '@angular/core';

/**
 * Loom's app tools contract (loom-tools v1, Loom docs/app-tools.md). The app says which tools make sense
 * now, as data; Loom draws them in its own shell. Kinds: choice, toggle, action (with options it runs with the one
 * picked), and variant: several ways of the same page, tried one click each and shown two at a time by Compare two.
 */
export type LoomToolKind = 'choice' | 'toggle' | 'action' | 'variant';
export interface LoomToolOption { value: string; label: string; hint?: string }
export interface LoomTool {
  id: string;
  label: string;
  kind: LoomToolKind;
  /** 'app' sits in Loom's tool line all the time; 'page' sits under This page while this page offers it. */
  scope: 'app' | 'page';
  value?: string | boolean;
  options?: LoomToolOption[];
  hint?: string;
  group?: string;
}

/** One part of the app (a feature, the theme) and the tools it offers. `run` returns false for ids it does not own. */
export interface LoomToolSource {
  tools: Signal<LoomTool[]>;
  run(id: string, value?: string | boolean): boolean;
}

/** A message on window between the app and Loom's preview script. */
export interface LoomMessage { source?: string; type?: string; id?: string; value?: string | boolean; show?: boolean }
