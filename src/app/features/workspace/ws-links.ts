// Where the team's links live, worked out from the page's own address so it
// is right on localhost, on the main link, on the Ideas link and inside a
// frozen version (.../v/<ticket>-vN/).
export function prototypeRoot(): string {
  const base = new URL(document.baseURI);
  const path = base.pathname.replace(/(exploration|(v|ideas)\/[^/]+)\/?$/, '');
  return `${base.origin}${path.endsWith('/') ? path : path + '/'}`;
}

export const ideasUrl = (): string => `${prototypeRoot()}exploration/`;
export const versionUrl = (path: string): string => `${prototypeRoot()}${path}`;
export const jiraUrl = (key: string): string => `https://jmp.allianz.net/browse/${key}`;

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
