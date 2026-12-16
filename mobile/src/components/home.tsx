import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import Animated, {
  Easing,
  Extrapolation,
  FadeInRight,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
  ZoomIn,
  type SharedValue,
} from "react-native-reanimated";

import { useI18n } from "@/lib/i18n";
import { wordFor } from "@/lib/words";
import { speakChinese } from "./daily-hanzi";
import { openSite } from "@/lib/site";
import { whyHanzMeta } from "@/shared";
import { radius, shadow, space, useTheme } from "@/theme";
import { CountUp } from "./count-up";
import { haptic, Icon, Img, Tap, Txt } from "./ui";

/** What the mascot says, in turn, each time it is tapped; the Chinese is spoken aloud. */
function useMascotLines() {
  const { t, lang } = useI18n();
  const [now] = useState(() => new Date());
  const h = now.getHours();
  const greet = h < 11 ? t("m_morning") : h < 18 ? t("m_day") : t("m_evening");
  const w = wordFor(now);
  const meaning = w ? w.options[w.correct][lang] : "";
  return [
    { text: greet, zh: "你好！" },
    { text: w ? t("m_word").replace("{w}", `${w.hanzi} · ${meaning}`) : t("m_go"), zh: w ? w.hanzi : "加油！" },
    { text: t("m_go"), zh: "加油！" },
    { text: t("m_write"), zh: "我们一起写汉字吧！" },
  ];
}

/** The KHANZ mascot (transparent PNG, 1000px), holding an HSK book. */
const MASCOT = require("@/assets/images/mascot-hero.png");

/** The hero stays "paper" in dark mode too: the black hoodie would vanish on a dark card. */
const PAPER = { bg: "#FBFAF7", ink: "#121110", soft: "#5C5853" };

