// Home, «today» layout: dark hero with the mascot and the next stage, the
// week's streak squares, enrolment countdown, colour-coded HSK courses and
// counting stats. Colours come from the theme; the hero stays near-black in
// both themes.
import { Image } from "expo-image";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Linking, Pressable, ScrollView, useColorScheme, View, type ViewStyle } from "react-native";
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
import { useContent } from "@/lib/content";
import { useGame } from "@/lib/game";
import { useI18n } from "@/lib/i18n";
import { dayNumber } from "@/lib/words";
import { formatPrice, type CourseLive } from "@/shared";
import { hanziSerif, night, shadow, space, useTheme } from "@/theme";
import { coursePlans, durationLabel, openCourse, useCourseText } from "./course";
import { speakChinese } from "./daily-hanzi";
import { useCountUp } from "./game-ui";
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
  const { t } = useI18n();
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
    <View style={[{ marginHorizontal: EDGE, height: 330, borderRadius: 32, overflow: "hidden", backgroundColor: night.bg }, shadow("#000", 16, 36, 0.18)]}>
      <Animated.View style={[{ position: "absolute", right: -70, top: 26, width: 280, height: 280, borderRadius: 140, backgroundColor: night.red }, sun]} />
      <Txt style={{ position: "absolute", left: -18, bottom: 40, fontSize: 230, lineHeight: 260, fontWeight: "900", fontFamily: hanziSerif, color: "rgba(255,255,255,0.05)" }}>汉</Txt>
      <Animated.View style={[{ position: "absolute", right: -26, bottom: 66, width: 210, height: 246 }, art]}>
        <Pressable onPress={poke} style={{ flex: 1 }} accessibilityRole="button" accessibilityLabel="Ханз mascot">
          <Image source={MASCOT} style={{ width: "100%", height: "100%" }} contentFit="cover" contentPosition="top center" transition={250} />
        </Pressable>
      </Animated.View>

      <View style={{ padding: 18, gap: 10 }} pointerEvents="box-none">
        <View style={{ alignSelf: "flex-start", maxWidth: "78%", paddingHorizontal: 12, paddingVertical: 8, borderRadius: 14, borderBottomLeftRadius: 4, backgroundColor: "#fff" }}>
          <Txt v="small" color="#141414" numberOfLines={1} adjustsFontSizeToFit style={{ fontWeight: "800" }}>
            {hello}
          </Txt>
        </View>
        <View style={{ maxWidth: "62%" }}>
          <Txt color={night.ink} style={{ fontSize: 30, lineHeight: 34, fontWeight: "900", letterSpacing: -0.5 }}>
            {t("h_t1")}
          </Txt>
          <Txt color={night.redHi} style={{ fontSize: 30, lineHeight: 34, fontWeight: "900", letterSpacing: -0.5 }}>
            {t("h_t2").replace("{n}", "5")}
          </Txt>
          <Txt color={night.ink} style={{ fontSize: 30, lineHeight: 34, fontWeight: "900", letterSpacing: -0.5 }}>
            {t("h_t3")}
          </Txt>
        </View>
        <Txt v="small" color={night.muted} style={{ maxWidth: "58%" }}>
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

/* ------------------------------------------------------------------ enrolment */

function PulseDot() {
  const c = useTheme();
  const reduced = useReducedMotion();
  const s = useSharedValue(1);
  useEffect(() => {
    if (!reduced) s.set(withRepeat(withSequence(withTiming(1.9, { duration: 800 }), withTiming(1, { duration: 0 })), -1));
  }, [s, reduced]);
  const ring = useAnimatedStyle(() => ({ transform: [{ scale: s.value }], opacity: 1.9 - s.value }));
  return (
    <View style={{ width: 14, height: 14, alignItems: "center", justifyContent: "center" }}>
      <Animated.View style={[{ position: "absolute", width: 14, height: 14, borderRadius: 7, backgroundColor: c.seal, opacity: 0.4 }, ring]} />
      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: c.seal }} />
    </View>
  );
}

/** The HSK course with seats left whose class starts soonest (or the first one with seats). */
function pickEnrolment(courses: CourseLive[], now: number) {
  const open = courses.filter((x) => /^hsk\d$/.test(x.id) && (x.seatsLeft ?? 0) > 0);
  const dated = open
    .map((x) => ({ x, at: x.startDate ? new Date(`${x.startDate}T09:00:00+08:00`).getTime() : NaN }))
    .filter((d) => d.at > now)
    .sort((a, b) => a.at - b.at)[0];
  return dated ? { course: dated.x, at: dated.at } : open[0] ? { course: open[0], at: null } : null;
}

