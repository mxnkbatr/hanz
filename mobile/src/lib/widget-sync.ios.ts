// Fills the "Өдрийн ханз" widget with the next two weeks of words, one per
// day, switching at local midnight. Called when the app starts and after
// play, so the streak shown on the widget stays fresh.
import HanziWidget from "@/widgets/HanziWidget";
import { wordForDay } from "./widget-word";

export function syncHanziWidget(lang: "mn" | "en", streak: number) {
  try {
    const now = new Date();
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const label = lang === "mn" ? "ӨДРИЙН ХАНЗ" : "WORD OF THE DAY";
    const entries = Array.from({ length: 14 }, (_, i) => {
      const date = new Date(midnight.getFullYear(), midnight.getMonth(), midnight.getDate() + i);
      const w = wordForDay(date);
      return {
        // The first entry starts now so the widget changes at once.
        date: i === 0 ? now : date,
        // Streak only counts for today; later days show it as "keep going".
        props: { hanzi: w.hanzi, pinyin: w.pinyin, meaning: lang === "mn" ? w.mn : w.en, label, streak: i === 0 ? streak : 0 },
      };
    });
    HanziWidget.updateTimeline(entries);
  } catch {
    // Widgets are optional: an old iOS or a missing extension must never break the app.
  }
}
