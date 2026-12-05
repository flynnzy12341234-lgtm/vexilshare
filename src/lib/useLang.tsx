import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type Context, type ReactNode } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useUser } from "@/lib/auth";
import { getLanguagePreference, saveLanguagePreference } from "@/lib/settings.functions";
import { LANG_KEY, readStoredLang, resolveLang, shouldStoreLang, translate, type Lang, type MessageKey } from "@/lib/i18n";

type LangContextValue = {
  lang: Lang;
  setLang: (next: Lang) => void;
  t: (key: MessageKey, vars?: Record<string, string>) => string;
};

// Kept on globalThis so a hot reload of this file reuses the same context and
// the already-mounted provider still matches (otherwise pages blank after edits).
const g = globalThis as { __vexilLangContext?: Context<LangContextValue | null> };
const LangContext = (g.__vexilLangContext ??= createContext<LangContextValue | null>(null));

function applyLang(lang: Lang) {
  document.documentElement.lang = lang;
  try {
    localStorage.setItem(LANG_KEY, lang);
  } catch {
    // Private browsing etc. — the in-memory choice still works.
  }
}

// Language follows the signed-in member across devices. Visitors keep the
// choice saved in this browser, and a member's first visit adopts (then
// stores) whatever this device already had — same rule as dark mode.
export function LangProvider({ children }: { children: ReactNode }) {
  const { user } = useUser();
  const [lang, setLangState] = useState<Lang>("en");
  const load = useServerFn(getLanguagePreference);
  const save = useServerFn(saveLanguagePreference);
  const latest = useRef<Lang>("en");
  const syncedFor = useRef<string | null>(null);

  useEffect(() => {
    const saved = readStoredLang();
    document.documentElement.lang = saved;
    latest.current = saved;
    setLangState(saved);
  }, []);

  useEffect(() => {
    if (!user) syncedFor.current = null;
  }, [user]);

  useEffect(() => {
    if (!user || syncedFor.current === user.id) return;
    syncedFor.current = user.id;
    const before = latest.current;
    load()
      .then(({ language }) => {
        const changedDuringSync = latest.current !== before;
        const next = changedDuringSync ? latest.current : resolveLang(language, before);
        applyLang(next);
        latest.current = next;
        setLangState(next);
        if (shouldStoreLang(language, next)) {
          void save({ data: { language: next } }).catch(() => {});
        }
      })
      .catch(() => {
        syncedFor.current = null;
      });
  }, [user, load, save]);

  const setLang = useCallback(
    (next: Lang) => {
      applyLang(next);
      latest.current = next;
      setLangState(next);
      if (user && syncedFor.current === user.id) {
        void save({ data: { language: next } }).catch(() => {});
      }
    },
    [user, save],
  );

  const value = useMemo<LangContextValue>(
    () => ({ lang, setLang, t: (key, vars) => translate(lang, key, vars) }),
    [lang, setLang],
  );

  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}

export function useLang(): LangContextValue {
  const ctx = useContext(LangContext);
  if (!ctx) throw new Error("useLang must be used inside LangProvider");
  return ctx;
}
