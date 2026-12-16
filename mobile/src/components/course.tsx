import { LinearGradient } from "expo-linear-gradient";
import { Link, router, type Href } from "expo-router";
import type { ReactNode } from "react";
import { StyleSheet, useColorScheme, View, type StyleProp, type ViewStyle } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from "react-native-reanimated";

import { useI18n } from "@/lib/i18n";
import { useSavedCourses } from "@/lib/saved";
import { formatPrice, loc, plansForLevel, programFromInterest, programs, type CourseLive } from "@/shared";
import { radius, shadow, space, useTheme } from "@/theme";
import { Icon, Img, Pill, Tap, Txt } from "./ui";

const HANZI = "一二三四五六";

export function courseHanzi(c: CourseLive) {
  return c.level ? HANZI[c.level - 1] : "汉";
}

/** Plans and the lowest price, exactly as the website's course page works them out. */
/** Faint character and small word on each level's hero. */
export const LEVEL_GLYPH: Record<number, string> = { 1: "学", 2: "说", 3: "读", 4: "写", 5: "听", 6: "通" };
/** Each level's colour (HSK 3 graphite instead of black so the photo still shows). */
export const LEVEL_TINT: Record<number, string> = { 1: "#E5262B", 2: "#C2410C", 3: "#2A2A2F", 4: "#B45309", 5: "#4338CA", 6: "#6D28D9" };

export function coursePlans(c: CourseLive) {
  const program = programs.find((p) => p.id === programFromInterest(c.id));
  const plans = c.level ? plansForLevel(program, c.id) : (program?.plans ?? []);
  const from = plans.length ? Math.min(...plans.map((p) => p.amount)) : 0;
  return { program, plans, from };
}

export function useCourseText(c: CourseLive) {
  const { lang, t } = useI18n();
  return {
    title: c.level ? `HSK ${c.level}` : loc(lang, t, c.title, c.titleKey),
    fullTitle: loc(lang, t, c.title, c.titleKey),
    head: c.unitKey ? t(c.unitKey) : "",
    sum: c.sumKey ? t(c.sumKey) : loc(lang, t, c.body, c.descKey),
    body: loc(lang, t, c.body, c.descKey),
    tag: loc(lang, t, c.tag, c.tagKey),
  };
}

export const courseHref = (id: string): Href => ({ pathname: "/course/[id]", params: { id } });
export const openCourse = (id: string) => router.push(courseHref(id));

/**
 * A course card that opens its page with the iOS 18 zoom: the card grows into the
 * page's photo and shrinks back on swipe-down. Elsewhere it is a normal push.
 */
function ZoomLink({
  id,
  style,
  cardStyle,
  scaleTo,
  children,
}: {
  id: string;
  style: StyleProp<ViewStyle>;
  cardStyle: StyleProp<ViewStyle>;
  scaleTo?: number;
  children: ReactNode;
}) {
  return (
    <Link href={courseHref(id)} asChild>
      <Tap style={StyleSheet.flatten(style)} scaleTo={scaleTo}>
        <Link.AppleZoom>
          <View style={StyleSheet.flatten(cardStyle)}>{children}</View>
        </Link.AppleZoom>
      </Tap>
    </Link>
  );
}

/** Tall photo card for the home carousel. */
export function CourseCardTall({ course, width }: { course: CourseLive; width: number }) {
  const c = useTheme();
  const { t } = useI18n();
  const txt = useCourseText(course);
  const { from } = coursePlans(course);
  return (
    <ZoomLink id={course.id} style={[{ width, height: width * 1.22, borderRadius: radius.xl }, shadow("#000", 14, 30, 0.16)]} cardStyle={{ flex: 1, borderRadius: radius.xl, overflow: "hidden", backgroundColor: c.card }}>
      <Img src={course.poster || course.image} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />
      <LinearGradient
        colors={["rgba(0,0,0,0.05)", "rgba(0,0,0,0.15)", "rgba(8,6,6,0.88)"]}
        locations={[0, 0.45, 1]}
        style={{ position: "absolute", inset: 0 }}
      />
      <Txt
        style={{ position: "absolute", right: 14, top: 4, fontSize: 92, lineHeight: 110, fontWeight: "900", color: "rgba(255,255,255,0.92)" }}
      >
        {courseHanzi(course)}
      </Txt>
      <View style={{ position: "absolute", top: space.lg, left: space.lg }}>
        <Pill tone="glass">{txt.tag}</Pill>
      </View>
      <View style={{ position: "absolute", left: space.lg, right: space.lg, bottom: space.lg, gap: 6 }}>
        <Txt v="title" color="#fff">
          {txt.title}
        </Txt>
        <Txt v="small" color="rgba(255,255,255,0.82)" numberOfLines={2}>
          {txt.head || txt.sum}
        </Txt>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 6 }}>
          {from ? (
            <Txt v="h3" color="#fff">
              {formatPrice(from)}
            </Txt>
          ) : (
            <View />
          )}
          {course.seatsLeft != null && course.seatsLeft <= 5 ? (
            <Pill tone="seal">{t("a_seats_left").replace("{n}", String(course.seatsLeft))}</Pill>
          ) : null}
        </View>
      </View>
    </ZoomLink>
  );
}

