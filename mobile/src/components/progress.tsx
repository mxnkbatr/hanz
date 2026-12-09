import { router } from "expo-router";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { View } from "react-native";
import Animated, { Easing, useAnimatedProps, useAnimatedStyle, useSharedValue, withDelay, withTiming } from "react-native-reanimated";
import Svg, { Circle } from "react-native-svg";

import { useCards } from "@/lib/cards";
import { STAGES, useGame, WORLDS, type Stage } from "@/lib/game";
import { useI18n } from "@/lib/i18n";
import { usePrefs } from "@/lib/prefs";
import { dayNumber } from "@/lib/words";
import { radius, shadow, space, useTheme } from "@/theme";
import { Icon, Tap, Txt } from "./ui";

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

/* ------------------------------------------------------------------ level ring */

/** A ring that fills to `value` (0–1) around whatever sits inside it. */
export function ProgressRing({ value, size, stroke = 4, color, track, children }: { value: number; size: number; stroke?: number; color: string; track: string; children?: ReactNode }) {
  const r = (size - stroke) / 2;
  const len = 2 * Math.PI * r;
  const p = useSharedValue(0);
  useEffect(() => {
    p.set(withTiming(Math.max(0, Math.min(1, value)), { duration: 1000, easing: Easing.out(Easing.cubic) }));
  }, [value, p]);
  const props = useAnimatedProps(() => ({ strokeDashoffset: len * (1 - p.value) }));
  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
      <Svg width={size} height={size} style={{ position: "absolute", transform: [{ rotate: "-90deg" }] }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={track} strokeWidth={stroke} fill="none" />
        <AnimatedCircle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none" strokeLinecap="round" strokeDasharray={[len, len]} animatedProps={props} />
      </Svg>
      {children}
    </View>
  );
}

/* ------------------------------------------------------------------ next stage */

/** The first open stage without stars, following the worlds in order. */
export function useNextStage(): Stage | undefined {
  const game = useGame();
  const { level } = usePrefs();
  return useMemo(() => {
    for (const w of WORLDS) for (const s of STAGES[w]) if (game.isUnlocked(s, level) && !(game.stars[s.id] > 0)) return s;
    return undefined;
  }, [game, level]);
}

/** Home: pick up where you left off — next stage, world progress, today's cards. */
export function ContinueCard() {
  const c = useTheme();
  const { t } = useI18n();
  const game = useGame();
  const cards = useCards();
  const next = useNextStage();
  const world = next?.world ?? "hsk1";
  const stages = STAGES[world];
  const got = stages.reduce((a, s) => a + (game.stars[s.id] ?? 0), 0);
  const max = stages.length * 3;

  return (
    <View style={[{ marginHorizontal: space.xl, borderRadius: radius.xl, backgroundColor: c.card, padding: space.lg, gap: space.md }, shadow("#000", 8, 22, 0.07)]}>
      <Tap
        onPress={() => (next ? router.push({ pathname: "/game/[id]", params: { id: next.id } }) : router.navigate("/play"))}
        scaleTo={0.98}
        style={{ flexDirection: "row", alignItems: "center", gap: space.md }}
      >
        <ProgressRing value={max ? got / max : 0} size={58} stroke={5} color={c.seal} track={c.cardAlt}>
          <Txt v="h3" color={c.seal}>
            {next ? next.index + 1 : "★"}
          </Txt>
        </ProgressRing>
        <View style={{ flex: 1, gap: 2 }}>
          <Txt v="label" color={c.seal}>
            {t("pr_continue")}
          </Txt>
          <Txt v="h3">{next ? `${world.toUpperCase()} · ${t("g_stage").replace("{n}", String(next.index + 1))}` : t("pr_all_done")}</Txt>
          <Txt v="caption" muted>
            {t("pr_world").replace("{got}", String(got)).replace("{max}", String(max))}
          </Txt>
        </View>
        <View style={[{ width: 46, height: 46, borderRadius: 23, backgroundColor: c.seal, alignItems: "center", justifyContent: "center" }, shadow(c.seal, 8, 16, 0.35)]}>
          <Icon ios="play.fill" md="play_arrow" size={20} color="#fff" />
        </View>
      </Tap>
      <View style={{ flexDirection: "row", gap: space.sm }}>
        {[
          { ios: "flame.fill", md: "local_fire_department", color: "#FF7A1A", text: t("g_streak").replace("{n}", String(game.streak)), go: () => router.navigate("/play") },
          { ios: "rectangle.stack.fill", md: "style", color: "#0EA5A4", text: t("c_due").replace("{n}", String(cards.dueCount)), go: () => router.push("/game/cards") },
          { ios: "pencil.and.scribble", md: "draw", color: c.ink, text: t("w_title"), go: () => router.push("/game/write") },
        ].map((x) => (
          <Tap key={x.ios} onPress={x.go} style={{ flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 5, height: 36, borderRadius: radius.pill, backgroundColor: c.cardAlt }}>
            <Icon ios={x.ios as never} md={x.md as never} size={14} color={x.color} />
            <Txt v="caption" numberOfLines={1}>
              {x.text}
            </Txt>
          </Tap>
        ))}
      </View>
    </View>
  );
}

