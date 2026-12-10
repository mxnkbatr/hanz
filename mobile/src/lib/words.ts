import { quizQuestions } from "@/shared";

/** Words with a meaning to show: the "what does it mean" questions of the HSK quiz. */
const WORDS = quizQuestions.filter((q) => q.kind === "meaning");

/** Local calendar day number, so the word changes at the phone's midnight. */
export function dayNumber(d = new Date()) {
  return Math.floor((d.getTime() - d.getTimezoneOffset() * 60_000) / 86_400_000);
}

/** Same word for everyone on the same day. */
export function wordFor(d = new Date()) {
  return WORDS[dayNumber(d) % WORDS.length];
}

/** The word's place in the list, shown as «№248». */
export function wordNumber(d = new Date()) {
  return (dayNumber(d) % WORDS.length) + 1;
}

export function meaningOf(word: (typeof WORDS)[number], lang: "mn" | "en") {
  return word.options[word.correct]?.[lang] ?? "";
}
