// Home, «today» layout: the hero with the mascot and the next stage, and the
// week's streak squares. Colours follow the light/dark theme.
import { Image } from "expo-image";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, useColorScheme, View, type ViewStyle } from "react-native";
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";

import { useAuth } from "@/lib/auth";
import { useGame } from "@/lib/game";
import { useI18n } from "@/lib/i18n";
import { dayNumber } from "@/lib/words";
import { hanziSerif, night, shadow, useTheme } from "@/theme";
import { speakChinese } from "./daily-hanzi";
import { useNextStage } from "./progress";
import { haptic, Icon, Tap, Txt } from "./ui";

const MASCOT = require("@/assets/images/mascot-hero.png");
/** Side margin and gap between home cards. */
export const EDGE = 16;
export const GAP = 14;

/** A home card: white on paper, graphite with a hairline in the dark. */
export function useCardStyle(): ViewStyle {
  const c = useTheme();
  const dark = useColorScheme() === "dark";
  return { marginHorizontal: EDGE, borderRadius: 28, backgroundColor: c.card, borderWidth: dark ? 1 : 0, borderColor: c.line, ...shadow("#000", 8, 24, dark ? 0 : 0.06) };
}

/* ------------------------------------------------------------------ header */

export function StreakPill() {
  const c = useTheme();
  const { t } = useI18n();
  const { streak } = useGame();
  return (
    <Tap
      onPress={() => router.navigate("/play")}
      accessibilityLabel={t("h_streak").replace("{n}", String(streak))}
      style={[{ height: 44, minWidth: 64, paddingHorizontal: 14, borderRadius: 22, backgroundColor: c.card, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6 }, shadow("#000", 4, 12, 0.08)]}
    >
      <Icon ios="flame" md="local_fire_department" size={16} color="#F59E0B" weight="semibold" />
      <Txt v="h3" style={{ fontSize: 15, lineHeight: 18 }}>
        {streak}
      </Txt>
    </Tap>
  );
}

/* ------------------------------------------------------------------ hero */

export function HeroToday({ y }: { y: SharedValue<number> }) {
  const c = useTheme();
  const { t } = useI18n();
  // Near-black at night, a white card on paper by day.
  const dark = useColorScheme() === "dark";
  const hero = dark
    ? { bg: night.bg, ink: night.ink, muted: night.muted, accent: night.redHi, mark: "rgba(255,255,255,0.05)", bubble: "#fff", bubbleInk: "#141414" }
    : { bg: c.card, ink: c.ink, muted: c.muted, accent: c.seal, mark: "rgba(229,38,43,0.06)", bubble: c.cardAlt, bubbleInk: c.ink };
  const { session } = useAuth();
  const next = useNextStage();
  const reduced = useReducedMotion();
  const [hour] = useState(() => new Date().getHours());
  const hello = hour < 11 ? t("h_morning") : hour < 18 ? t("h_hi") : t("h_evening");

  // A slow 3.5 s bob, a hop when tapped, and parallax while scrolling.
  const bob = useSharedValue(0);
  const hop = useSharedValue(1);
  useEffect(() => {
    if (reduced) return;
    bob.set(withRepeat(withSequence(withTiming(-6, { duration: 1750, easing: Easing.inOut(Easing.sin) }), withTiming(0, { duration: 1750, easing: Easing.inOut(Easing.sin) })), -1));
  }, [bob, reduced]);
  const art = useAnimatedStyle(() => ({
    transform: [
      { translateY: bob.value + interpolate(y.value, [-150, 0, 300], [-24, 0, 50], Extrapolation.CLAMP) },
      { scale: hop.value * interpolate(y.value, [-150, 0], [1.1, 1], Extrapolation.CLAMP) },
    ],
  }));
  const sun = useAnimatedStyle(() => ({ transform: [{ translateY: interpolate(y.value, [-150, 0, 300], [-8, 0, 80], Extrapolation.CLAMP) }] }));
  const poke = () => {
    hop.set(withSequence(withTiming(0.92, { duration: 90 }), withSpring(1, { damping: 5, stiffness: 300 })));
    haptic.soft();
    speakChinese("你好！");
  };

  const world = next?.world ?? "hsk1";
  const stageText = next ? t("h_stage").replace("{w}", `HSK ${world.replace(/\D/g, "")}`).replace("{n}", String(next.index + 1)) : t("pr_all_done");
  const go = () => {
    if (!session) router.navigate("/courses");
    else if (next) router.push({ pathname: "/game/[id]", params: { id: next.id } });
    else router.navigate("/play");
  };

  return (
    <View style={[{ marginHorizontal: EDGE, height: 330, borderRadius: 32, overflow: "hidden", backgroundColor: hero.bg, borderWidth: dark ? 1 : 0, borderColor: c.line }, shadow("#000", 16, 36, dark ? 0.18 : 0.08)]}>
      <Animated.View style={[{ position: "absolute", right: -70, top: 26, width: 280, height: 280, borderRadius: 140, backgroundColor: night.red }, sun]} />
      <Txt style={{ position: "absolute", left: -18, bottom: 40, fontSize: 230, lineHeight: 260, fontWeight: "900", fontFamily: hanziSerif, color: hero.mark }}>汉</Txt>
      <Animated.View style={[{ position: "absolute", right: -26, bottom: 66, width: 210, height: 246 }, art]}>
        <Pressable onPress={poke} style={{ flex: 1 }} accessibilityRole="button" accessibilityLabel="Ханз mascot">
          <Image source={MASCOT} style={{ width: "100%", height: "100%" }} contentFit="cover" contentPosition="top center" transition={250} />
        </Pressable>
      </Animated.View>

      <View style={{ padding: 18, gap: 10 }} pointerEvents="box-none">
        <View style={{ alignSelf: "flex-start", maxWidth: "78%", paddingHorizontal: 12, paddingVertical: 8, borderRadius: 14, borderBottomLeftRadius: 4, backgroundColor: hero.bubble }}>
          <Txt v="small" color={hero.bubbleInk} numberOfLines={1} adjustsFontSizeToFit style={{ fontWeight: "800" }}>
            {hello}
          </Txt>
        </View>
        <View style={{ maxWidth: "62%" }}>
          <Txt color={hero.ink} style={{ fontSize: 30, lineHeight: 34, fontWeight: "900", letterSpacing: -0.5 }}>
            {t("h_t1")}
          </Txt>
          <Txt color={hero.accent} style={{ fontSize: 30, lineHeight: 34, fontWeight: "900", letterSpacing: -0.5 }}>
            {t("h_t2").replace("{n}", "5")}
          </Txt>
          <Txt color={hero.ink} style={{ fontSize: 30, lineHeight: 34, fontWeight: "900", letterSpacing: -0.5 }}>
            {t("h_t3")}
          </Txt>
        </View>
        <Txt v="small" color={hero.muted} style={{ maxWidth: "50%" }}>
          {t("h_sub")}
        </Txt>
      </View>

      <Tap
        onPress={go}
        scaleTo={0.97}
        accessibilityRole="button"
        style={[{ position: "absolute", left: 12, right: 12, bottom: 12, height: 60, borderRadius: 20, backgroundColor: night.red, flexDirection: "row", alignItems: "center", paddingLeft: 18, paddingRight: 8 }, shadow(night.red, 10, 22, 0.35)]}
      >
        <View style={{ flex: 1 }}>
          {session ? (
            <>
              <Txt style={{ fontSize: 11, lineHeight: 14, fontWeight: "800", letterSpacing: 1.2, textTransform: "uppercase" }} color="rgba(255,255,255,0.8)">
                {t("h_continue")}
              </Txt>
              <Txt v="h3" color="#fff">
                {stageText}
              </Txt>
            </>
          ) : (
            <Txt v="h3" color="#fff">
              {t("a_hero2_cta")}
            </Txt>
          )}
        </View>
        <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: "#fff", alignItems: "center", justifyContent: "center" }}>
          <Icon ios={session ? "play.fill" : "arrow.right"} md={session ? "play_arrow" : "arrow_forward"} size={18} color={night.red} weight="bold" />
        </View>
      </Tap>
    </View>
  );
}