/** Plan lengths as one label: m1 + m6 → "1–6 сар". */
export function durationLabel(c: CourseLive, t: (k: string) => string) {
  const months = coursePlans(c)
    .plans.map((p) => Number(p.id.replace(/\D/g, "")))
    .filter((n) => n > 0)
    .sort((a, b) => a - b);
  if (!months.length) return "—";
  const span = months.length > 1 ? `${months[0]}–${months[months.length - 1]}` : String(months[0]);
  return t("k_months").replace("{n}", span);
}

/** Characters learnt by the end of each level (HSK 3.0). */
const LEVEL_CHARS: Record<number, number> = { 1: 300, 2: 600, 3: 900, 4: 1200, 5: 1500, 6: 1800 };

function SaveButton({ id }: { id: string }) {
  const c = useTheme();
  const { t } = useI18n();
  const { saved, toggle } = useSavedCourses();
  const on = saved.includes(id);
  const s = useSharedValue(1);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return (
    <Tap
      onPress={() => {
        s.set(withSequence(withTiming(1.3, { duration: 110 }), withSpring(1, { damping: 5, stiffness: 260 })));
        toggle(id);
      }}
      accessibilityRole="button"
      accessibilityLabel={on ? t("k_unsave") : t("k_save")}
      accessibilityState={{ selected: on }}
      style={{ width: 48, height: 48, borderRadius: 16, alignItems: "center", justifyContent: "center", backgroundColor: on ? c.sealSoft : c.cardAlt }}
    >
      <Animated.View style={anim}>
        <Icon ios={on ? "bookmark.fill" : "bookmark"} md={on ? "bookmark" : "bookmark_border"} size={20} color={on ? c.seal : c.ink} />
      </Animated.View>
    </Tap>
  );
}

/**
 * Full course card for the courses list: photo with the level over a soft fade,
 * a line about the course, three small facts, price with seats left, and
 * "View details" with a bookmark beside it.
 */
