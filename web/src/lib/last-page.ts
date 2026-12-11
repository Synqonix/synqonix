/** Remembers the last workspace page a person had open, so the app can reopen it. Stored per user, in this browser only. */
const key = (userId: string) => `synqonix-last-page:${userId}`;

/** Only workspace pages are worth returning to. */
export function isResumable(path: string): boolean {
  return /^\/w\/[^/]+(\/|\?|$)/.test(path);
}

export function saveLastPage(userId: string, path: string) {
  if (!isResumable(path)) return;
  try { localStorage.setItem(key(userId), path); } catch { /* storage unavailable */ }
}

export function readLastPage(userId: string): string | null {
  try {
    const v = localStorage.getItem(key(userId));
    return v && isResumable(v) ? v : null;
  } catch { return null; }
}
