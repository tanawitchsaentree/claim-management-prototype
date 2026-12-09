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
  /** PI plans read from Confluence (company data, travels with jira.json). */
  openPoints?: WsOpenPointPage[];
}

export type WsPriority = 'High' | 'Medium' | 'Low' | null;

/** One row of a "UI/UX Alignment Open Points" table on Confluence. */
export interface WsOpenPoint {
  no: string | null;
  context: string;
  topic: string;
  openPoint: string;
  status: string;
  priority: WsPriority;
  sprint: string;
  epics: string[];
  uxTickets: string[];
  /** Free text in a ticket cell, e.g. "to be created". */
  ticketNote: string;
  figma: string[];
  resolution: string;
  comment: string;
}

/** The Confluence page is the source of truth; people edit priority there. */
export interface WsOpenPointPage {
  pi: string;
  pageId: string;
  title: string;
  url: string;
  version: number;
  editedAt: string;
  editedBy: string;
  takenAt: string;
  rows: WsOpenPoint[];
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
  designNotes: WsDesignNote[];
  aheadOfTicket: boolean;
}

/** Same shape as DesignNote in dev-ticket.model.ts (ticket schema v2.8). */
export interface WsDesignNote {
  id: string;
  kind: 'assumed' | 'added' | 'open';
  text: string;
  why?: string;
  acs?: string[];
  askWho?: string;
  status: 'waiting' | 'confirmed' | 'rejected';
  decidedBy?: string;
  decidedAt?: string;
  /** v2.9: Claude's call while it waits (see ProvisionalChoice in dev-ticket.model.ts). */
  provisional?: { choice: string; why: string; by: 'Claude'; at: string; builtIn?: string[] };
}

/** Counts of a ticket's design notes as they were at a version or on an idea branch. */
export interface WsNotesSummary {
  assumed: number;
  added: number;
  open: number;
  /** assumed + open notes nobody decided yet (they block Final). */
  waiting: number;
  ids: string[];
}

export interface WsCommit {
  sha: string;
  date: string;
  subject: string;
  /** For people (workspace-sync.mjs readable()): New / Fix / Docs ..., first sentence, the rest. */
  kind?: string;
  headline?: string;
  detail?: string;
  /** > 0: a sweep across this many ticket files that does not name this ticket. */
  bulk?: number;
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
  notes?: WsNotesSummary | null;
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
  /** Proposal this idea was built on top of (C based on A). */
  basedOn?: string | null;
  notes?: WsNotesSummary | null;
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
