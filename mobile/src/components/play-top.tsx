import { Image } from "expo-image";
import { useState } from "react";
import { useColorScheme, View } from "react-native";

import { levelFromXp, useGame } from "@/lib/game";
import { useI18n } from "@/lib/i18n";
import { dayNumber } from "@/lib/words";
import { hanziSerif, night, shadow, useTheme } from "@/theme";
import { useCardStyle } from "./home-today";
import { ProgressRing } from "./progress";
import { CountUp } from "./count-up";
import { Txt } from "./ui";

const MASCOT = require("@/assets/images/mascot-hero.png");
const EDGE = 16;

/* ------------------------------------------------------------------ player */

/** Near-black in both themes: avatar in the level ring, rank, level, and three numbers. */
export function PlayerCard() {
  const { t } = useI18n();
  const dark = useColorScheme() === "dark";
  const { xp, streak, totalStars } = useGame();
  const { level, into, need } = levelFromXp(xp);
  const rank = level >= 10 ? t("g_rank_3") : level >= 5 ? t("g_rank_2") : t("g_rank_1");
  const stats = [
    { n: String(streak), d: t("g_days_row"), color: "#F59E0B" },
    { n: `★ ${totalStars}`, d: t("g_stars"), color: "#FFD35C" },
    { n: String(xp), d: t("g_total_xp"), color: "#7DD3FC" },
  ];
  return (
    <View style={[{ marginHorizontal: EDGE, borderRadius: 28, padding: 16, gap: 14, overflow: "hidden", backgroundColor: night.bg, borderWidth: dark ? 1 : 0, borderColor: night.line }, shadow("#000", 12, 28, dark ? 0 : 0.18)]}>
      <Txt style={{ position: "absolute", right: -10, top: -30, fontSize: 150, lineHeight: 180, fontWeight: "900", fontFamily: hanziSerif, color: "rgba(229,38,43,0.22)" }}>玩</Txt>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
        <ProgressRing value={into / need} size={74} stroke={4} color="#F59E0B" track="rgba(255,255,255,0.14)">
          <View style={{ width: 62, height: 62, borderRadius: 31, overflow: "hidden", backgroundColor: "#E5262B" }}>
            <Image source={MASCOT} style={{ width: 62, height: 62 }} contentFit="cover" contentPosition={{ top: "-4%", left: "50%" }} />
          </View>
        </ProgressRing>
        <View style={{ flex: 1, gap: 2 }}>
          <Txt style={{ fontSize: 11, lineHeight: 14, fontWeight: "900", letterSpacing: 1.6, textTransform: "uppercase" }} color="#F59E0B">
            {rank}
          </Txt>
          <Txt color="#fff" style={{ fontSize: 24, lineHeight: 29, fontWeight: "900" }}>
            {t("g_level").replace("{n}", String(level))}
          </Txt>
          <Txt v="caption" color={night.muted}>
            {t("g_next_lvl").replace("{n}", String(need - into))}
          </Txt>
        </View>
      </View>
      <View style={{ flexDirection: "row", gap: 8 }}>
        {stats.map((s) => (
          <View key={s.d} style={{ flex: 1, padding: 12, borderRadius: 16, backgroundColor: "rgba(255,255,255,0.07)", gap: 2 }}>
            <CountUp text={s.n} color={s.color} style={{ fontSize: 18, lineHeight: 22, fontWeight: "900" }} />
            <Txt v="caption" color={night.muted} numberOfLines={2} style={{ fontSize: 11, lineHeight: 13 }}>
              {s.d}
            </Txt>
          </View>
        ))}
      </View>
    </View>
  );
}

/* ------------------------------------------------------------------ week */

const MN_DAYS = ["Ня", "Да", "Мя", "Лх", "Пү", "Ба", "Бя"];
const EN_DAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

/** This week's XP as seven bars: the best day in ink, today in red. */
export function WeekXp() {
  const c = useTheme();
  const { t, lang } = useI18n();
  const card = useCardStyle();
  const { days } = useGame();
  const [now] = useState(() => Date.now());
  const today = dayNumber(new Date(now));
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = today - 6 + i;
    const date = new Date(now - (6 - i) * 86_400_000);
    return { d, xp: days?.[d] ?? 0, label: (lang === "mn" ? MN_DAYS : EN_DAYS)[date.getDay()] };
  });
  const max = Math.max(...week.map((w) => w.xp), 1);
  const total = week.reduce((a, w) => a + w.xp, 0);
  const active = week.filter((w) => w.xp > 0).length;
  const best = week.reduce((a, w) => (w.xp > a.xp ? w : a), week[0]);
  const H = 96;
  return (
    <View style={[card, { padding: 16, gap: 14 }]}>
      <View style={{ flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between" }}>
        <View>
          <Txt style={{ fontSize: 11, lineHeight: 14, fontWeight: "800", letterSpacing: 1.4, textTransform: "uppercase" }} color={c.muted}>
            {t("pr_week")}
          </Txt>
          <Txt style={{ fontSize: 24, lineHeight: 30, fontWeight: "900" }}>{total} XP</Txt>
        </View>
        <Txt v="caption" color={c.seal} style={{ fontWeight: "800" }}>
          {t("g_week_active").replace("{n}", String(active))}
        </Txt>
      </View>
      <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 8 }}>
        {week.map((w) => {
          const isToday = w.d === today;
          const top = w.xp > 0 && (isToday || w.d === best.d);
          const h = w.xp > 0 ? Math.max(14, (w.xp / max) * H) : 8;
          return (
            <View key={w.d} style={{ flex: 1, alignItems: "center", gap: 6 }}>
              <View style={{ height: H + 18, justifyContent: "flex-end", alignItems: "center", alignSelf: "stretch" }}>
                {top ? (
                  <Txt v="caption" color={isToday ? c.seal : c.ink} style={{ fontWeight: "900", fontSize: 11, marginBottom: 4 }}>
                    {w.xp}
                  </Txt>
                ) : null}
                <View style={{ alignSelf: "stretch", height: h, borderRadius: 8, backgroundColor: isToday && w.xp ? c.seal : w.xp ? c.ink : c.cardAlt }} />
              </View>
              <Txt v="caption" muted={!isToday} color={isToday ? c.seal : undefined} style={{ fontSize: 11, fontWeight: isToday ? "900" : "600" }}>
                {w.label}
              </Txt>
            </View>
          );
        })}
      </View>
    </View>
  );
}
