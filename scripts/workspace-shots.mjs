/**
 * workspace-shots.mjs - pictures of every AC of a ticket on the WORKING COPY
 * (the dev server, npm start), for the workspace Compare tab: "what changed
 * since v1" = v1's pictures next to these.
 *
 *   npm run workspace:shots -- BMPCC-22666
 *
 * Writes public/workspace/shots/<KEY>/working/ (git-ignored) and refreshes the
 * workspace data. Frozen versions get theirs from scripts/version-build.mjs.
 */
import { execFileSync } from 'child_process';
import { join } from 'path';

const key = process.argv[2]?.toUpperCase();
if (!key) {
  console.error('Usage: npm run workspace:shots -- <TICKET-ID>');
  process.exit(1);
}
const out = join('public', 'workspace', 'shots', key, 'working');
try {
  execFileSync('node', ['scripts/review-shots.mjs', key, '--out', out], { stdio: 'inherit', env: { ...process.env, NO_OPEN: '1' } });
} catch {
  console.log('[workspace-shots] some ACs were flagged; pictures were still taken.');
}
execFileSync('node', ['scripts/workspace-sync.mjs', '--offline'], { stdio: 'inherit' });
