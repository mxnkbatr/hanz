import type { Href } from "expo-router";
import { useMemo } from "react";

import { loc } from "@/shared";
import { useContent } from "./content";
import { useI18n } from "./i18n";
import { usePrefs } from "./prefs";
import { dayNumber, meaningOf, wordFor } from "./words";

export type InboxItem = {
  id: string;
  kind: "news" | "seats" | "start" | "daily";
  title: string;
  body: string;
  /** For ordering, newest first. */
  at: number;
  href: Href;
};

/** "2026.03.01" or "2026-03-01" → ms; unknown → 0. */
function parseDate(s?: string) {
  if (!s) return 0;
  const t = Date.parse(s.replace(/\./g, "-"));
  return Number.isNaN(t) ? 0 : t;
}

/**
 * The bell's list, built from content the app already has: today's word, fresh
 * news, courses about to start or nearly full. No server needed; "unread" is
 * whatever this phone hasn't opened the list on yet.
 */
export function useInbox() {
  const { news, courses } = useContent();
  const { t, lang } = useI18n();
  const { seen } = usePrefs();

  return useMemo(() => {
    const items: InboxItem[] = [];
    const today = new Date();
    const midnight = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();

    const w = wordFor(today);
    if (w) {
      items.push({
        id: `daily:${dayNumber(today)}`,
        kind: "daily",
        title: `${t("a_daily")} · ${w.hanzi}`,
        body: `${w.pinyin} — ${meaningOf(w, lang)}`,
        at: midnight + 9 * 3600_000,
        href: "/",
      });
    }

    for (const n of news.slice(0, 8)) {
      items.push({
        id: `news:${n.id}`,
        kind: "news",
        title: loc(lang, t, n.title, n.titleKey),
        body: loc(lang, t, n.excerpt, n.excerptKey),
        at: parseDate(n.date),
        href: { pathname: "/news/[id]", params: { id: n.id } },
      });
    }

    for (const c of courses) {
      const name = c.level ? `HSK ${c.level}` : loc(lang, t, c.title, c.titleKey);
      const href: Href = { pathname: "/course/[id]", params: { id: c.id } };
      const start = parseDate(c.startDate);
      if (start && start >= midnight) {
        items.push({
          id: `start:${c.id}:${c.startDate}`,
          kind: "start",
          title: t("a_in_start_t").replace("{c}", name),
          body: t("a_in_start_d").replace("{d}", c.startDate!),
          at: start,
          href,
        });
      }
      if (c.seatsLeft != null && c.seatsLeft > 0 && c.seatsLeft <= 5) {
        items.push({
          id: `seats:${c.id}:${c.seatsLeft}`,
          kind: "seats",
          title: t("a_in_seats_t").replace("{c}", name),
          body: t("a_in_seats_d").replace("{n}", String(c.seatsLeft)),
          // Keep "nearly full" near the top while it lasts.
          at: midnight,
          href,
        });
      }
    }

    items.sort((a, b) => b.at - a.at);
    const unread = items.filter((i) => !seen.includes(i.id)).length;
    return { items, unread, seen };
  }, [news, courses, t, lang, seen]);
}
