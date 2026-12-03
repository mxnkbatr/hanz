import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { ScrollView, View } from "react-native";
import Animated, { Extrapolation, FadeInRight, interpolate, useAnimatedStyle, type SharedValue } from "react-native-reanimated";

import { useI18n } from "@/lib/i18n";
import { openSite } from "@/lib/site";
import { whyHanzMeta } from "@/shared";
import { radius, shadow, space, useTheme } from "@/theme";
import { Icon, Img, Tap, Txt } from "./ui";

/**
 * Placeholder art cut from the design mockup. Swap for the final mascot render
 * (transparent PNG, ~1200px wide) at the same path; nothing else changes.
 */
const MASCOT = require("@/assets/images/mascot-hero.png");

/** The hero is always "paper", in dark mode too: the mascot art is drawn on white. */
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
  return (
    <View style={[{ marginHorizontal: space.xl, height: 360, borderRadius: radius.xl, overflow: "hidden", backgroundColor: PAPER.bg }, shadow("#000", 16, 36, 0.12)]}>
      <Animated.View style={[{ position: "absolute", right: -22, top: 92, bottom: 0, width: "70%" }, art]}>
        <Image source={MASCOT} style={{ width: "100%", height: "100%" }} contentFit="cover" contentPosition="top center" transition={250} />
      </Animated.View>
      {/* Paper fades over the art so the words stay readable on any phone width. */}
      <LinearGradient
        colors={[PAPER.bg, "rgba(251,250,247,0.92)", "rgba(251,250,247,0)"]}
        locations={[0, 0.3, 0.52]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={{ position: "absolute", inset: 0 }}
      />
      {/* …and over the top, where the title runs the full width. */}
      <LinearGradient colors={[PAPER.bg, "rgba(251,250,247,0)"]} locations={[0.3, 0.5]} style={{ position: "absolute", inset: 0 }} />
      <LinearGradient colors={["transparent", "rgba(227,38,43,0.10)"]} style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 90 }} />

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
          <Txt v="small" color={PAPER.soft} style={{ maxWidth: "48%" }}>
            {t("a_hero2_tags")}
          </Txt>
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
          <Txt v="num" style={{ fontSize: 22, lineHeight: 26 }}>
            {s.n}
          </Txt>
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
    { key: "a_prog_abroad", glyph: "奖", ios: "graduationcap.fill", md: "school", go: () => router.navigate("/abroad") },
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
      onPress={() => router.navigate("/abroad")}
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
