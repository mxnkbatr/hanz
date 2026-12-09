import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { HSK1_WORDS, type Word } from "./vocab";
import { dayNumber } from "./words";

/**
 * Spaced review (Leitner boxes). A word you remember moves up a box and comes
 * back after 1, 2, 4, 8 then 16 days; one you forget drops to box 1 and returns
 * the same day. New words are let in a few a day so the pile never swamps you.
 */
const INTERVAL = [0, 1, 2, 4, 8, 16]; // days, by box 0–5
export const NEW_PER_DAY = 10;
const MAX_REVIEW = 40;

type CardState = { box: number; due: number };
type Saved = { cards: Record<string, CardState>; newDay: number; newCount: number };
const EMPTY: Saved = { cards: {}, newDay: 0, newCount: 0 };
const KEY = "hanz-cards-v1";

type Ctx = {
  ready: boolean;
  /** Words due today (reviews first, then today's new ones). */
  today: () => Word[];
  dueCount: number;
  learned: number;
  /** remembered → up a box; forgotten → back to box 1, due today. */
  grade: (id: string, remembered: boolean) => void;
  /** How many come back tomorrow. */
  tomorrowCount: () => number;
};

const CardsCtx = createContext<Ctx | null>(null);

export function CardsProvider({ children }: { children: ReactNode }) {
  const [s, setS] = useState<Saved>(EMPTY);
  const [ready, setReady] = useState(false);
  const loaded = useRef(false);

  useEffect(() => {
    void AsyncStorage.getItem(KEY).then((json) => {
      try {
        if (json) setS({ ...EMPTY, ...(JSON.parse(json) as Partial<Saved>) });
      } catch {
        /* start fresh */
      }
      loaded.current = true;
      setReady(true);
    });
  }, []);

  const value = useMemo<Ctx>(() => {
    const now = dayNumber();
    const newLeft = Math.max(0, NEW_PER_DAY - (s.newDay === now ? s.newCount : 0));
    const due = HSK1_WORDS.filter((w) => s.cards[w.id] && s.cards[w.id].due <= now).sort((a, b) => s.cards[a.id].due - s.cards[b.id].due);
    const fresh = HSK1_WORDS.filter((w) => !s.cards[w.id]).slice(0, newLeft);

    return {
      ready,
      today: () => [...due.slice(0, MAX_REVIEW), ...fresh],
      dueCount: Math.min(due.length, MAX_REVIEW) + fresh.length,
      learned: Object.values(s.cards).filter((c) => c.box >= 3).length,
      grade: (id, remembered) =>
        setS((cur) => {
          const today = dayNumber();
          const was = cur.cards[id];
          const box = remembered ? Math.min(5, (was?.box ?? 1) + 1) : 1;
          const card: CardState = { box, due: today + (remembered ? INTERVAL[box] : 0) };
          const isNew = !was;
          const next: Saved = {
            cards: { ...cur.cards, [id]: card },
            newDay: today,
            newCount: (cur.newDay === today ? cur.newCount : 0) + (isNew ? 1 : 0),
          };
          if (loaded.current) void AsyncStorage.setItem(KEY, JSON.stringify(next));
          return next;
        }),
      tomorrowCount: () => Object.values(s.cards).filter((c) => c.due === now + 1).length,
    };
  }, [s, ready]);

  return <CardsCtx.Provider value={value}>{children}</CardsCtx.Provider>;
}

export function useCards() {
  const ctx = useContext(CardsCtx);
  if (!ctx) throw new Error("useCards outside CardsProvider");
  return ctx;
}
