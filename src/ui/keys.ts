// Which keys stay with the browser and never reach a screen, so no screen can trap the keyboard. Owner: Cameron (lead).
const BROWSER_KEYS: ReadonlySet<string> = new Set(['Tab', 'F5', 'F11', 'F12']);

export interface KeyPress {
  readonly key: string;
  readonly ctrlKey: boolean;
  readonly metaKey: boolean;
  readonly altKey: boolean;
}

export function staysWithBrowser(press: KeyPress): boolean {
  return press.ctrlKey || press.metaKey || press.altKey || BROWSER_KEYS.has(press.key);
}
