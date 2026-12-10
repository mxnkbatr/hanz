import { LinearGradient } from "expo-linear-gradient";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Linking, Modal, Pressable, ScrollView, Share, useColorScheme, View } from "react-native";
import Animated, { FadeIn, FadeInDown, SlideInDown, useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { coursePlans, durationLabel, useCourseText } from "@/components/course";
import { ParallaxDetail } from "@/components/detail";
import { haptic, Icon, Img, Tap, Txt } from "@/components/ui";
import { useContent } from "@/lib/content";
import { useI18n } from "@/lib/i18n";
import { useSavedCourses } from "@/lib/saved";
import { SITE } from "@/lib/site";
import { formatPrice, loc, type TeamMemberCms } from "@/shared";
import { hanziSerif, night, shadow, useTheme } from "@/theme";

const EDGE = 16;
const enter = (i: number) => FadeInDown.delay(120 + i * 60).springify().damping(18);

/** Faint character and small word on each level's hero. */
const GLYPH: Record<number, string> = { 1: "学", 2: "说", 3: "读", 4: "写", 5: "听", 6: "通" };
const WORD: Record<number, string> = { 1: "你好", 2: "朋友", 3: "读书", 4: "写作", 5: "听说", 6: "流利" };
/** Each level's colour (HSK 3 graphite instead of black so the photo still shows). */
const TINT: Record<number, string> = { 1: "#E5262B", 2: "#C2410C", 3: "#2A2A2F", 4: "#B45309", 5: "#4338CA", 6: "#6D28D9" };
/** Characters learnt by the end of each level (HSK 3.0). */
const CHARS: Record<number, number> = { 1: 300, 2: 600, 3: 900, 4: 1200, 5: 1500, 6: 1800 };

/** A card surface: white on paper, graphite with a hairline at night. */
function useCard() {
  const c = useTheme();
  const dark = useColorScheme() === "dark";
  return { dark, card: { backgroundColor: c.card, borderRadius: 22, borderWidth: dark ? 1 : 0, borderColor: c.line, ...shadow("#000", 6, 18, dark ? 0 : 0.05) } };
}

/** 44px translucent round button on the photo. */
function HeroButton({ onPress, label, children }: { onPress: () => void; label: string; children: React.ReactNode }) {
  return (
    <Tap onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={{ width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(255,255,255,0.22)" }}>
      {children}
    </Tap>
  );
}

function SaveButton({ id }: { id: string }) {
  const { t } = useI18n();
  const { saved, toggle } = useSavedCourses();
  const on = saved.includes(id);
  const s = useSharedValue(1);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return (
    <HeroButton
      label={on ? t("k_unsave") : t("k_save")}
      onPress={() => {
        s.set(withSequence(withTiming(1.3, { duration: 110 }), withSpring(1, { damping: 5, stiffness: 260 })));
        haptic.soft();
        toggle(id);
      }}
    >
      <Animated.View style={anim}>
        <Icon ios={on ? "bookmark.fill" : "bookmark"} md={on ? "bookmark" : "bookmark_border"} size={19} color="#fff" />
      </Animated.View>
    </HeroButton>
  );
}

function TeacherSheet({ m, onClose }: { m: TeamMemberCms | null; onClose: () => void }) {
  const c = useTheme();
  const { t, lang } = useI18n();
  const insets = useSafeAreaInsets();
  if (!m) return null;
  const bio = loc(lang, t, m.bio);
  return (
    <Modal transparent visible animationType="none" onRequestClose={onClose}>
      <Animated.View entering={FadeIn.duration(150)} style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.45)", justifyContent: "flex-end" }}>
        <Pressable style={{ flex: 1 }} onPress={onClose} accessibilityLabel={t("i_back")} />
        <Animated.View entering={SlideInDown.springify().damping(18)} style={{ backgroundColor: c.card, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 20, paddingBottom: insets.bottom + 24, gap: 12, alignItems: "center", maxHeight: "80%" }}>
          <View style={{ width: 40, height: 5, borderRadius: 3, backgroundColor: c.cardAlt }} />
          <Img src={m.photo} style={{ width: 96, height: 96, borderRadius: 48, marginTop: 6 }} />
          <Txt v="h2" style={{ textAlign: "center" }}>
            {loc(lang, t, m.name, m.nameKey)}
          </Txt>
          <Txt v="small" muted style={{ textAlign: "center" }}>
            {loc(lang, t, m.role, m.roleKey)}
          </Txt>
          {bio ? (
            <ScrollView style={{ alignSelf: "stretch" }}>
              <Txt v="body" color={c.inkSoft} style={{ lineHeight: 24 }}>
                {bio}
              </Txt>
            </ScrollView>
          ) : null}
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

export default function CourseDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { courses, team, academy } = useContent();
  const course = courses.find((x) => x.id === id) ?? courses[0];
  const c = useTheme();
  const { t, lang } = useI18n();
  const { dark, card } = useCard();
  const txt = useCourseText(course);
  const { plans } = coursePlans(course);
  const teachers = team.filter((m) => course.teacherIds?.includes(m.id));
  const [planId, setPlanId] = useState(plans[0]?.id);
  const plan = plans.find((p) => p.id === planId) ?? plans[0];
  const [allLearn, setAllLearn] = useState(false);
  const [teacher, setTeacher] = useState<TeamMemberCms | null>(null);

  const level = course.level ?? 0;
  const tint = TINT[level] ?? c.seal;
  const left = course.seatsLeft;
  const total = course.seatsTotal ?? 0;
  const full = left === 0;
  const best = plans.length > 1 ? plans.reduce((a, p) => (p.amount > a.amount ? p : a), plans[0]) : undefined;
  const learn = course.highlights ?? [];
  const shownLearn = learn.length > 7 && !allLearn ? learn.slice(0, 5) : learn;
  const enroll = () => router.push({ pathname: "/enroll", params: { course: course.id, plan: plan?.id } });

  const stats = [
    { n: level ? `${CHARS[level]}+` : "—", k: t("cd_chars") },
    { n: durationLabel(course, t), k: t("cd_dur") },
    { n: course.format === "online" ? t("k_online") : t("k_classroom"), k: t("cd_format") },
  ];

  const planSub = (pid: string) => (pid === "m6" ? t("cd_plan_m6") : level ? t("cd_plan_m1").replace("{n}", String(level)) : "");

  return (
    <ParallaxDetail
      image={course.poster || course.image}
      title={txt.title}
      actions={
        <>
          <SaveButton id={course.id} />
          <HeroButton label={t("cd_share")} onPress={() => void Share.share({ message: `${txt.title} — ${txt.head}\n${SITE}/courses` })}>
            <Icon ios="square.and.arrow.up" md="share" size={18} color="#fff" />
          </HeroButton>
        </>
      }
      heroOverlay={
        <>
          {/* The level's colour washes up from the bottom of the photo. */}
          <LinearGradient colors={["transparent", `${tint}AA`, `${tint}F2`]} locations={[0.25, 0.65, 1]} style={{ position: "absolute", inset: 0 }} />
          {level ? (
            <>
              <Txt style={{ position: "absolute", right: -30, top: 60, fontSize: 280, lineHeight: 320, fontWeight: "900", fontFamily: hanziSerif, color: "rgba(255,255,255,0.14)" }}>{GLYPH[level]}</Txt>
              <Txt style={{ position: "absolute", left: EDGE + 4, top: 120, fontSize: 34, lineHeight: 42, fontWeight: "900", fontFamily: hanziSerif, color: "rgba(255,255,255,0.5)" }}>{WORD[level]}</Txt>
            </>
          ) : null}
          <View style={{ position: "absolute", left: EDGE + 4, right: EDGE, bottom: 50, gap: 8 }}>
            <View style={{ flexDirection: "row", gap: 8 }}>
              <View style={{ paddingHorizontal: 12, height: 28, justifyContent: "center", borderRadius: 999, borderWidth: 1.5, borderColor: "rgba(255,255,255,0.8)" }}>
                <Txt v="caption" color="#fff" style={{ fontWeight: "800" }}>
                  {txt.tag}
                </Txt>
              </View>
              <View style={{ paddingHorizontal: 12, height: 28, justifyContent: "center", borderRadius: 999, backgroundColor: "#fff" }}>
                <Txt v="caption" color={c.seal} style={{ fontWeight: "800" }}>
                  {course.format === "online" ? t("k_online") : t("k_classroom")}
                </Txt>
              </View>
            </View>
            <Txt color="#fff" style={{ fontSize: 56, lineHeight: 60, fontWeight: "900", letterSpacing: -1.5 }}>
              {txt.title}
            </Txt>
            {txt.head ? (
              <Txt v="body" color="rgba(255,255,255,0.92)" style={{ fontWeight: "700" }} numberOfLines={2}>
                {txt.head}
              </Txt>
            ) : null}
          </View>
        </>
      }
      footerCard
      footer={
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <View style={{ flex: 1 }}>
            <Txt v="caption" color={c.seal} style={{ fontWeight: "800" }} numberOfLines={1}>
              {full ? t("cd_full") : left != null ? t("cd_left").replace("{n}", String(left)) : t("a_from")}
            </Txt>
            <Txt style={{ fontSize: 19, lineHeight: 24, fontWeight: "900" }} numberOfLines={1} adjustsFontSizeToFit>
              {plan ? formatPrice(plan.amount) : "—"}
            </Txt>
          </View>
          <Tap
            onPress={() => academy.messenger && Linking.openURL(academy.messenger)}
            accessibilityRole="button"
            accessibilityLabel={t("cd_chat")}
            style={{ width: 54, height: 54, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: c.cardAlt }}
          >
            <Icon ios="bubble.left" md="chat_bubble_outline" size={21} color={c.ink} />
          </Tap>
          <Tap
            onPress={enroll}
            scaleTo={0.97}
            accessibilityRole="button"
            style={[{ flex: 1.4, height: 54, borderRadius: 18, alignItems: "center", justifyContent: "center", paddingHorizontal: 10, backgroundColor: full ? c.cardAlt : c.seal }, full ? null : shadow(c.seal, 10, 22, 0.35)]}
          >
            <Txt v="h3" color={full ? c.inkSoft : "#fff"} numberOfLines={1} adjustsFontSizeToFit>
              {full ? t("cd_waitlist") : t("a_enroll")}
            </Txt>
          </Tap>
        </View>
      }
    >
      <View style={{ paddingHorizontal: EDGE, gap: 14 }}>
        {/* Key numbers */}
        <Animated.View entering={enter(0)} style={[card, { flexDirection: "row", paddingVertical: 16 }]}>
          {stats.map((s, i) => (
            <View key={s.k} style={{ flex: 1, alignItems: "center", gap: 2, paddingHorizontal: 6, borderLeftWidth: i ? 1 : 0, borderLeftColor: c.line }}>
              <Txt color={c.seal} style={{ fontSize: 20, lineHeight: 26, fontWeight: "900" }} numberOfLines={1} adjustsFontSizeToFit>
                {s.n}
              </Txt>
              <Txt v="caption" muted numberOfLines={1}>
                {s.k}
              </Txt>
            </View>
          ))}
        </Animated.View>

        {/* Hours and seats */}
        <Animated.View entering={enter(1)} style={[card, { paddingHorizontal: 16 }]}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingVertical: 14 }}>
            <Txt v="small" muted style={{ fontWeight: "700" }}>
              {t("cd_hours")}
            </Txt>
            <Txt v="small" style={{ fontWeight: "900" }}>
              {t("a_hours_v")}
            </Txt>
          </View>
          {left != null && total ? (
            <>
              <View style={{ height: 1, backgroundColor: c.line }} />
              <View style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 14 }}>
                <Txt v="small" muted style={{ fontWeight: "700" }}>
                  {t("cd_seats")}
                </Txt>
                <View style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: c.cardAlt, overflow: "hidden" }}>
                  <View style={{ width: `${Math.round(((total - left) / total) * 100)}%`, height: "100%", borderRadius: 3, backgroundColor: c.seal }} />
                </View>
                <Txt v="small" style={{ fontWeight: "900" }}>
                  {(() => {
                    const [a, b] = t("cd_left_of").replace("{t}", String(total)).split("{n}");
                    return (
                      <>
                        {a}
                        <Txt v="small" color={c.seal} style={{ fontWeight: "900" }}>
                          {left}
                        </Txt>
                        {b}
                      </>
                    );
                  })()}
                </Txt>
              </View>
            </>
          ) : null}
        </Animated.View>

        {/* About */}
        {txt.body ? (
          <Animated.View entering={enter(2)} style={{ paddingHorizontal: 4, marginTop: 4 }}>
            <Txt v="body" color={c.inkSoft} style={{ fontSize: 15, lineHeight: 24 }}>
              {txt.body}
            </Txt>
          </Animated.View>
        ) : null}

        {/* Payment */}
        {plans.length ? (
          <Animated.View entering={enter(3)} style={{ gap: 12, marginTop: 10 }}>
            <Txt v="h2">{t("cd_pay")}</Txt>
            {plans.map((p) => {
              const on = p.id === plan?.id;
              return (
                <Tap
                  key={p.id}
                  onPress={() => {
                    haptic.tap();
                    setPlanId(p.id);
                  }}
                  scaleTo={0.98}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: on }}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 12,
                    padding: 16,
                    marginTop: best?.id === p.id ? 8 : 0,
                    borderRadius: 20,
                    backgroundColor: on ? c.card : dark ? "#2A2A2F" : night.bg,
                    borderWidth: 2,
                    borderColor: on ? c.seal : "transparent",
                  }}
                >
                  {best?.id === p.id ? (
                    <View style={{ position: "absolute", top: -11, right: 16, paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999, backgroundColor: "#F59E0B" }}>
                      <Txt style={{ fontSize: 11, lineHeight: 14, fontWeight: "900" }} color="#141414">
                        {t("cd_best")}
                      </Txt>
                    </View>
                  ) : null}
                  <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: on ? c.seal : "rgba(255,255,255,0.45)", alignItems: "center", justifyContent: "center" }}>
                    {on ? <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: c.seal }} /> : null}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Txt v="h3" color={on ? c.ink : "#fff"} style={{ fontSize: 15 }}>
                      {t(p.labelKey)}
                    </Txt>
                    {planSub(p.id) ? (
                      <Txt v="caption" color={on ? c.muted : "rgba(255,255,255,0.65)"}>
                        {planSub(p.id)}
                      </Txt>
                    ) : null}
                  </View>
                  <Txt v="h3" color={on ? c.ink : "#F59E0B"} style={{ fontWeight: "900" }}>
                    {formatPrice(p.amount)}
                  </Txt>
                </Tap>
              );
            })}
          </Animated.View>
        ) : null}

        {/* What you'll learn */}
        {learn.length ? (
          <Animated.View entering={enter(4)} style={{ gap: 12, marginTop: 10 }}>
            <Txt v="h2">{t("a_highlights")}</Txt>
            <View style={[card, { padding: 16, gap: 14 }]}>
              {shownLearn.map((h, i) => (
                <View key={h} style={{ flexDirection: "row", gap: 12, alignItems: "flex-start" }}>
                  <View style={{ width: 28, height: 28, borderRadius: 8, backgroundColor: c.seal, alignItems: "center", justifyContent: "center" }}>
                    <Txt color="#fff" style={{ fontSize: 13, lineHeight: 16, fontWeight: "900" }}>
                      {i + 1}
                    </Txt>
                  </View>
                  <Txt v="body" style={{ flex: 1, fontSize: 15, lineHeight: 22, marginTop: 3 }}>
                    {t(h)}
                  </Txt>
                </View>
              ))}
              {learn.length > 7 ? (
                <Tap onPress={() => setAllLearn(!allLearn)} accessibilityRole="button" style={{ alignSelf: "flex-start", paddingVertical: 4 }}>
                  <Txt v="small" color={c.seal} style={{ fontWeight: "800" }}>
                    {allLearn ? t("cd_less") : t("cd_see_all")}
                  </Txt>
                </Tap>
              ) : null}
            </View>
          </Animated.View>
        ) : null}

        {/* Teachers */}
        {teachers.length ? (
          <Animated.View entering={enter(5)} style={{ gap: 12, marginTop: 10 }}>
            <View style={{ flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between" }}>
              <Txt v="h2">{t("a_taught_by")}</Txt>
              <Txt v="small" muted style={{ fontWeight: "700" }}>
                {t("cd_n_teachers").replace("{n}", String(teachers.length))}
              </Txt>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -EDGE }} contentContainerStyle={{ paddingHorizontal: EDGE, gap: 10, paddingBottom: 6 }}>
              {teachers.map((m) => (
                <Tap key={m.id} onPress={() => setTeacher(m)} scaleTo={0.97} accessibilityRole="button" style={[card, { width: 140, padding: 12, gap: 8 }]}>
                  <Img src={m.photo} style={{ width: 72, height: 72, borderRadius: 36, alignSelf: "center" }} />
                  <Txt v="small" style={{ fontWeight: "900" }} numberOfLines={1}>
                    {loc(lang, t, m.name, m.nameKey)}
                  </Txt>
                  <Txt v="caption" muted numberOfLines={3}>
                    {loc(lang, t, m.role, m.roleKey)}
                  </Txt>
                </Tap>
              ))}
            </ScrollView>
          </Animated.View>
        ) : null}

        {/* Closing line */}
        <Animated.View
          entering={enter(6)}
          style={[{ marginTop: 10, borderRadius: 24, padding: 20, overflow: "hidden", backgroundColor: dark ? night.raised : night.bg, borderWidth: dark ? 1 : 0, borderColor: night.line }]}
        >
          <Txt style={{ position: "absolute", right: -10, top: -26, fontSize: 130, lineHeight: 150, fontWeight: "900", fontFamily: hanziSerif, color: "rgba(229,38,43,0.3)" }}>汉</Txt>
          <Txt color="#fff" style={{ fontSize: 18, lineHeight: 24, fontWeight: "900", maxWidth: "78%" }}>
            {course.ctaKey ? t(course.ctaKey) : t("cd_close")}
          </Txt>
        </Animated.View>
      </View>
      <TeacherSheet m={teacher} onClose={() => setTeacher(null)} />
    </ParallaxDetail>
  );
}