/* ------------------------------------------------------------------ week */

const MN_DAYS = ["Да", "Мя", "Лх", "Пү", "Ба", "Бя", "Ня"];
const EN_DAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

/** Monday to Sunday: red tick on days played, a dashed outline for today. */
export function WeekCard() {
  const c = useTheme();
  const { lang, t } = useI18n();
  const { days, totalStars } = useGame();
  const card = useCardStyle();
  const [now] = useState(() => new Date());
  const today = dayNumber(now);
  const monday = today - ((now.getDay() + 6) % 7);
  const week = Array.from({ length: 7 }, (_, i) => monday + i);
  const xp = week.reduce((a, d) => a + (days[d] ?? 0), 0);
  const names = lang === "mn" ? MN_DAYS : EN_DAYS;
  return (
    <View style={[card, { padding: 18, gap: 14 }]}>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <Txt v="h3">{t("h_week")}</Txt>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
          <Txt v="caption" muted style={{ fontWeight: "700" }}>
            {xp} XP ·
          </Txt>
          <Icon ios="star.fill" md="star" size={11} color={c.gold} />
          <Txt v="caption" muted style={{ fontWeight: "700" }}>
            {totalStars}
          </Txt>
        </View>
      </View>
      <View style={{ flexDirection: "row", gap: 7 }}>
        {week.map((d, i) => {
          const played = (days[d] ?? 0) > 0;
          const isToday = d === today;
          return (
            <View key={d} style={{ flex: 1, alignItems: "center", gap: 6 }}>
              <View
                style={{
                  alignSelf: "stretch",
                  aspectRatio: 1,
                  borderRadius: 11,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: played ? c.seal : isToday ? "transparent" : c.cardAlt,
                  borderWidth: isToday && !played ? 1.5 : 0,
                  borderStyle: "dashed",
                  borderColor: c.seal,
                }}
              >
                {played ? <Icon ios="checkmark" md="check" size={15} color="#fff" weight="bold" /> : isToday ? <Txt style={{ color: c.seal, fontWeight: "900", fontSize: 15, lineHeight: 18 }}>!</Txt> : null}
              </View>
              <Txt v="caption" muted={!isToday} color={isToday ? c.ink : undefined} style={{ fontSize: 11, lineHeight: 13, fontWeight: isToday ? "800" : "600" }}>
                {names[i]}
              </Txt>
            </View>
          );
        })}
      </View>
    </View>
  );
}