/** Seats left and, when a start date is set in the CMS, a live countdown to it. */
export function EnrollCard() {
  const c = useTheme();
  const { t } = useI18n();
  const { courses } = useContent();
  const card = useCardStyle();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);
  const pick = pickEnrolment(courses, now);
  if (!pick) return null;
  const { course, at } = pick;
  const left = course.seatsLeft ?? 0;
  const total = Math.max(left, course.seatsTotal ?? left);
  const { from } = coursePlans(course);
  const ms = at ? Math.max(0, at - now) : 0;
  const parts = [
    { n: Math.floor(ms / 86_400_000), k: "h_days" },
    { n: Math.floor(ms / 3_600_000) % 24, k: "h_hours" },
    { n: Math.floor(ms / 60_000) % 60, k: "h_mins" },
  ];
  const [before, after] = t("h_left").split("{n}");

  return (
    <View style={[card, { padding: 18, gap: 16 }]}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <PulseDot />
        <Txt style={{ fontSize: 12, lineHeight: 15, fontWeight: "900", letterSpacing: 1.2, textTransform: "uppercase" }} color={c.seal}>
          {at ? t("h_ends") : t("h_seats_short")}
        </Txt>
        <Txt v="caption" muted style={{ marginLeft: "auto", fontWeight: "700" }}>
          HSK {course.level}
        </Txt>
      </View>
      {at ? (
        <View style={{ flexDirection: "row", gap: 8 }}>
          {parts.map((p) => (
            <View key={p.k} style={{ flex: 1, height: 76, borderRadius: 18, backgroundColor: night.bg, alignItems: "center", justifyContent: "center", gap: 2 }}>
              <Txt style={{ fontSize: 28, lineHeight: 32, fontWeight: "900", fontVariant: ["tabular-nums"] }} color="#fff">
                {String(p.n).padStart(2, "0")}
              </Txt>
              <Txt v="caption" color={night.muted}>
                {t(p.k)}
              </Txt>
            </View>
          ))}
        </View>
      ) : null}
      <View style={{ flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", gap: space.md }}>
        <View style={{ gap: 2 }}>
          <Txt v="caption" muted>
            {t("h_from")}
          </Txt>
          <Txt style={{ fontSize: 24, lineHeight: 28, fontWeight: "900" }}>{from ? formatPrice(from) : "—"}</Txt>
        </View>
        <View style={{ width: 128, gap: 6 }}>
          <Txt v="small" style={{ fontWeight: "700", textAlign: "right" }}>
            {before}
            <Txt v="small" color={c.seal} style={{ fontWeight: "900" }}>
              {left}
            </Txt>
            {after}
          </Txt>
          <View style={{ height: 6, borderRadius: 3, backgroundColor: c.cardAlt, overflow: "hidden" }}>
            <View style={{ height: "100%", width: `${total ? ((total - left) / total) * 100 : 0}%`, borderRadius: 3, backgroundColor: c.seal }} />
          </View>
        </View>
      </View>
      <Tap
        onPress={() => router.push({ pathname: "/enroll", params: { course: course.id } })}
        scaleTo={0.97}
        accessibilityRole="button"
        style={[{ height: 56, borderRadius: 18, backgroundColor: c.seal, alignItems: "center", justifyContent: "center" }, shadow(c.seal, 10, 22, 0.3)]}
      >
        <Txt v="h3" color="#fff">
          {t("h_reserve")}
        </Txt>
      </Tap>
    </View>
  );
}

/* ------------------------------------------------------------------ courses */

const LEVEL_COLORS: Record<number, string> = { 1: "#E5262B", 2: "#C2410C", 3: "#141414", 4: "#B45309", 5: "#0F766E", 6: "#6D28D9" };
const LEVEL_GLYPHS: Record<number, string> = { 1: "学", 2: "说", 3: "读", 4: "写", 5: "听", 6: "通" };
const LEVEL_WORDS: Record<number, number> = { 1: 150, 2: 300, 3: 600, 4: 1200, 5: 2500, 6: 5000 };

function LevelCard({ course }: { course: CourseLive }) {
  const { t } = useI18n();
  const dark = useColorScheme() === "dark";
  const txt = useCourseText(course);
  const lvl = course.level ?? 1;
  const bg = lvl === 3 && dark ? "#2A2A2F" : LEVEL_COLORS[lvl];
  return (
    <Tap
      onPress={() => openCourse(course.id)}
      scaleTo={0.97}
      accessibilityRole="button"
      accessibilityLabel={txt.title}
      style={[{ width: 200, height: 210, borderRadius: 28, overflow: "hidden", backgroundColor: bg, padding: 18, justifyContent: "space-between" }, shadow(bg, 10, 22, 0.25)]}
    >
      <Txt style={{ position: "absolute", right: 10, top: -2, fontSize: 104, lineHeight: 124, fontWeight: "900", fontFamily: hanziSerif, color: "rgba(255,255,255,0.22)" }}>{LEVEL_GLYPHS[lvl]}</Txt>
      <Txt style={{ fontSize: 11, lineHeight: 14, fontWeight: "800", letterSpacing: 1.2, textTransform: "uppercase" }} color="rgba(255,255,255,0.85)">
        {txt.tag}
      </Txt>
      <View style={{ gap: 4 }}>
        <Txt color="#fff" style={{ fontSize: 30, lineHeight: 34, fontWeight: "900", letterSpacing: -0.5 }}>
          {txt.title}
        </Txt>
        <Txt v="small" color="rgba(255,255,255,0.88)" numberOfLines={1}>
          {t("h_words").replace("{n}", String(LEVEL_WORDS[lvl]))} · {durationLabel(course, t)}
        </Txt>
      </View>
    </Tap>
  );
}

export function LevelCarousel() {
  const { courses } = useContent();
  const hsk = courses.filter((x) => /^hsk\d$/.test(x.id));
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: EDGE, gap: GAP, paddingBottom: 6 }}>
      {hsk.map((x) => (
        <LevelCard key={x.id} course={x} />
      ))}
    </ScrollView>
  );
}

