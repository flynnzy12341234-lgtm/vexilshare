import { useCallback, useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useUser } from "@/lib/auth";
import { getThemePreference, saveThemePreference } from "@/lib/settings.functions";
import {
  THEME_KEY,
  readStoredTheme,
  resolveTheme,
  shouldStoreTheme,
} from "@/lib/theme-preference";

function applyTheme(dark: boolean) {
  document.documentElement.classList.toggle("dark", dark);
  localStorage.setItem(THEME_KEY, dark ? "dark" : "light");
}

// Dark mode follows the signed-in member across devices. Visitors who aren't
// signed in keep the choice saved in this browser, and a signed-in member's
// first visit adopts (then stores) whatever this device already had.
export function useTheme() {
  const { user } = useUser();
  const [dark, setDark] = useState<boolean | null>(null);
  const load = useServerFn(getThemePreference);
  const save = useServerFn(saveThemePreference);
  const latest = useRef<boolean | null>(null);
  const syncedFor = useRef<string | null>(null);

  useEffect(() => {
    const saved = readStoredTheme();
    document.documentElement.classList.toggle("dark", saved);
    latest.current = saved;
    setDark(saved);
  }, []);

  // Let a fresh sign-in sync again instead of trusting the previous account.
  useEffect(() => {
    if (!user) syncedFor.current = null;
  }, [user]);

  useEffect(() => {
    if (!user || dark === null) return;
    if (syncedFor.current === user.id) return;
    syncedFor.current = user.id;
    const before = latest.current;
    load()
      .then(({ darkMode }) => {
        // A toggle made while the fetch was in flight is the newer choice.
        const toggledDuringSync = latest.current !== before;
        const next = toggledDuringSync
          ? (latest.current as boolean)
          : resolveTheme(darkMode, before ?? false);
        applyTheme(next);
        latest.current = next;
        setDark(next);
        if (shouldStoreTheme(darkMode, next)) {
          void save({ data: { darkMode: next } }).catch(() => {});
        }
      })
      .catch(() => {
        syncedFor.current = null;
      });
  }, [user, dark, load, save]);

  const toggleTheme = useCallback(() => {
    if (dark === null) return;
    const next = !dark;
    applyTheme(next);
    latest.current = next;
    setDark(next);
    if (user && syncedFor.current === user.id) {
      void save({ data: { darkMode: next } }).catch(() => {});
    }
  }, [dark, user, save]);

  return { dark, toggleTheme };
}
