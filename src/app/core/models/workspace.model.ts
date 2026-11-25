// Shapes of public/workspace/data.json and jira.json, written by
// scripts/workspace-sync.mjs. Read by features/workspace.

export interface WsSprint {
  id: string | null;
  name: string | null;
  state: string | null; // ACTIVE | CLOSED | FUTURE
  start: string | null;
  end: string | null;
}

export interface WsIssue {
  key: string;
  type: string; // Epic | Story | Task | Sub-Task | ...
  title: string;
  status: string | null;
  statusCategory: string | null; // new | indeterminate | done
  assignee: string | null;
  pis: string[];
  sprints: WsSprint[];
  epic: string | null;
  parent: string | null;
  updated: string | null;
  priority: string | null;
  /** Jira "Assigned Team" without the "Claims CM - " prefix: Rangers, Ninja, UX/UI, ... */
  team?: string | null;
}

export interface WsJira {
  takenAt: string;
  jql: string;
  issues: WsIssue[];
}

export interface WsAc {
  id: string;
  statement: string;
  buildStatus: 'done' | 'partial' | 'todo';
  deviation: boolean;
  page: string | null;
  /** Where the AC's deep link opens (?pt=&ac=), from howToTest.route. */
  route: string;
}

export interface WsPrototype {
  file: string;
  title: string;
  module: string;
  epicId: string | null;
  route: string | null;
  acs: WsAc[];
  uxDoc: string | null;
}

export interface WsCommit {
  sha: string;
  date: string;
  subject: string;
}

export interface WsShot {
  ac: string;
  file: string;
  md5: string;
  flagged: boolean;
}

/** One picture set of a ticket: "v1", "v2" (frozen) or "working" (working copy). */
export interface WsShotSet {
  takenAt: string;
  acs: WsShot[];
}

export interface WsRepoEntry {
  prototype: WsPrototype | null;
  commitCount: number;
  lastChange: string | null;
  commits: WsCommit[];
  shots?: Record<string, WsShotSet>;
}

export type WsVersionStatus = 'Draft' | 'Presented' | 'Final' | 'Superseded';

export interface WsVersion {
  ticket: string;
  version: number;
  status: WsVersionStatus;
  summary: string;
  commit: string;
  tag: string;
  date: string;
  frozenAt: string;
  decidedBy: string | null;
  path: string;
  published: boolean;
  includes: string[];
  supersededBy: number | null;
  check?: 'ok' | 'missing-tag' | 'tag-moved';
  changesSince?: WsCommit[];
}

export interface WsProposal {
  id: string;
  ticket: string;
  title: string;
  source: string | null;
  status: 'open' | 'merged' | 'rejected';
  createdAt: string;
  decidedAt: string | null;
  decidedBy: string | null;
  reason: string | null;
  mergedInto: number | null;
  /** git branch the idea is built on (idea/<key>-<n>) and its own link. */
  branch?: string;
  ideasPath?: string;
  published?: boolean;
  branchExists?: boolean;
  /** Commits on the branch that main does not have yet. */
  ahead?: number;
}

export interface WsData {
  generatedAt: string;
  head: string;
  repo: Record<string, WsRepoEntry>;
  versions: WsVersion[];
  proposals: WsProposal[];
  problems: string[];
}

/** One row of the left-hand tree. */
export interface WsNode {
  key: string;
  issue: WsIssue | null;
  title: string;
  children: WsNode[];
}

/** A tree group header (an epic or a sprint) with its tickets. */
export interface WsGroup {
  id: string;
  label: string;
  sublabel: string | null;
  epic: WsIssue | null;
  nodes: WsNode[];
}
