import { LinearGradient } from "expo-linear-gradient";
import { Link, router, type Href } from "expo-router";
import type { ReactNode } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

import { useI18n } from "@/lib/i18n";
import { formatPrice, loc, plansForLevel, programFromInterest, programs, type CourseLive } from "@/shared";
import { radius, shadow, space, useTheme } from "@/theme";
import { Icon, Img, Pill, Tap, Txt } from "./ui";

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

function InfoCell({ ios, md, label, value, first }: { ios: string; md: string; label: string; value: string; first?: boolean }) {
  const c = useTheme();
  return (
    <View style={{ flex: 1, flexDirection: "row", gap: 8, paddingLeft: first ? 0 : 10, borderLeftWidth: first ? 0 : 1, borderLeftColor: c.line }}>
      <Icon ios={ios as never} md={md as never} size={18} color={c.seal} />
      <View style={{ flex: 1, gap: 1 }}>
        <Txt v="caption" muted numberOfLines={1} style={{ fontSize: 11 }}>
          {label}
        </Txt>
        <Txt v="small" style={{ fontWeight: "700" }} numberOfLines={1}>
          {value}
        </Txt>
      </View>
    </View>
  );
}

/**
 * Full course card for the courses list (and "For you" on Home): photo header
 * with the level and a seal corner, then duration · format · level, price,
 * seats left and a clear call to action.
 */
export function CourseRow({ course }: { course: CourseLive }) {
  const c = useTheme();
  const { t } = useI18n();
  const txt = useCourseText(course);
  const { from } = coursePlans(course);
  const total = course.seatsTotal ?? 0;
  const left = course.seatsLeft;
  const taken = total && left != null ? 1 - left / total : undefined;
  const format = course.format === "online" ? t("k_online") : t("k_classroom");
  return (
    <ZoomLink id={course.id} scaleTo={0.98} style={[{ borderRadius: radius.xl }, shadow("#000", 10, 26, 0.09)]} cardStyle={{ backgroundColor: c.card, borderRadius: radius.xl, overflow: "hidden" }}>
      <View style={{ height: 190 }}>
        <Img src={course.poster || course.image} style={{ width: "100%", height: "100%" }} />
        <LinearGradient colors={["rgba(8,6,6,0.82)", "rgba(8,6,6,0.35)", "transparent"]} locations={[0, 0.55, 1]} start={{ x: 0, y: 0.6 }} end={{ x: 1, y: 0.4 }} style={{ position: "absolute", inset: 0 }} />
        {/* Seal corner with the level's numeral */}
        <View style={{ position: "absolute", right: -46, bottom: -46, width: 120, height: 120, backgroundColor: c.seal, transform: [{ rotate: "45deg" }] }} />
        <Txt style={{ position: "absolute", right: 10, bottom: 4, fontSize: 30, lineHeight: 36, fontWeight: "900", color: "#fff" }}>{courseHanzi(course)}</Txt>
        <View style={{ position: "absolute", left: space.lg, bottom: space.lg + 10, right: 80, gap: 6 }}>
          <View style={{ alignSelf: "flex-start", paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill, borderWidth: 1.5, borderColor: "rgba(255,255,255,0.85)" }}>
            <Txt v="caption" color="#fff">
              {txt.tag}
            </Txt>
          </View>
          <Txt color="#fff" style={{ fontSize: 40, lineHeight: 44, fontWeight: "900", letterSpacing: -1 }}>
            {txt.title}
          </Txt>
          {txt.head ? (
            <Txt v="small" color="rgba(255,255,255,0.9)" numberOfLines={1} style={{ fontWeight: "600" }}>
              {txt.head}
            </Txt>
          ) : null}
        </View>
      </View>

      <View style={{ marginTop: -14, borderTopLeftRadius: 18, borderTopRightRadius: 18, backgroundColor: c.card, padding: space.lg, gap: space.md }}>
        <Txt v="body" color={c.inkSoft} numberOfLines={2} style={{ fontSize: 15, lineHeight: 21 }}>
          {txt.sum}
        </Txt>
        <View style={{ flexDirection: "row" }}>
          <InfoCell first ios="calendar" md="calendar_month" label={t("k_dur")} value={durationLabel(course, t)} />
          <InfoCell ios={course.format === "online" ? "play.rectangle" : "building.2"} md={course.format === "online" ? "smart_display" : "apartment"} label={t("k_format")} value={format} />
          <InfoCell ios="chart.bar.fill" md="signal_cellular_alt" label={t("k_level")} value={course.level ? `HSK ${course.level}` : txt.tag} />
        </View>
        <View style={{ height: 1, backgroundColor: c.line }} />
        <View style={{ flexDirection: "row", alignItems: "center", gap: space.md }}>
          <View style={{ flex: 1 }}>
            <Txt v="caption" muted>
              {t("a_from")}
            </Txt>
            <Txt v="h2" style={{ fontWeight: "900" }}>
              {from ? formatPrice(from) : "—"}
            </Txt>
          </View>
          {taken != null && left != null ? (
            <View style={{ flex: 1.2, paddingLeft: space.md, borderLeftWidth: 1, borderLeftColor: c.line, gap: 4 }}>
              <Txt v="caption" muted>
                {t("k_seats")}
              </Txt>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <Txt v="h2" color={left <= 5 ? c.seal : c.ink} style={{ fontWeight: "900" }}>
                  {left}
                </Txt>
                <Txt v="caption" muted>
                  {t("k_seats_n")}
                </Txt>
                <View style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: c.cardAlt, overflow: "hidden" }}>
                  <View style={{ width: `${Math.round(taken * 100)}%`, height: "100%", backgroundColor: c.seal, borderRadius: 3 }} />
                </View>
              </View>
            </View>
          ) : null}
        </View>
        {/* Looks like a button; the whole card is the tap target. */}
        <View style={{ height: 50, borderRadius: radius.pill, backgroundColor: c.seal, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 }}>
          <Txt v="h3" color="#fff">
            {t("k_more")}
          </Txt>
          <Icon ios="arrow.right" md="arrow_forward" size={16} color="#fff" weight="bold" />
        </View>
      </View>
    </ZoomLink>
  );
}