/* ------------------------------------------------------------------ stats */

function StatNum({ value, go }: { value: string; go: boolean }) {
  const m = value.match(/^([\d\s]+)(.*)$/);
  const n = m ? Number(m[1].replace(/\s/g, "")) : 0;
  const shown = useCountUp(go ? n : 0, 1200);
  return <Txt style={{ fontSize: 24, lineHeight: 28, fontWeight: "900", fontVariant: ["tabular-nums"] }}>{m ? `${shown}${m[2]}` : value}</Txt>;
}

/** Three numbers that count up from zero once they scroll into view. */
export function StatsRow({ go }: { go: boolean }) {
  const c = useTheme();
  const { t } = useI18n();
  const { academy } = useContent();
  const dark = useColorScheme() === "dark";
  const items = [
    { n: academy.graduates, k: "a_graduates" },
    { n: `${academy.yearsExp}+`, k: "a_years" },
    { n: academy.partnerUniversities, k: "a_unis" },
  ];
  return (
    <View style={{ flexDirection: "row", gap: 10, marginHorizontal: EDGE }}>
      {items.map((s) => (
        <View key={s.k} style={[{ flex: 1, alignItems: "center", gap: 2, paddingVertical: 18, borderRadius: 24, backgroundColor: c.card, borderWidth: dark ? 1 : 0, borderColor: c.line }, shadow("#000", 6, 18, dark ? 0 : 0.05)]}>
          <StatNum value={String(s.n)} go={go} />
          <Txt v="caption" muted numberOfLines={1}>
            {t(s.k)}
          </Txt>
        </View>
      ))}
    </View>
  );
}

/* ------------------------------------------------------------------ quick actions */

/** Enrol and chat stay on Home; calling and the map live in the Menu. */
export function QuickRow() {
  const c = useTheme();
  const { t } = useI18n();
  const { academy } = useContent();
  const dark = useColorScheme() === "dark";
  return (
    <View style={{ flexDirection: "row", gap: 10, marginHorizontal: EDGE }}>
      <Tap onPress={() => router.push("/enroll")} scaleTo={0.97} accessibilityRole="button" style={[{ flex: 1, height: 56, borderRadius: 18, backgroundColor: c.seal, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 }, shadow(c.seal, 10, 22, 0.25)]}>
        <Icon ios="square.and.pencil" md="edit_square" size={18} color="#fff" />
        <Txt v="h3" color="#fff">
          {t("a_quick_enroll")}
        </Txt>
      </Tap>
      <Tap onPress={() => Linking.openURL(academy.messenger)} scaleTo={0.97} accessibilityRole="button" style={{ flex: 1, height: 56, borderRadius: 18, backgroundColor: c.card, borderWidth: dark ? 1 : 0, borderColor: c.line, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 }}>
        <Icon ios="ellipsis.message" md="sms" size={18} color={c.seal} />
        <Txt v="h3">{t("a_quick_chat")}</Txt>
      </Tap>
    </View>
  );
}