export function HomeHero({ y }: { y: SharedValue<number> }) {
  const c = useTheme();
  const { t } = useI18n();
  // The mascot drifts up slower than the page and grows a little when pulled down.
  const art = useAnimatedStyle(() => ({
    transform: [
      { translateY: interpolate(y.value, [-150, 0, 300], [-30, 0, 60], Extrapolation.CLAMP) },
      { scale: interpolate(y.value, [-150, 0], [1.12, 1], Extrapolation.CLAMP) },
    ],
  }));
  // Alive: a slow breath, a hop when tapped, and something new to say each time.
  const lines = useMascotLines();
  const [line, setLine] = useState(0);
  const breath = useSharedValue(0);
  const hop = useSharedValue(1);
  useEffect(() => {
    breath.set(withRepeat(withSequence(withTiming(-5, { duration: 1700, easing: Easing.inOut(Easing.sin) }), withTiming(0, { duration: 1700, easing: Easing.inOut(Easing.sin) })), -1));
  }, [breath]);
  const alive = useAnimatedStyle(() => ({ transform: [{ translateY: breath.value }, { scale: hop.value }] }));
  const poke = () => {
    hop.set(withSequence(withTiming(0.9, { duration: 90 }), withSpring(1, { damping: 5, stiffness: 300 })));
    haptic.soft();
    const next = (line + 1) % lines.length;
    setLine(next);
    speakChinese(lines[next].zh);
  };
  // The sun sinks a little faster than the mascot, so the two separate in depth.
  const sun = useAnimatedStyle(() => ({
    transform: [{ translateY: interpolate(y.value, [-150, 0, 300], [-10, 0, 110], Extrapolation.CLAMP) }],
  }));
  return (
    <View style={[{ marginHorizontal: space.xl, height: 360, borderRadius: radius.xl, overflow: "hidden", backgroundColor: PAPER.bg }, shadow("#000", 16, 36, 0.12)]}>
      {/* Behind the mascot: a red sun and a faint 汉, the seal motif of the app. */}
      <Animated.View style={[{ position: "absolute", right: -56, bottom: -76, width: 280, height: 280, borderRadius: 140, backgroundColor: c.seal }, sun]} />
      <Txt style={{ position: "absolute", right: -6, top: 70, fontSize: 210, lineHeight: 240, fontWeight: "900", color: "rgba(227,38,43,0.07)" }}>汉</Txt>
      <Animated.View style={[{ position: "absolute", right: -40, bottom: 0, width: 236, height: 250 }, art]}>
        <Pressable onPress={poke} style={{ flex: 1 }} accessibilityRole="button" accessibilityLabel="KHANZ mascot">
          <Animated.View style={[{ flex: 1, transformOrigin: "bottom center" }, alive]}>
            <Image source={MASCOT} style={{ width: "100%", height: "100%" }} contentFit="cover" contentPosition="top center" transition={250} />
          </Animated.View>
        </Pressable>
      </Animated.View>

      <View style={{ flex: 1, padding: space.xl, justifyContent: "space-between" }}>
        <View style={{ gap: space.sm }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Txt v="label" color={c.seal}>
              KHANZ ACADEMY
            </Txt>
            <View style={{ width: 22, height: 2, backgroundColor: c.seal, borderRadius: 1 }} />
          </View>
          <View>
            <Txt v="title" color={PAPER.ink} style={{ fontSize: 30, lineHeight: 34 }}>
              {t("a_hero2_1")}
            </Txt>
            <Txt v="title" color={c.seal} style={{ fontSize: 30, lineHeight: 34 }}>
              {t("a_hero2_2")}
            </Txt>
          </View>
          {/* Speech bubble; its tail points at the mascot. Tapping it also pokes him. */}
          <Animated.View key={line} entering={ZoomIn.springify().damping(12)} style={{ alignSelf: "flex-start", maxWidth: "52%", marginTop: 4, transformOrigin: "right center" }}>
            <Pressable onPress={poke} style={[{ paddingHorizontal: 12, paddingVertical: 9, borderRadius: 16, borderBottomRightRadius: 4, backgroundColor: "#fff", borderWidth: 1, borderColor: "rgba(18,17,16,0.08)" }, shadow("#000", 6, 14, 0.1)]}>
              <Txt v="small" color={PAPER.ink} style={{ fontWeight: "600" }}>
                {lines[line].text}
              </Txt>
            </Pressable>
            <View style={{ position: "absolute", right: -7, bottom: 6, width: 14, height: 14, backgroundColor: "#fff", transform: [{ rotate: "45deg" }], borderRightWidth: 1, borderTopWidth: 1, borderColor: "rgba(18,17,16,0.08)" }} />
          </Animated.View>
        </View>
        <Tap
          onPress={() => router.navigate("/courses")}
          style={[
            { alignSelf: "flex-start", flexDirection: "row", alignItems: "center", gap: 8, height: 48, paddingHorizontal: 20, borderRadius: radius.pill, backgroundColor: c.seal },
            shadow(c.seal, 10, 22, 0.35),
          ]}
        >
          <Txt v="h3" color="#fff">
            {t("a_hero2_cta")}
          </Txt>
          <Icon ios="arrow.right" md="arrow_forward" size={16} color="#fff" weight="bold" />
        </Tap>
      </View>
    </View>
  );
}

/** Stat row with icons, as on the website. */
export function StatsCard({ stats }: { stats: { n: string; k: string; ios: string; md: string }[] }) {
  const c = useTheme();
  const { t } = useI18n();
  return (
    <View style={[{ flexDirection: "row", marginHorizontal: space.xl, backgroundColor: c.card, borderRadius: radius.lg, paddingVertical: space.lg }, shadow("#000", 8, 24, 0.06)]}>
      {stats.map((s, i) => (
        <View key={s.k} style={{ flex: 1, alignItems: "center", gap: 4, borderLeftWidth: i ? 1 : 0, borderLeftColor: c.line }}>
          <Icon ios={s.ios as never} md={s.md as never} size={20} color={c.seal} />
          <CountUp text={s.n} v="num" style={{ fontSize: 22, lineHeight: 26 }} />
          <Txt v="caption" muted>
            {t(s.k)}
          </Txt>
        </View>
      ))}
    </View>
  );
}

type Program = { key: string; glyph: string; ios: string; md: string; go: () => void; hot?: boolean };

/** Programme tiles: a big hanzi stands in for an illustration, in the seal style. */
export function ProgramCards() {
  const c = useTheme();
  const { t } = useI18n();
  const items: Program[] = [
    { key: "a_prog_hsk", glyph: "考", ios: "book.closed.fill", md: "menu_book", go: () => router.navigate("/courses"), hot: true },
    { key: "a_prog_abroad", glyph: "奖", ios: "graduationcap.fill", md: "school", go: () => openSite("/university", c) },
    { key: "a_prog_kids", glyph: "童", ios: "figure.and.child.holdinghands", md: "child_care", go: () => openSite("/courses", c) },
    { key: "a_prog_travel", glyph: "旅", ios: "airplane", md: "flight", go: () => openSite("/travel", c) },
    { key: "a_prog_trans", glyph: "译", ios: "character.bubble.fill", md: "translate", go: () => openSite("/translation", c) },
  ];
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: space.xl, gap: space.md, paddingBottom: space.md }}>
      {items.map((p, i) => (
        <Animated.View key={p.key} entering={FadeInRight.delay(120 + i * 60).springify().damping(18)}>
          <Tap
            onPress={p.go}
            style={[
              { width: 132, height: 148, borderRadius: radius.lg, padding: space.md, overflow: "hidden", backgroundColor: p.hot ? c.seal : c.card, borderWidth: p.hot ? 0 : 1, borderColor: c.line },
              p.hot ? shadow(c.seal, 12, 24, 0.3) : shadow("#000", 6, 18, 0.05),
            ]}
          >
            <Txt
              style={{ position: "absolute", right: -6, bottom: -18, fontSize: 92, lineHeight: 108, fontWeight: "900", color: p.hot ? "rgba(255,255,255,0.22)" : c.sealSoft }}
            >
              {p.glyph}
            </Txt>
            <View style={{ width: 34, height: 34, borderRadius: 11, backgroundColor: p.hot ? "rgba(255,255,255,0.2)" : c.sealSoft, alignItems: "center", justifyContent: "center" }}>
              <Icon ios={p.ios as never} md={p.md as never} size={18} color={p.hot ? "#fff" : c.seal} />
            </View>
            <Txt v="h3" color={p.hot ? "#fff" : c.ink} style={{ marginTop: space.md }} numberOfLines={2}>
              {t(p.key)}
            </Txt>
          </Tap>
        </Animated.View>
      ))}
    </ScrollView>
  );
}

