/**
 * workspace-sync.mjs - builds public/workspace/data.json, the only data the
 * /workspace page reads. Run: npm run workspace:sync
 *
 * Three sources, each checked, never guessed:
 *   1. Jira (jmp.allianz.net, token in ~/.jira_pat): PI (fixVersions), Sprint
 *      (customfield_16100), Epic (customfield_16101), Story/Task, Sub-Task
 *      (parent). Scope = label CX/UX_CommercialClaims, plus every BMPCC key
 *      that has a prototype ticket file, plus every linked epic.
 *   2. The repo: public/tickets/*.json (ACs, build status, accepted
 *      deviations), docs/ux/<key>.md, git commits that name the key or touch
 *      its ticket file.
 *   3. public/workspace/versions.json (versions and proposals, edited only
 *      through scripts/version.mjs) checked against git: every version's tag
 *      must exist and point at the recorded commit, and every Final version
 *      gets the list of later commits for that ticket ("main link changed
 *      after Final").
 *
 * The browser never talks to Jira: the token stays on this machine and the
 * page shows when the snapshot was taken.
 *
 * --key BMPCC-nnnnn refreshes one ticket in seconds (Loom's "Refresh this
 * ticket"): only that issue is read from Jira and put into the last snapshot;
 * the rest of the snapshot, its time and the PI plan stay as they were, and
 * jira.json notes when that one ticket was refreshed (refreshed[key]).
 */
import { execFileSync } from 'child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'fs';
import { homedir } from 'os';
import { join } from 'path';
import { loadOpenPoints } from './workspace-open-points.mjs';

const JIRA = 'https://jmp.allianz.net';
const LABEL = 'CX/UX_CommercialClaims';
const OUT_DIR = 'public/workspace';
const FIELDS = [
  'summary',
  'status',
  'issuetype',
  'assignee',
  'fixVersions',
  'customfield_16100',
  'customfield_16101',
  'parent',
  'updated',
  'priority',
  'customfield_28308'
].join(',');

const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });

