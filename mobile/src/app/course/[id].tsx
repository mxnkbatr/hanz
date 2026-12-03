import { router, useLocalSearchParams } from "expo-router";
import { View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { courseHanzi, coursePlans, useCourseText } from "@/components/course";
import { ParallaxDetail } from "@/components/detail";
import { Button, Icon, Img, Pill, Txt } from "@/components/ui";
import { useContent } from "@/lib/content";
import { useI18n } from "@/lib/i18n";
import { formatPrice, loc } from "@/shared";
import { radius, shadow, space, useTheme } from "@/theme";

const enter = (i: number) => FadeInDown.delay(120 + i * 60).springify().damping(18);

export default function CourseDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { courses, team } = useContent();
  const course = courses.find((x) => x.id === id) ?? courses[0];
  const c = useTheme();
  const { t, lang } = useI18n();
  const txt = useCourseText(course);
  const { plans, from } = coursePlans(course);
  const teachers = team.filter((m) => course.teacherIds?.includes(m.id));
  const enroll = () => router.push({ pathname: "/enroll", params: { course: course.id } });

  const info = [
    { ios: "chart.bar.fill", md: "signal_cellular_alt", k: "a_info_level", v: txt.tag },
    {
      ios: "person.2.fill",
      md: "group",
      k: "a_info_seats",
      v: course.seatsLeft != null ? `${course.seatsLeft} / ${course.seatsTotal}` : "—",
    },
    { ios: "clock.fill", md: "schedule", k: "a_info_hours", v: t("a_hours_v") },
  ] as const;

  return (
    <ParallaxDetail
      image={course.poster || course.image}
      title={txt.title}
      heroOverlay={
        <>
          <Txt style={{ position: "absolute", right: 20, bottom: 24, fontSize: 150, lineHeight: 170, fontWeight: "900", color: "rgba(255,255,255,0.92)" }}>
            {courseHanzi(course)}
          </Txt>
          <View style={{ position: "absolute", left: space.xl, bottom: 48, gap: 10 }}>
            <Pill tone="glass">{txt.tag}</Pill>
            <Txt v="hero" color="#fff" style={{ fontSize: 48, lineHeight: 52 }}>
              {txt.title}
            </Txt>
          </View>
        </>
      }
      footer={
        <View style={{ flexDirection: "row", alignItems: "center", gap: space.lg }}>
          <View style={{ flex: 1 }}>
            <Txt v="caption" muted>
              {t("a_from")}
            </Txt>
            <Txt v="h2">{from ? formatPrice(from) : "—"}</Txt>
          </View>
          <Button title={t("a_enroll")} onPress={enroll} style={{ flex: 1.3 }} />
        </View>
      }
    >
      <View style={{ paddingHorizontal: space.xl, gap: space.xxl }}>
        <Animated.View entering={enter(0)} style={{ gap: space.sm }}>
          <Txt v="h2">{txt.head || txt.fullTitle}</Txt>
          <Txt v="body" color={c.inkSoft}>
            {txt.body}
          </Txt>
        </Animated.View>

        <Animated.View entering={enter(1)} style={{ flexDirection: "row", gap: space.sm }}>
          {info.map((x) => (
            <View key={x.k} style={{ flex: 1, backgroundColor: c.card, borderRadius: radius.lg, padding: space.md, gap: 6, borderWidth: 1, borderColor: c.line }}>
              <Icon ios={x.ios} md={x.md} size={18} color={c.seal} />
              <Txt v="caption" muted>
                {t(x.k)}
              </Txt>
              <Txt v="small" style={{ fontWeight: "700" }} numberOfLines={1}>
                {x.v}
              </Txt>
            </View>
          ))}
        </Animated.View>

        {plans.length ? (
          <Animated.View entering={enter(2)} style={{ gap: space.md }}>
            <Txt v="h2">{t("cd_price")}</Txt>
            {plans.map((p, i) => (
              <View
                key={p.id}
                style={[
                  { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: space.lg, borderRadius: radius.lg, backgroundColor: i === 0 ? c.ink : c.card },
                  i === 0 ? shadow("#000", 10, 24, 0.18) : undefined,
                ]}
              >
                <Txt v="h3" color={i === 0 ? c.bg : c.ink}>
                  {t(p.labelKey)}
                </Txt>
                <Txt v="h3" color={i === 0 ? c.gold : c.seal}>
                  {formatPrice(p.amount)}
                </Txt>
              </View>
            ))}
          </Animated.View>
        ) : null}

        {course.highlights?.length ? (
          <Animated.View entering={enter(3)} style={{ gap: space.md }}>
            <Txt v="h2">{t("a_highlights")}</Txt>
            {course.highlights.map((h) => (
              <View key={h} style={{ flexDirection: "row", gap: space.md, alignItems: "flex-start" }}>
                <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: c.sealSoft, alignItems: "center", justifyContent: "center", marginTop: 1 }}>
                  <Icon ios="checkmark" md="check" size={13} color={c.seal} weight="bold" />
                </View>
                <Txt v="body" style={{ flex: 1 }}>
                  {t(h)}
                </Txt>
              </View>
            ))}
          </Animated.View>
        ) : null}

        {teachers.length ? (
          <Animated.View entering={enter(4)} style={{ gap: space.md }}>
            <Txt v="h2">{t("a_taught_by")}</Txt>
            {teachers.map((m) => (
              <View key={m.id} style={{ flexDirection: "row", alignItems: "center", gap: space.md, backgroundColor: c.card, borderRadius: radius.lg, padding: space.md }}>
                <Img src={m.photo} style={{ width: 56, height: 56, borderRadius: 28 }} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Txt v="h3">{loc(lang, t, m.name, m.nameKey)}</Txt>
                  <Txt v="small" muted numberOfLines={1}>
                    {loc(lang, t, m.role, m.roleKey)}
                  </Txt>
                </View>
              </View>
            ))}
          </Animated.View>
        ) : null}

        {course.ctaKey ? (
          <Txt v="h3" color={c.seal} style={{ textAlign: "center" }}>
            {t(course.ctaKey)}
          </Txt>
        ) : null}
      </View>
    </ParallaxDetail>
  );
}
