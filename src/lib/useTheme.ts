import { useCallback, useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useUser } from "@/lib/auth";
import { getThemePreference, saveThemePreference } from "@/lib/settings.functions";

const KEY = "vexil-theme";
const LEGACY_KEY = "codex-theme";

function applyTheme(dark: boolean) {
  document.documentElement.classList.toggle("dark", dark);
  localStorage.setItem(KEY, dark ? "dark" : "light");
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
    const saved =
      (localStorage.getItem(KEY) ?? localStorage.getItem(LEGACY_KEY)) === "dark";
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
        const toggledDuringSync = latest.current !== before;
        const next = toggledDuringSync
          ? (latest.current as boolean)
          : (darkMode ?? (before ?? false));
        applyTheme(next);
        latest.current = next;
        setDark(next);
        if (next !== darkMode) void save({ data: { darkMode: next } }).catch(() => {});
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
