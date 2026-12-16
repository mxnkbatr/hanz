import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import { quizQuestions, quizTests, shuffleIndices, type QuizTestQuestion } from "@/shared";
import { dayNumber } from "./words";

/* ------------------------------------------------------------------ question bank */

/** One playable question, whatever bank it came from. */
export type GameQ = {
  id: string;
  prompt: string;
  options: string[];
  correct: number;
};

export const WORLDS = ["hsk1", "hsk2", "hsk3", "hsk4", "hsk5", "hsk6"] as const;
export type WorldId = (typeof WORLDS)[number];
export const STAGE_SIZE = 10;

/** The academy's HSK tests, minus the reading-passage questions (too long for a game card). */
function worldQuestions(w: WorldId): GameQ[] {
  return quizTests[w]
    .map((q: QuizTestQuestion, i: number) => ({ q, i }))
    .filter(({ q }) => q.passage == null)
    .map(({ q, i }) => ({ id: `${w}:${i}`, prompt: q.prompt, options: q.options, correct: q.correct }));
}

export type Stage = { id: string; world: WorldId; index: number; questions: GameQ[] };

/** Each world is cut into stages of ten, in the test's own order (easier first). */
export const STAGES: Record<WorldId, Stage[]> = Object.fromEntries(
  WORLDS.map((w) => {
    const qs = worldQuestions(w);
    const stages: Stage[] = [];
    for (let i = 0; i * STAGE_SIZE < qs.length; i++) {
      const chunk = qs.slice(i * STAGE_SIZE, (i + 1) * STAGE_SIZE);
      if (chunk.length >= 5) stages.push({ id: `${w}-${i + 1}`, world: w, index: i, questions: chunk });
    }
    return [w, stages];
  }),
) as Record<WorldId, Stage[]>;

export function findStage(id: string) {
  const world = id.split("-")[0] as WorldId;
  return STAGES[world]?.find((s) => s.id === id);
}

/** Shuffle the answers of each question so a replay isn't memorised by position. */
export function shuffled(q: GameQ): GameQ {
  const order = shuffleIndices(q.options.length);
  return { ...q, options: order.map((i) => q.options[i]), correct: order.indexOf(q.correct) };
}

/** Hanzi ↔ meaning pairs for the speed round and the memory game. */
export function wordPairs(lang: "mn" | "en") {
  return quizQuestions
    .filter((q) => q.kind === "meaning")
    .map((q) => ({ id: q.id, hanzi: q.hanzi, pinyin: q.pinyin, meaning: q.options[q.correct][lang] }));
}

/** Speed round: easy HSK1–2 questions plus the word cards, shuffled. */
export function speedQuestions(lang: "mn" | "en"): GameQ[] {
  const words = quizQuestions.map((q) => ({
    id: q.id,
    prompt: q.kind === "meaning" ? q.hanzi : `${q.hanzi} — pinyin?`,
    options: q.options.map((o) => o[lang]),
    correct: q.correct,
  }));
  const pool = [...words, ...worldQuestions("hsk1"), ...worldQuestions("hsk2")];
  return shuffleIndices(pool.length).map((i) => shuffled(pool[i]));
}

/** Only the Chinese characters of a prompt, for text-to-speech. */
export const hanziOnly = (s: string) => s.replace(/[^㐀-鿿]/g, "");

/* ------------------------------------------------------------------ scoring */

export const MAX_HEARTS = 3;
export const QUESTION_SECONDS = 15;

/** Points for one right answer: base, combo multiplier (up to ×3), and speed bonus. */
export function pointsFor(combo: number, secondsLeft: number) {
  const mult = Math.min(3, 1 + Math.floor(combo / 3));
  return { points: (10 + Math.round(secondsLeft)) * mult, mult };
}

export function starsFor(correct: number, total: number) {
  const r = correct / total;
  return r >= 0.9 ? 3 : r >= 0.7 ? 2 : r >= 0.5 ? 1 : 0;
}

/** Player level from XP: each level needs a little more than the last. */
export function levelFromXp(xp: number) {
  let level = 1;
  let need = 100;
  let rest = xp;
  while (rest >= need) {
    rest -= need;
    level += 1;
    need = 100 + (level - 1) * 50;
  }
  return { level, into: rest, need };
}

/* ------------------------------------------------------------------ saved progress */

type Progress = {
  xp: number;
  /** Best stars per stage id. */
  stars: Record<string, number>;
  bestSpeed: number;
  /** Fewest seconds to clear the memory game; 0 = never. */
  bestMatch: number;
  streak: number;
  lastDay: number;
  /** XP earned per day (day number → XP), last 60 days, for the activity chart. */
  days: Record<string, number>;
  /** Reward chests already opened on the adventure path. */
  chests: string[];
};

