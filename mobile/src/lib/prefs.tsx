import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { Appearance } from "react-native";

export type ThemeMode = "system" | "light" | "dark";

/** What the app remembers about this person on this phone. */
type Prefs = {
  /** null until the first launch has been checked on disk. */
  onboarded: boolean | null;
  /** Level from the placement quiz, 1–6; null when not taken. */
  level: number | null;
  /** Morning "hanzi of the day" reminder. */
  reminder: boolean;
  theme: ThemeMode;
  /** Inbox items already seen (ids from lib/inbox). */
  seen: string[];
};

type Ctx = Prefs & {
  finishOnboarding: () => void;
  setLevel: (n: number) => void;
  setReminder: (on: boolean) => void;
  setTheme: (m: ThemeMode) => void;
  markSeen: (ids: string[]) => void;
};

const KEY = "hanz-prefs-v1";
const DEFAULTS: Prefs = { onboarded: null, level: null, reminder: false, theme: "system", seen: [] };
const PrefsCtx = createContext<Ctx | null>(null);

/** Native only: web's Appearance has no override, so the browser's setting rules there. */
export const themeOverrideSupported = typeof Appearance.setColorScheme === "function";

function applyTheme(m: ThemeMode) {
  if (themeOverrideSupported) Appearance.setColorScheme(m === "system" ? "unspecified" : m);
}

export function PrefsProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<Prefs>(DEFAULTS);

  useEffect(() => {
    void AsyncStorage.getItem(KEY).then((json) => {
      let saved: Partial<Prefs> = {};
      try {
        saved = json ? (JSON.parse(json) as Partial<Prefs>) : {};
      } catch {
        /* start over */
      }
      const next = { ...DEFAULTS, ...saved, onboarded: saved.onboarded ?? false };
      applyTheme(next.theme);
      setPrefs(next);
    });
  }, []);

  const value = useMemo<Ctx>(() => {
    const save = (patch: Partial<Prefs>) => {
      setPrefs((cur) => {
        const next = { ...cur, ...patch };
        void AsyncStorage.setItem(KEY, JSON.stringify(next));
        return next;
      });
    };
    return {
      ...prefs,
      finishOnboarding: () => save({ onboarded: true }),
      setLevel: (n) => save({ level: n, onboarded: true }),
      setReminder: (on) => save({ reminder: on }),
      setTheme: (m) => {
        applyTheme(m);
        save({ theme: m });
      },
      // Keep the list short: only the last 200 ids matter for the inbox.
      markSeen: (ids) => {
        const fresh = ids.filter((id) => !prefs.seen.includes(id));
        if (fresh.length) save({ seen: [...prefs.seen, ...fresh].slice(-200) });
      },
    };
  }, [prefs]);

  return <PrefsCtx.Provider value={value}>{children}</PrefsCtx.Provider>;
}

export function usePrefs() {
  const ctx = useContext(PrefsCtx);
  if (!ctx) throw new Error("usePrefs outside PrefsProvider");
  return ctx;
}
