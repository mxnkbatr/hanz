import { LinearGradient } from "expo-linear-gradient";
import { Link, router, type Href } from "expo-router";
import type { ReactNode } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

import { useI18n } from "@/lib/i18n";
import { formatPrice, loc, plansForLevel, programFromInterest, programs, type CourseLive } from "@/shared";
import { radius, shadow, space, useTheme } from "@/theme";
import { Img, Pill, Tap, Txt } from "./ui";

const HANZI = "一二三四五六";

export function courseHanzi(c: CourseLive) {
  return c.level ? HANZI[c.level - 1] : "汉";
}

/** Plans and the lowest price, exactly as the website's course page works them out. */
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

/** Wide row card for the courses list. */
export function CourseRow({ course }: { course: CourseLive }) {
  const c = useTheme();
  const { t } = useI18n();
  const txt = useCourseText(course);
  const { from } = coursePlans(course);
  const seatsPct =
    course.seatsTotal && course.seatsLeft != null ? 1 - course.seatsLeft / course.seatsTotal : undefined;
  return (
    <ZoomLink id={course.id} scaleTo={0.975} style={[{ borderRadius: radius.xl }, shadow("#000", 8, 22, 0.07)]} cardStyle={{ backgroundColor: c.card, borderRadius: radius.xl, overflow: "hidden" }}>
      <View style={{ height: 168 }}>
        <Img src={course.poster || course.image} style={{ width: "100%", height: "100%" }} />
        <LinearGradient colors={["transparent", "rgba(8,6,6,0.75)"]} style={{ position: "absolute", inset: 0 }} />
        <Txt style={{ position: "absolute", right: 16, bottom: -6, fontSize: 84, lineHeight: 96, fontWeight: "900", color: "rgba(255,255,255,0.9)" }}>
          {courseHanzi(course)}
        </Txt>
        <View style={{ position: "absolute", left: space.lg, bottom: space.lg, gap: 6 }}>
          <Pill tone="glass">{txt.tag}</Pill>
          <Txt v="title" color="#fff">
            {txt.title}
          </Txt>
        </View>
      </View>
      <View style={{ padding: space.lg, gap: space.md }}>
        <Txt v="small" color={c.inkSoft} numberOfLines={2}>
          {txt.sum}
        </Txt>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <View>
            <Txt v="caption" muted>
              {t("a_from")}
            </Txt>
            <Txt v="h3">{from ? formatPrice(from) : "—"}</Txt>
          </View>
          {seatsPct != null ? (
            <View style={{ alignItems: "flex-end", gap: 6 }}>
              <Txt v="caption" color={course.seatsLeft! <= 5 ? c.seal : c.muted}>
                {t("a_seats_left").replace("{n}", String(course.seatsLeft))}
              </Txt>
              <View style={{ width: 96, height: 5, borderRadius: 3, backgroundColor: c.cardAlt, overflow: "hidden" }}>
                <View style={{ width: `${Math.round(seatsPct * 100)}%`, height: "100%", backgroundColor: c.seal, borderRadius: 3 }} />
              </View>
            </View>
          ) : null}
        </View>
      </View>
    </ZoomLink>
  );
}