export function CourseRow({ course }: { course: CourseLive }) {
  const c = useTheme();
  const dark = useColorScheme() === "dark";
  const { t } = useI18n();
  const txt = useCourseText(course);
  const { from } = coursePlans(course);
  const total = course.seatsTotal ?? 0;
  const left = course.seatsLeft;
  const taken = total && left != null ? 1 - left / total : undefined;
  const [before, after] = t("h_left").split("{n}");
  const facts = [
    { k: t("k_dur"), v: durationLabel(course, t) },
    { k: t("k_format"), v: course.format === "online" ? t("k_online") : t("k_classroom") },
    { k: t("k_chars"), v: course.level ? `${LEVEL_CHARS[course.level]}+` : txt.tag },
  ];
  return (
    <View>
      <ZoomLink
        id={course.id}
        scaleTo={0.98}
        style={[{ borderRadius: 28 }, shadow("#000", 10, 26, dark ? 0 : 0.08)]}
        cardStyle={{ backgroundColor: c.card, borderRadius: 28, overflow: "hidden", borderWidth: dark ? 1 : 0, borderColor: c.line }}
      >
        <View style={{ height: 150 }}>
          <Img src={course.poster || course.image} style={{ width: "100%", height: "100%" }} />
          <LinearGradient colors={["rgba(0,0,0,0)", "rgba(0,0,0,0.72)"]} locations={[0.3, 1]} style={{ position: "absolute", inset: 0 }} />
          <View style={{ position: "absolute", left: 16, top: 14, paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill, backgroundColor: "rgba(0,0,0,0.32)", borderWidth: 1, borderColor: "rgba(255,255,255,0.6)" }}>
            <Txt v="caption" color="#fff" style={{ fontWeight: "700" }}>
              {txt.tag}
            </Txt>
          </View>
          <View style={{ position: "absolute", left: 16, right: 16, bottom: 14, gap: 0 }}>
            <Txt color="#fff" style={{ fontSize: 32, lineHeight: 36, fontWeight: "900", letterSpacing: -0.8 }}>
              {txt.title}
            </Txt>
            {txt.head ? (
              <Txt v="small" color="rgba(255,255,255,0.9)" numberOfLines={1} style={{ fontWeight: "600" }}>
                {txt.head}
              </Txt>
            ) : null}
          </View>
        </View>

        <View style={{ padding: 16, gap: 12 }}>
          <View style={{ flexDirection: "row", gap: 8 }}>
            {facts.map((x) => (
              <View key={x.k} style={{ flex: 1, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 14, backgroundColor: c.cardAlt, gap: 2 }}>
                <Txt v="caption" muted>
                  {x.k}
                </Txt>
                <Txt v="h3" style={{ fontSize: 15 }} numberOfLines={1}>
                  {x.v}
                </Txt>
              </View>
            ))}
          </View>
          <View style={{ flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", gap: space.md }}>
            <View>
              <Txt v="caption" muted>
                {t("h_from")}
              </Txt>
              <Txt style={{ fontSize: 22, lineHeight: 28, fontWeight: "900" }}>{from ? formatPrice(from) : "—"}</Txt>
            </View>
            {taken != null && left != null && left > 0 ? (
              <View style={{ width: 140, gap: 6, paddingBottom: 4 }}>
                <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "flex-end", gap: 6 }}>
                  <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: c.seal }} />
                  <Txt v="caption" style={{ fontWeight: "700" }}>
                    {before}
                    <Txt v="caption" color={c.seal} style={{ fontWeight: "900" }}>
                      {left}
                    </Txt>
                    {after}
                  </Txt>
                </View>
                <View style={{ height: 5, borderRadius: 3, backgroundColor: c.cardAlt, overflow: "hidden" }}>
                  <View style={{ width: `${Math.round(taken * 100)}%`, height: "100%", backgroundColor: c.seal, borderRadius: 3 }} />
                </View>
              </View>
            ) : null}
          </View>
          {/* Looks like a button; the whole card is the tap target. Room on the right for the bookmark. */}
          <View style={{ height: 48, marginRight: 58, borderRadius: 16, backgroundColor: c.seal, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 }}>
            <Txt v="h3" color="#fff">
              {t("k_details")}
            </Txt>
            <Icon ios="arrow.right" md="arrow_forward" size={16} color="#fff" weight="bold" />
          </View>
        </View>
      </ZoomLink>
      {/* Outside the card's link so it isn't a button inside a button. */}
      <View style={{ position: "absolute", right: 16, bottom: 16 }}>
        <SaveButton id={course.id} />
      </View>
    </View>
  );
}

/** One line of the courses list after the featured card: photo, level, one line, price. */
export function CourseLine({ course }: { course: CourseLive }) {
  const c = useTheme();
  const dark = useColorScheme() === "dark";
  const { t } = useI18n();
  const txt = useCourseText(course);
  const { from } = coursePlans(course);
  const left = course.seatsLeft;
  return (
    <Tap
      onPress={() => openCourse(course.id)}
      scaleTo={0.98}
      accessibilityRole="button"
      accessibilityLabel={txt.title}
      style={[{ flexDirection: "row", alignItems: "center", gap: 14, height: 116, paddingRight: 12, borderRadius: 24, overflow: "hidden", backgroundColor: c.card, borderWidth: dark ? 1 : 0, borderColor: c.line }, shadow("#000", 8, 24, dark ? 0 : 0.06)]}
    >
      <View style={{ width: 112, height: "100%" }}>
        <Img src={course.poster || course.image} style={{ width: "100%", height: "100%" }} />
        <LinearGradient colors={["rgba(0,0,0,0)", "rgba(0,0,0,0.6)"]} locations={[0.4, 1]} style={{ position: "absolute", inset: 0 }} />
        <Txt color="#fff" style={{ position: "absolute", left: 12, bottom: 10, fontSize: 20, lineHeight: 24, fontWeight: "900", letterSpacing: -0.4 }}>
          {txt.title}
        </Txt>
      </View>
      <View style={{ flex: 1, gap: 3 }}>
        <Txt style={{ fontSize: 11, lineHeight: 14, fontWeight: "800", letterSpacing: 1, textTransform: "uppercase" }} color={c.seal}>
          {txt.tag}
        </Txt>
        <Txt v="h3" style={{ fontSize: 15, lineHeight: 20 }} numberOfLines={2}>
          {txt.head || txt.sum}
        </Txt>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 2 }}>
          <Txt v="small" style={{ fontWeight: "900" }}>
            {from ? formatPrice(from) : "—"}
          </Txt>
          {left != null && left > 0 && left <= 5 ? (
            <Txt v="caption" color={c.seal} numberOfLines={1} style={{ flexShrink: 1, fontWeight: "700" }}>
              · {t("h_left").replace("{n}", String(left))}
            </Txt>
          ) : null}
        </View>
      </View>
      <Icon ios="chevron.right" md="chevron_right" size={16} color={c.muted} />
    </Tap>
  );
}