/* ------------------------------------------------------------------ week chart */

const MN_DAYS = ["Ня", "Да", "Мя", "Лх", "Пү", "Ба", "Бя"];
const EN_DAYS = ["S", "M", "T", "W", "T", "F", "S"];

function Bar({ value, max, today, label, delay }: { value: number; max: number; today: boolean; label: string; delay: number }) {
  const c = useTheme();
  const h = useSharedValue(0);
  const target = max ? Math.max(value ? 0.08 : 0.03, value / max) : 0.03;
  useEffect(() => {
    h.set(withDelay(delay, withTiming(target, { duration: 700, easing: Easing.out(Easing.cubic) })));
  }, [target, delay, h]);
  const anim = useAnimatedStyle(() => ({ height: `${h.value * 100}%` }));
  return (
    <View style={{ flex: 1, alignItems: "center", gap: 6 }}>
      <Txt v="caption" muted style={{ fontSize: 10, height: 13 }}>
        {value || ""}
      </Txt>
      <View style={{ height: 84, width: "70%", justifyContent: "flex-end" }}>
        <Animated.View style={[{ width: "100%", borderRadius: 8, backgroundColor: today ? c.seal : value ? c.ink : c.cardAlt }, anim]} />
      </View>
      <Txt v="caption" color={today ? c.seal : c.muted} style={{ fontWeight: today ? "800" : "600" }}>
        {label}
      </Txt>
    </View>
  );
}

/** The last seven days of XP, today in seal red, with the week's total. */
export function WeekChart() {
  const c = useTheme();
  const { t, lang } = useI18n();
  const { days } = useGame();
  // The clock is read once, when the chart appears.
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

  return (
    <View style={[{ marginHorizontal: space.xl, borderRadius: radius.xl, backgroundColor: c.card, padding: space.lg, gap: space.md }, shadow("#000", 8, 22, 0.06)]}>
      <View style={{ flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between" }}>
        <View>
          <Txt v="label" muted>
            {t("pr_week")}
          </Txt>
          <Txt v="h2">{total} XP</Txt>
        </View>
        <View style={{ flexDirection: "row", gap: 3 }}>
          {week.map((w) => (
            <Icon key={w.d} ios="flame.fill" md="local_fire_department" size={14} color={w.xp ? "#FF7A1A" : c.cardAlt} />
          ))}
        </View>
      </View>
      <View style={{ flexDirection: "row" }}>
        {week.map((w, i) => (
          <Bar key={w.d} value={w.xp} max={max} today={w.d === today} label={w.label} delay={i * 60} />
        ))}
      </View>
      <Txt v="caption" muted>
        {t("pr_active").replace("{n}", String(active))}
      </Txt>
    </View>
  );
}