/** The study-in-China banner; opens the Scholarships tab. */
export function ScholarshipBanner() {
  const c = useTheme();
  const { t } = useI18n();
  return (
    <Tap
      onPress={() => openSite("/university", c)}
      scaleTo={0.98}
      style={[{ marginHorizontal: space.xl, height: 184, borderRadius: radius.xl, overflow: "hidden", backgroundColor: "#141110" }, shadow("#000", 14, 30, 0.2)]}
    >
      <Img src="/images/hero-palace.webp" style={{ position: "absolute", top: 0, bottom: 0, right: 0, width: "75%" }} />
      <LinearGradient colors={["#141110", "rgba(20,17,16,0.85)", "rgba(20,17,16,0.1)"]} locations={[0, 0.45, 1]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ position: "absolute", inset: 0 }} />
      <View style={{ flex: 1, padding: space.xl, justifyContent: "space-between" }}>
        <View style={{ gap: 2 }}>
          <Icon ios="graduationcap.fill" md="school" size={20} color={c.seal} />
          <Txt v="h2" color="#fff" style={{ marginTop: 6, fontWeight: "900", textTransform: "uppercase", letterSpacing: -0.2 }}>
            {t("a_sch_t1")}
          </Txt>
          <Txt v="h3" color="rgba(255,255,255,0.9)" style={{ textTransform: "uppercase" }}>
            {t("a_sch_t2")}
          </Txt>
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <View style={{ flexDirection: "row", gap: space.md }}>
            {["a_deg_ba", "a_deg_ma", "a_deg_phd"].map((k) => (
              <View key={k} style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                <Icon ios="checkmark.circle.fill" md="check_circle" size={14} color={c.seal} />
                <Txt v="caption" color="#fff">
                  {t(k)}
                </Txt>
              </View>
            ))}
          </View>
          <View style={{ width: 40, height: 40, borderRadius: 20, borderWidth: 1.5, borderColor: "rgba(255,255,255,0.7)", alignItems: "center", justifyContent: "center" }}>
            <Icon ios="arrow.right" md="arrow_forward" size={16} color="#fff" weight="bold" />
          </View>
        </View>
      </View>
    </Tap>
  );
}

/** Invitation to the placement quiz. */
export function LevelTestCard() {
  const c = useTheme();
  const { t } = useI18n();
  return (
    <Tap
      onPress={() => router.push("/quiz")}
      scaleTo={0.98}
      style={[{ marginHorizontal: space.xl, flexDirection: "row", alignItems: "center", gap: space.md, padding: space.lg, borderRadius: radius.xl, backgroundColor: c.card, borderWidth: 1, borderColor: c.line }, shadow("#000", 8, 22, 0.06)]}
    >
      <View style={{ width: 52, height: 52, borderRadius: 16, backgroundColor: c.sealSoft, alignItems: "center", justifyContent: "center" }}>
        <Icon ios="chart.bar.fill" md="bar_chart" size={24} color={c.seal} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Txt v="h3">{t("a_test2_t")}</Txt>
        <Txt v="caption" muted>
          {t("a_test2_d")}
        </Txt>
      </View>
      <View style={{ height: 38, paddingHorizontal: 14, borderRadius: radius.pill, backgroundColor: c.seal, flexDirection: "row", alignItems: "center", gap: 4 }}>
        <Txt v="small" color="#fff" style={{ fontWeight: "800" }}>
          {t("a_test2_btn")}
        </Txt>
        <Icon ios="arrow.right" md="arrow_forward" size={13} color="#fff" weight="bold" />
      </View>
    </Tap>
  );
}

/** «Яагаад KHANZ гэж?» — the website's six reasons, each led by its Chinese words. */
export function WhyKhanz() {
  const c = useTheme();
  const { t } = useI18n();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: space.xl, gap: space.md, paddingBottom: space.md }}>
      {whyHanzMeta.map((w, i) => (
        <View key={w.id} style={{ width: 220, padding: space.lg, gap: space.sm, borderRadius: radius.lg, backgroundColor: c.card, borderWidth: 1, borderColor: c.line }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Txt v="caption" color={c.seal} style={{ fontSize: 13 }}>
              {String(i + 1).padStart(2, "0")}
            </Txt>
            <Txt v="caption" muted style={{ fontSize: 13 }}>
              {w.icon}
            </Txt>
          </View>
          <Txt v="h3" numberOfLines={2}>
            {t(w.titleKey)}
          </Txt>
          <Txt v="small" muted numberOfLines={3}>
            {t(w.descKey)}
          </Txt>
        </View>
      ))}
    </ScrollView>
  );
}
