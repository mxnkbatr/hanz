import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

/** What the app remembers about this person on this phone. */
type Prefs = {
  /** null until the first launch has been checked on disk. */
  onboarded: boolean | null;
  /** Level from the placement quiz, 1–6; null when not taken. */
  level: number | null;
};

type Ctx = Prefs & {
  finishOnboarding: () => void;
  setLevel: (n: number) => void;
};

const KEY = "hanz-prefs-v1";
const PrefsCtx = createContext<Ctx | null>(null);

export function PrefsProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<Prefs>({ onboarded: null, level: null });

  useEffect(() => {
    void AsyncStorage.getItem(KEY).then((json) => {
      let saved: Partial<Prefs> = {};
      try {
        saved = json ? (JSON.parse(json) as Partial<Prefs>) : {};
      } catch {
        /* start over */
      }
      setPrefs({ onboarded: saved.onboarded ?? false, level: saved.level ?? null });
    });
  }, []);

  const value = useMemo<Ctx>(() => {
    const save = (next: Prefs) => {
      setPrefs(next);
      void AsyncStorage.setItem(KEY, JSON.stringify(next));
    };
    return {
      ...prefs,
      finishOnboarding: () => save({ ...prefs, onboarded: true }),
      setLevel: (n) => save({ ...prefs, level: n, onboarded: true }),
    };
  }, [prefs]);

  return <PrefsCtx.Provider value={value}>{children}</PrefsCtx.Provider>;
}

export function usePrefs() {
  const ctx = useContext(PrefsCtx);
  if (!ctx) throw new Error("usePrefs outside PrefsProvider");
  return ctx;
}