const EMPTY: Progress = { xp: 0, stars: {}, bestSpeed: 0, bestMatch: 0, streak: 0, lastDay: 0, days: {}, chests: [] };

/** XP inside a reward chest. */
export const CHEST_XP = 30;

/** Adds today's XP and drops days older than 60. */
function logDay(days: Record<string, number>, n: number) {
  const today = dayNumber();
  const next: Record<string, number> = {};
  for (const [d, v] of Object.entries(days)) if (Number(d) > today - 60) next[d] = v;
  next[today] = (next[today] ?? 0) + n;
  return next;
}
const KEY = "hanz-game-v1";

type Ctx = Progress & {
  ready: boolean;
  /** Adds XP and counts today toward the streak; returns the level reached. */
  addXp: (n: number) => void;
  finishStage: (id: string, stars: number) => void;
  setBestSpeed: (score: number) => boolean;
  setBestMatch: (seconds: number) => boolean;
  totalStars: number;
  isUnlocked: (stage: Stage, placementLevel: number | null) => boolean;
  openChest: (id: string) => void;
};

const GameCtx = createContext<Ctx | null>(null);

export function GameProvider({ children }: { children: ReactNode }) {
  const [p, setP] = useState<Progress>(EMPTY);
  const [ready, setReady] = useState(false);
  const loaded = useRef(false);

  useEffect(() => {
    void AsyncStorage.getItem(KEY).then((json) => {
      try {
        if (json) setP({ ...EMPTY, ...(JSON.parse(json) as Partial<Progress>) });
      } catch {
        /* start fresh */
      }
      loaded.current = true;
      setReady(true);
    });
  }, []);

  const value = useMemo<Ctx>(() => {
    const save = (fn: (cur: Progress) => Progress) =>
      setP((cur) => {
        const next = fn(cur);
        if (loaded.current) void AsyncStorage.setItem(KEY, JSON.stringify(next));
        return next;
      });

    // Playing on consecutive days builds the streak; a missed day resets it to 1.
    const touchDay = (cur: Progress): Progress => {
      const today = dayNumber();
      if (cur.lastDay === today) return cur;
      return { ...cur, lastDay: today, streak: cur.lastDay === today - 1 ? cur.streak + 1 : 1 };
    };

    return {
      ...p,
      ready,
      addXp: (n) => save((cur) => ({ ...touchDay(cur), xp: cur.xp + n, days: logDay(cur.days ?? {}, n) })),
      openChest: (id) =>
        save((cur) => ((cur.chests ?? []).includes(id) ? cur : { ...touchDay(cur), chests: [...(cur.chests ?? []), id], xp: cur.xp + CHEST_XP, days: logDay(cur.days ?? {}, CHEST_XP) })),
      finishStage: (id, stars) => save((cur) => ({ ...cur, stars: { ...cur.stars, [id]: Math.max(cur.stars[id] ?? 0, stars) } })),
      setBestSpeed: (score) => {
        const best = score > p.bestSpeed;
        if (best) save((cur) => ({ ...cur, bestSpeed: score }));
        return best;
      },
      setBestMatch: (seconds) => {
        const best = !p.bestMatch || seconds < p.bestMatch;
        if (best) save((cur) => ({ ...cur, bestMatch: seconds }));
        return best;
      },
      totalStars: Object.entries(p.stars).reduce((a, [k, b]) => (k.startsWith("write-") ? a : a + b), 0),
      // A stage opens when the one before it has a star. A whole world opens when the
      // previous world's first stage is cleared, or straight away up to the placement level.
      isUnlocked: (stage, placementLevel) => {
        const w = WORLDS.indexOf(stage.world);
        if (stage.index > 0) return (p.stars[STAGES[stage.world][stage.index - 1].id] ?? 0) > 0;
        if (w === 0) return true;
        if (placementLevel && w + 1 <= placementLevel) return true;
        const prev = STAGES[WORLDS[w - 1]];
        return prev.some((s) => (p.stars[s.id] ?? 0) > 0) && (p.stars[prev[prev.length - 1].id] ?? 0) > 0;
      },
    };
  }, [p, ready]);

  return <GameCtx.Provider value={value}>{children}</GameCtx.Provider>;
}

export function useGame() {
  const ctx = useContext(GameCtx);
  if (!ctx) throw new Error("useGame outside GameProvider");
  return ctx;
}