// ── Jira ────────────────────────────────────────────────────────────────────
async function jiraSearch(token, jql) {
  const out = [];
  for (let startAt = 0; ; startAt += 100) {
    const url = `${JIRA}/rest/api/2/search?jql=${encodeURIComponent(jql)}&fields=${FIELDS}&startAt=${startAt}&maxResults=100`;
    let res;
    for (let attempt = 1; ; attempt++) {
      try {
        res = await fetch(url, { headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' } });
        break;
      } catch (e) {
        // a dropped connection, not an answer: try again a few times
        if (attempt === 6) throw new Error(`${e.cause?.code ?? e.message} for ${jql.slice(0, 80)}`);
        await new Promise(r => setTimeout(r, 3000 * attempt));
      }
    }
    if (!res.ok) throw new Error(`Jira ${res.status} for ${jql.slice(0, 80)}`);
    const body = await res.json();
    out.push(...body.issues);
    if (startAt + 100 >= body.total) return out;
  }
}

/** greenhopper sprint string -> { id, name, state, start, end } */
function parseSprint(raw) {
  if (typeof raw !== 'string') return null;
  const get = k => raw.match(new RegExp(`[\\[,]${k}=([^,\\]]*)`))?.[1] ?? null;
  const val = v => (v && v !== '<null>' ? v : null);
  return {
    id: val(get('id')),
    name: val(get('name')),
    state: val(get('state')),
    start: val(get('startDate'))?.slice(0, 10) ?? null,
    end: val(get('endDate'))?.slice(0, 10) ?? null
  };
}

function toIssue(i) {
  const f = i.fields;
  const sprints = (f.customfield_16100 ?? []).map(parseSprint).filter(Boolean);
  return {
    key: i.key,
    type: f.issuetype?.name ?? 'Unknown',
    title: f.summary,
    status: f.status?.name ?? null,
    statusCategory: f.status?.statusCategory?.key ?? null,
    assignee: f.assignee?.displayName ?? null,
    pis: (f.fixVersions ?? []).map(v => v.name),
    sprints,
    epic: f.customfield_16101 ?? null,
    parent: f.parent?.key ?? null,
    updated: f.updated?.slice(0, 10) ?? null,
    priority: f.priority?.name ?? null,
    // "Assigned Team": Claims CM - Rangers / Ninja / UX/UI ... (set on every ticket)
    team: (f.customfield_28308?.value ?? null)?.replace(/^Claims CM\s*-\s*/, '') ?? null
  };
}

async function loadJira(protoKeys) {
  const tokenFile = join(homedir(), '.jira_pat');
  if (!existsSync(tokenFile)) throw new Error('~/.jira_pat missing');
  const token = readFileSync(tokenFile, 'utf8').trim();
  const keyList = protoKeys.filter(k => /^BMPCC-\d+$/.test(k));
  const jql = `labels = "${LABEL}"${keyList.length ? ` OR key in (${keyList.join(',')})` : ''}`;
  const issues = (await jiraSearch(token, jql)).map(toIssue);
  // Scope, wider than the label: every ticket of the labelled tickets' epics
  // (stories and tasks: the FE/BE/TECH build work) and their UX sub-tasks
  // (UX QA reviews). Bugs, dev sub-tasks and test cases stay out.
  const seen = new Set(issues.map(i => i.key));
  const addAll = list => list.forEach(i => !seen.has(i.key) && (seen.add(i.key), issues.push(i)));
  const epics = [...new Set(issues.map(i => (i.type === 'Epic' ? i.key : i.epic)).filter(Boolean))];
  for (let i = 0; i < epics.length; i += 50) {
    addAll((await jiraSearch(token, `"Epic Link" in (${epics.slice(i, i + 50).join(',')}) AND issuetype in (Story, Task)`)).map(toIssue));
  }
  const parents = issues.filter(i => i.type !== 'Epic' && i.type !== 'Sub-Task').map(i => i.key);
  for (let i = 0; i < parents.length; i += 80) {
    // only the design side of sub-tasks (UX QA review, UX check), not dev tasks or test cases
    addAll((await jiraSearch(token, `parent in (${parents.slice(i, i + 80).join(',')}) AND summary ~ "UX"`)).map(toIssue));
  }
  const have = new Set(issues.map(i => i.key));
  const missingEpics = [...new Set(issues.map(i => i.epic).filter(k => k && !have.has(k)))];
  const missingParents = [...new Set(issues.map(i => i.parent).filter(k => k && !have.has(k)))];
  const extra = [...missingEpics, ...missingParents];
  for (let i = 0; i < extra.length; i += 50) {
    const more = await jiraSearch(token, `key in (${extra.slice(i, i + 50).join(',')})`);
    issues.push(...more.map(toIssue));
  }
  return { jql, issues };
}

// ── Repo ────────────────────────────────────────────────────────────────────
function loadPrototypeTickets() {
  const dir = 'public/tickets';
  const out = {};
  for (const file of readdirSync(dir)) {
    if (!file.endsWith('.json') || file === 'index.json') continue;
    const t = JSON.parse(readFileSync(join(dir, file), 'utf8'));
    const acs = (t.acceptanceCriteria ?? []).map(a => ({
      id: a.id,
      statement: (a.plainStatement ?? a.statement ?? '').replace(/\*\*/g, '').replace(/\s+/g, ' ').trim(),
      buildStatus: a.buildStatus ?? 'todo',
      deviation: /\[accepted-deviation\]/.test(`${a.plainStatement ?? ''} ${a.statement ?? ''}`),
      page: a.page ?? null,
      route: a.howToTest?.route ?? '/dashboard'
    }));
    out[t.ticketId] = {
      file: `public/tickets/${file}`,
      title: t.title,
      module: t.module,
      epicId: t.epicId ?? null,
      route: Array.isArray(t.pages) && typeof t.pages[0] === 'string' ? t.pages[0] : null,
      acs,
      uxDoc: existsSync(`docs/ux/${t.ticketId.toLowerCase()}.md`) ? `docs/ux/${t.ticketId.toLowerCase()}.md` : null,
      designNotes: t.designNotes ?? [],
      aheadOfTicket: !!t.aheadOfTicket
    };
  }
  return out;
}

/** Commits on HEAD, newest first, with the files they touched. */
function loadCommits() {
  const raw = git('log', '--format=%x1e%H%x1f%ad%x1f%an%x1f%s%x1f%b', '--date=iso-strict', '--name-only');
  return raw
    .split('\x1e')
    .filter(Boolean)
    .map(chunk => {
      const [head, ...rest] = chunk.split('\x1f');
      const [sha, date, author, subject] = [head, rest[0], rest[1], rest[2]];
      const tail = rest.slice(3).join('\x1f');
      const nl = tail.indexOf('\n\n');
      const body = nl >= 0 ? tail.slice(0, nl) : tail;
      const files = (nl >= 0 ? tail.slice(nl) : '').split('\n').map(s => s.trim()).filter(Boolean);
      return { sha, date, author, subject, text: `${subject}\n${body}`, files };
    });
}

// A change to what the prototype shows: app code or public data, but not our
// own tools (workspace, tracker, DEV banner) and not docs or scripts.
const isTool = f => /features\/(workspace|tracker)\/|claims\/dev-banner\/|styles\/_workspace|models\/(workspace|tracker)|services\/tracker/.test(f);
const touchesScreen = c =>
  c.files.some(f => (f.startsWith('src/') && !isTool(f)) || (f.startsWith('public/') && !f.startsWith('public/workspace/')));

function commitsFor(key, ticketFile, commits) {
  const re = new RegExp(`\\b${key.replace(/[-]/g, '\\-')}\\b`, 'i');
  return commits.filter(c => (re.test(c.text) && touchesScreen(c)) || (ticketFile && c.files.includes(ticketFile)));
}

// ── Design notes as they were at a version / on an idea branch ─────────────
function notesAt(ref, file) {
  if (!file) return null;
  try {
    const t = JSON.parse(git('show', `${ref}:${file}`));
    const n = t.designNotes ?? [];
    const count = k => n.filter(x => x.kind === k).length;
    return {
      assumed: count('assumed'),
      added: count('added'),
      open: count('open'),
      waiting: n.filter(x => x.kind !== 'added' && x.status === 'waiting').length,
      ids: n.map(x => x.id)
    };
  } catch {
    return null; // file not there at that point
  }
}

// ── Commit messages for people ─────────────────────────────────────────────
// Commit messages are written for developers: "fix: every ticket in the DEV
// banner now tells ... (long)". The workspace shows a type and the first
// sentence as a one-line headline; the rest is the detail behind a click.
function readable(c, key) {
  const m = c.subject.match(/^(\w+)(\([^)]*\))?!?:\s*(.*)$/);
  const type = m ? m[1].toLowerCase() : '';
  const text = (m ? m[3] : c.subject).trim();
  const cut = text.search(/(?<=[a-z0-9)'"])\.\s|;\s/i);
  const headline = (cut > 0 ? text.slice(0, cut) : text).replace(/\.$/, '');
  const ticketFiles = c.files.filter(f => f.startsWith('public/tickets/') && f !== 'public/tickets/index.json').length;
  const named = new RegExp(`\\b${key}\\b`, 'i').test(c.text);
  return {
    sha: c.sha.slice(0, 8),
    date: c.date.slice(0, 10),
    kind: { feat: 'New', fix: 'Fix', docs: 'Docs', chore: 'Chores', refactor: 'Tidy-up', style: 'Look' }[type] ?? 'Change',
    headline: headline.charAt(0).toUpperCase() + headline.slice(1),
    detail: cut > 0 ? text.slice(cut + 1).trim() : '',
    // a sweep across many tickets that does not name this one: shown apart
    bulk: !named && ticketFiles > 3 ? ticketFiles : 0,
    subject: c.subject
  };
}

// ── Versions registry, checked against git ─────────────────────────────────
function checkVersions(registry, commitsByKey, proto = {}) {
  const problems = [];
  const tags = new Set(git('tag', '--list', 'proto/*').split('\n').filter(Boolean));
  for (const v of registry.versions) {
    if (!tags.has(v.tag)) {
      problems.push(`${v.ticket} v${v.version}: tag ${v.tag} not found`);
      v.check = 'missing-tag';
      continue;
    }
    const tagSha = git('rev-list', '-n', '1', v.tag).trim();
    v.check = tagSha === v.commit ? 'ok' : 'tag-moved';
    if (v.check !== 'ok') problems.push(`${v.ticket} v${v.version}: tag points at ${tagSha.slice(0, 8)}, registry says ${v.commit.slice(0, 8)}`);
    // Only changes that can alter what the prototype shows: app code, the
    // ticket files, mock data. A commit that only touches scripts or docs and
    // names the ticket in its message is not a change to the screen.
    const later = (commitsByKey[v.ticket] ?? []).filter(c => c.date > v.date && touchesScreen(c));
    v.notes = notesAt(v.commit, proto[v.ticket]?.file);
    v.changesSince = later.map(c => ({ sha: c.sha.slice(0, 8), date: c.date.slice(0, 10), subject: c.subject }));
  }
  // Proposals are branches (proto-version.mjs): how far each one is from main.
  const branches = new Set(git('branch', '--list', 'idea/*', '--format=%(refname:short)').split('\n').filter(Boolean));
  for (const p of registry.proposals) {
    if (!p.branch) continue;
    p.branchExists = branches.has(p.branch);
    p.ahead = p.branchExists ? Number(git('rev-list', '--count', `main..${p.branch}`).trim()) : 0;
    p.notes = p.branchExists ? notesAt(p.branch, proto[p.ticket]?.file) : null;
    if (!p.branchExists && p.status === 'open') problems.push(`${p.id}: branch ${p.branch} not found`);
  }
  return problems;
}

// ── Main ────────────────────────────────────────────────────────────────────
const proto = loadPrototypeTickets();
const commits = loadCommits();
const registryFile = join(OUT_DIR, 'versions.json');
const registry = existsSync(registryFile)
  ? JSON.parse(readFileSync(registryFile, 'utf8'))
  : { versions: [], proposals: [] };

let jira = { jql: null, issues: [], error: null };
const ONE = (() => { const i = process.argv.indexOf('--key'); return i > 0 ? String(process.argv[i + 1] ?? '').trim().toUpperCase() : ''; })();
if (ONE && !/^[A-Z]+-\d+$/.test(ONE)) { console.error(`[workspace] --key needs a ticket key like BMPCC-22395, not "${ONE}"`); process.exit(2); }
// --offline (used by proto-version.mjs): reuse the last Jira snapshot.
try {
  if (process.argv.includes('--offline')) throw new Error('offline run');
  if (ONE) {
    // One ticket into the last snapshot; everything else stays.
    const prev = existsSync(join(OUT_DIR, 'jira.json')) ? JSON.parse(readFileSync(join(OUT_DIR, 'jira.json'), 'utf8')) : null;
    if (!prev) throw new Error('no snapshot yet; run a full sync first');
    const tokenFile = join(homedir(), '.jira_pat');
    if (!existsSync(tokenFile)) throw new Error('~/.jira_pat missing');
    const fresh = (await jiraSearch(readFileSync(tokenFile, 'utf8').trim(), `key = ${ONE}`)).map(toIssue);
    if (!fresh.length) throw new Error(`${ONE} not found in Jira`);
    jira = { jql: prev.jql, issues: [...prev.issues.filter(i => i.key !== ONE), ...fresh], error: null };
  } else {
    jira = { ...(await loadJira(Object.keys(proto))), error: null };
  }
} catch (e) {
  jira.error = String(e.message ?? e);
  const prev = existsSync(join(OUT_DIR, 'jira.json')) ? JSON.parse(readFileSync(join(OUT_DIR, 'jira.json'), 'utf8')) : null;
  if (prev) jira = { jql: prev.jql, issues: prev.issues, error: jira.error };
  if (jira.error !== 'offline run') console.warn(`[workspace] Jira not reached (${jira.error}); kept the previous Jira snapshot.`);
}

// PI plans (Confluence open points). Kept from the last snapshot when offline
// or when Confluence is not reached, so a bad sync never empties the plan.
const prevJira = existsSync(join(OUT_DIR, 'jira.json')) ? JSON.parse(readFileSync(join(OUT_DIR, 'jira.json'), 'utf8')) : null;
let openPoints = prevJira?.openPoints ?? [];
let openPointsFresh = false;
if (!process.argv.includes('--offline') && !ONE) {
  try {
    openPoints = await loadOpenPoints();
    openPointsFresh = true;
  } catch (e) {
    console.warn(`[workspace] Confluence open points not read (${e.message ?? e}); kept the previous plan.`);
  }
}

const keys = new Set([...Object.keys(proto), ...jira.issues.map(i => i.key)]);
const commitsByKey = {};
for (const key of keys) {
  const list = commitsFor(key, proto[key]?.file, commits);
  if (list.length) commitsByKey[key] = list;
}
const problems = checkVersions(registry, commitsByKey, proto);

const repo = {};
for (const key of keys) {
  const p = proto[key];
  const list = commitsByKey[key] ?? [];
  if (!p && !list.length) continue;
  repo[key] = {
    prototype: p ?? null,
    commitCount: list.length,
    lastChange: list[0]?.date.slice(0, 10) ?? null,
    commits: list.slice(0, 40).map(c => readable(c, key))
  };
}

// Per-AC picture sets (Compare tab): public/workspace/shots/<KEY>/<set>/shots.json,
// set = v<n> (frozen, version-build.mjs) or working (workspace-shots.mjs).
const SHOTS = join(OUT_DIR, 'shots');
if (existsSync(SHOTS)) {
  for (const key of readdirSync(SHOTS)) {
    const sets = {};
    for (const set of readdirSync(join(SHOTS, key))) {
      const f = join(SHOTS, key, set, 'shots.json');
      if (existsSync(f)) {
        const m = JSON.parse(readFileSync(f, 'utf8'));
        sets[set] = { takenAt: m.takenAt, acs: m.acs.map(a => ({ ac: a.ac, file: a.file, md5: a.md5, flagged: a.flags.length > 0 })) };
      }
    }
    if (!Object.keys(sets).length) continue;
    repo[key] ??= { prototype: proto[key] ?? null, commitCount: 0, lastChange: null, commits: [] };
    repo[key].shots = sets;
  }
}

mkdirSync(OUT_DIR, { recursive: true });
// Two files on purpose. data.json (repo facts + versions) is safe to publish:
// all of it is already in the repo. jira.json holds names and titles from the
// company Jira, so it is git-ignored and deleted from the deployed build
// (package.json deploy): the deployed link is public GitHub Pages and the
// password gate only hides screens, not files.
const data = {
  generatedAt: new Date().toISOString(),
  head: git('rev-parse', 'HEAD').trim().slice(0, 8),
  repo,
  versions: registry.versions,
  proposals: registry.proposals,
  problems
};
writeFileSync(join(OUT_DIR, 'data.json'), JSON.stringify(data, null, 1) + '\n');
if (!jira.error && ONE) {
  // Same snapshot time (the rest was not re-read); this ticket's own time noted.
  writeFileSync(
    join(OUT_DIR, 'jira.json'),
    JSON.stringify({ ...prevJira, issues: jira.issues, refreshed: { ...(prevJira?.refreshed ?? {}), [ONE]: new Date().toISOString() } }, null, 1) + '\n'
  );
} else if (!jira.error) {
  writeFileSync(
    join(OUT_DIR, 'jira.json'),
    JSON.stringify({ takenAt: new Date().toISOString(), jql: jira.jql, issues: jira.issues, openPoints }, null, 1) + '\n'
  );
} else if (openPointsFresh && prevJira) {
  // Jira down but the plan was read: keep the old Jira part, refresh the plan.
  writeFileSync(join(OUT_DIR, 'jira.json'), JSON.stringify({ ...prevJira, openPoints }, null, 1) + '\n');
}
console.log(
  `[workspace] ${openPoints.reduce((n, p) => n + p.rows.length, 0)} PI plan points${openPointsFresh ? '' : ' (kept)'}, ` +
  `${jira.issues.length} Jira issues,${Object.keys(proto).length} prototype tickets, ` +
    `${Object.keys(repo).length} with repo history, ${registry.versions.length} versions, ` +
    `${registry.proposals.length} proposals, ${problems.length} problems -> ${OUT_DIR}/data.json`
);
if (problems.length) problems.forEach(p => console.log('  ! ' + p));
