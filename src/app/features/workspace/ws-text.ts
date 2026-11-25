// Ticket titles without what the card already says (split out of WorkspaceDataService).

/** Title without what the group already says: the epic name, "Claims Commercial - Baseline -", [FE][FNOL] tags (kept apart). */
export function cleanTitle(title: string, epicTitle: string | null): { text: string; tags: string[] } {
  const tags: string[] = [];
  const sep = '\\s*[-\u2013\u2014:]\\s*';
  let t = title.replace(/^\s*((\[[^\]]+\])\s*)+/, m => {
    tags.push(...(m.match(/\[([^\]]+)\]/g) ?? []).map(x => x.slice(1, -1)));
    return '';
  });
  const strip = (x: string) => x.replace(new RegExp(`^(${sep})+|(${sep})+$`, 'g'), '').trim();
  t = strip(t).replace(new RegExp(`^(Figma Design|UI\\/UX|UX\\/UI)${sep}`, 'i'), '');
  t = strip(t.replace(new RegExp(`^(Claims Commercial${sep})?(Baseline${sep})?`, 'i'), ''));
  if (epicTitle) {
    const e = strip(epicTitle.replace(new RegExp(`^(Claims Commercial${sep})?(Baseline${sep})?`, 'i'), ''));
    const without = e.length > 6 ? strip(t.replace(new RegExp(e.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'), '')) : t;
    if (without) t = without;
  }
  return { text: t || title, tags };
}

/** Jira display name "Saentree, Tanawitch (Allianz Technology ...)" -> "Tanawitch Saentree". */
export function personName(name: string | null | undefined): string {
  if (!name) return 'Unassigned';
  const [last, first] = name.replace(/\s*\(.*$/, '').split(',').map(x => x.trim());
  return first ? `${first} ${last}` : last;
}
