// Rules behind the dark mode setting. Kept pure so they can be tested and
// reused: the account's saved choice wins over a stale device, but a member
// who has never picked one keeps whatever this browser already had.
export const THEME_KEY = "vexil-theme";
export const LEGACY_THEME_KEY = "codex-theme";

export function resolveTheme(server: boolean | null, local: boolean): boolean {
  return server ?? local;
}

// Only write to the account when the choice actually differs from what is stored.
export function shouldStoreTheme(server: boolean | null, next: boolean): boolean {
  return next !== server;
}

// Reads this browser's saved choice. Signed-out visitors live entirely here.
export function readStoredTheme(): boolean {
  const raw =
    localStorage.getItem(THEME_KEY) ?? localStorage.getItem(LEGACY_THEME_KEY);
  return raw === "dark";
}

// Puts this browser's saved choice on the page. Every route needs this, not only
// the ones that render the header, so the choice holds site-wide.
export function applyStoredTheme(): boolean {
  const dark = readStoredTheme();
  document.documentElement.classList.toggle("dark", dark);
  return dark;
}
