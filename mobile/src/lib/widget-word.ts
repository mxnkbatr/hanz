import { HSK1_WORDS, type Word } from "./vocab";

/** The word of the day: the same for everyone on a given local date, cycling through HSK 1 in a mixed order. */
export function wordForDay(date: Date): Word {
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000);
  const n = HSK1_WORDS.length;
  // 37 is coprime with the list length, so every word comes up once per cycle.
  return HSK1_WORDS[(((day * 37) % n) + n) % n];
}
