/**
 * workspace-open-points.mjs - reads the "UI/UX Alignment Open Points" page of
 * each PI from Confluence (cmp.allianz.net, token in ~/.confluence_pat) for
 * the /workspace PI plan. Used by workspace-sync.mjs; the result goes into
 * jira.json (company data, git-ignored, removed from every deployed build).
 *
 * The Confluence page stays the source of truth: people change priority and
 * sprint there, the next sync shows it. The browser never writes anywhere.
 *
 * Add the next PI's page here when it is created.
 */
import { existsSync, readFileSync } from 'fs';
import { homedir } from 'os';
import { join } from 'path';

const CONFLUENCE = 'https://cmp.allianz.net';
export const OPEN_POINT_PAGES = [{ pi: '2026.5', pageId: '3360032687' }];

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const decode = s =>
  s.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, e) => {
    if (e[0] === '#') return String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : Number(e.slice(1)));
    return ENTITIES[e.toLowerCase()] ?? m;
  });
const text = html =>
  decode(
    html
      .replace(/<ac:structured-macro[\s\S]*?<\/ac:structured-macro>/g, ' ')
      .replace(/<br\s*\/?>|<\/p>|<\/li>/g, '\n')
      .replace(/<[^>]+>/g, '')
  )
    .split('\n')
    .map(l => l.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .join('\n');
const jiraKeys = html => [...html.matchAll(/<ac:parameter ac:name="key">([A-Z][A-Z0-9]+-\d+)<\/ac:parameter>/g)].map(m => m[1]);
const links = html => [
  ...new Set([...html.matchAll(/(?:href|ri:value)="(https?:[^"]+)"/g)].map(m => decode(m[1])))
];

// Header text -> field. Matched loosely so a renamed column still lands.
const COLUMNS = [
  [/sr\.?\s*no/i, 'no'],
  [/bounded/i, 'context'],
  [/topic/i, 'topic'],
  [/open point/i, 'openPoint'],
  [/status/i, 'status'],
  [/priority/i, 'priority'],
  [/sprint/i, 'sprint'],
  [/epic/i, 'epics'],
  [/ui\/?ux ticket|ticket/i, 'uxTickets'],
  [/figma|design/i, 'figma'],
  [/resolution/i, 'resolution'],
  [/comment/i, 'comment']
];

const priorityOf = s => {
  const v = s.trim().toLowerCase();
  if (v.startsWith('high')) return 'High';
  if (v.startsWith('med')) return 'Medium';
  if (v.startsWith('low')) return 'Low';
  return null;
};
const capital = s => (s ? s[0].toUpperCase() + s.slice(1) : s);

/** Rows of the first table on the page, mapped by its header row. */
export function parseOpenPoints(storage) {
  const rows = [...storage.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)].map(m =>
    [...m[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/g)].map(c => c[1])
  );
  const headerAt = rows.findIndex(r => r.some(c => /sr\.?\s*no|topic/i.test(text(c))));
  if (headerAt < 0) throw new Error('open points table header not found');
  const fields = rows[headerAt].map(c => COLUMNS.find(([re]) => re.test(text(c)))?.[1] ?? null);
  const out = [];
  for (const cells of rows.slice(headerAt + 1)) {
    const cell = f => cells[fields.indexOf(f)] ?? '';
    const topic = text(cell('topic'));
    if (!topic && !text(cell('openPoint'))) continue;
    const ticketCell = cell('uxTickets');
    out.push({
      no: text(cell('no')) || null,
      context: text(cell('context')),
      topic,
      openPoint: text(cell('openPoint')),
      status: capital(text(cell('status'))),
      priority: priorityOf(text(cell('priority'))),
      sprint: text(cell('sprint')),
      epics: jiraKeys(cell('epics')),
      uxTickets: jiraKeys(ticketCell),
      ticketNote: text(ticketCell),
      figma: links(cell('figma')),
      resolution: text(cell('resolution')),
      comment: text(cell('comment'))
    });
  }
  return out;
}

export async function loadOpenPoints() {
  const tokenFile = join(homedir(), '.confluence_pat');
  if (!existsSync(tokenFile)) throw new Error('~/.confluence_pat missing');
  const token = readFileSync(tokenFile, 'utf8').trim();
  const pages = [];
  for (const { pi, pageId } of OPEN_POINT_PAGES) {
    const res = await fetch(`${CONFLUENCE}/rest/api/content/${pageId}?expand=body.storage,version`, {
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' }
    });
    if (!res.ok) throw new Error(`Confluence page ${pageId}: HTTP ${res.status}`);
    const d = await res.json();
    pages.push({
      pi,
      pageId,
      title: d.title,
      url: `${CONFLUENCE}/pages/viewpage.action?pageId=${pageId}`,
      version: d.version.number,
      editedAt: d.version.when,
      editedBy: d.version.by?.displayName ?? d.version.by?.username ?? '',
      takenAt: new Date().toISOString(),
      rows: parseOpenPoints(d.body.storage.value)
    });
  }
  return pages;
}
