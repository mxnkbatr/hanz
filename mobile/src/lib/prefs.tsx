import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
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
  /** Daily goal in minutes, picked during onboarding. */
  goal: number;
  /** Reminder time, "HH:MM". */
  remindAt: string;
};

type Ctx = Prefs & {
  finishOnboarding: () => void;
  setLevel: (n: number) => void;
  setReminder: (on: boolean) => void;
  setTheme: (m: ThemeMode) => void;
  markSeen: (ids: string[]) => void;
  setPlan: (p: { goal?: number; remindAt?: string }) => void;
};

const KEY = "hanz-prefs-v1";
const DEFAULTS: Prefs = { onboarded: null, level: null, reminder: false, theme: "system", seen: [], goal: 10, remindAt: "09:00" };
const PrefsCtx = createContext<Ctx | null>(null);

/** Native only: web's Appearance has no override, so the browser's setting rules there. */
export const themeOverrideSupported = typeof Appearance.setColorScheme === "function";

function applyTheme(m: ThemeMode) {
  if (themeOverrideSupported) Appearance.setColorScheme(m === "system" ? "unspecified" : m);
}

export function PrefsProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<Prefs>(DEFAULTS);
  // Until the saved prefs are read, changes are held here instead of written:
  // writing then would replace the saved level and onboarding flag with defaults
  // (a cold start from a notification tap opens a screen that saves at once).
  const loaded = useRef(false);
  const pending = useRef<Partial<Prefs>>({});

  useEffect(() => {
    void AsyncStorage.getItem(KEY).then((json) => {
      let saved: Partial<Prefs> = {};
      try {
        saved = json ? (JSON.parse(json) as Partial<Prefs>) : {};
      } catch {
        /* start over */
      }
      const early = pending.current;
      const next: Prefs = {
        ...DEFAULTS,
        ...saved,
        ...early,
        onboarded: early.onboarded ?? saved.onboarded ?? false,
        seen: [...new Set([...(saved.seen ?? []), ...(early.seen ?? [])])].slice(-200),
      };
      loaded.current = true;
      pending.current = {};
      applyTheme(next.theme);
      setPrefs(next);
      if (Object.keys(early).length) void AsyncStorage.setItem(KEY, JSON.stringify(next));
    });
  }, []);

  const value = useMemo<Ctx>(() => {
    const save = (patch: Partial<Prefs>) => {
      if (!loaded.current) pending.current = { ...pending.current, ...patch };
      setPrefs((cur) => {
        const next = { ...cur, ...patch };
        if (loaded.current) void AsyncStorage.setItem(KEY, JSON.stringify(next));
        return next;
      });
    };
    return {
      ...prefs,
      finishOnboarding: () => save({ onboarded: true }),
      setLevel: (n) => save({ level: n, onboarded: true }),
      setReminder: (on) => save({ reminder: on }),
      setPlan: (p) => save(p),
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
