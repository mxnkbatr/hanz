import { useEffect, useMemo, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, TextInput, useColorScheme, View } from "react-native";
import Animated, { FadeIn, useAnimatedScrollHandler, useSharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { CourseLine, coursePlans, CourseRow } from "@/components/course";
import { EmptyState } from "@/components/empty";
import { HskPath, TestBanner } from "@/components/courses-top";
import { AppBrandRow } from "@/components/header";
import { GlassBar } from "@/components/screen";
import { Appear, haptic, Icon, SectionHead, Tap, Txt } from "@/components/ui";
import { useContent } from "@/lib/content";
import { useI18n } from "@/lib/i18n";
import { loc, type CourseLive } from "@/shared";
import { radius, shadow, space, useTheme } from "@/theme";

const FILTERS = [{ id: "all" }, { id: "beginner" }, { id: "intermediate" }, { id: "advanced" }] as const;
type FilterId = (typeof FILTERS)[number]["id"];

const EDGE = 16;

const SORTS = ["level", "price", "seats"] as const;
type Sort = (typeof SORTS)[number];

/** One searchable line per course: level, title, headline, summary, tag. */
function useHaystack(courses: CourseLive[]) {
  const { t, lang } = useI18n();
  return useMemo(
    () =>
      new Map(
        courses.map((x) => [
          x.id,
          [x.level ? `hsk ${x.level} hsk${x.level}` : "", loc(lang, t, x.title, x.titleKey), x.unitKey ? t(x.unitKey) : "", x.sumKey ? t(x.sumKey) : "", loc(lang, t, x.tag, x.tagKey)]
            .join(" ")
            .toLowerCase(),
        ]),
      ),
    [courses, t, lang],
  );
}

/** Courses: brand header, placement test, search, HSK path, level chips, a featured card and photo rows. */
export default function Courses() {
  const c = useTheme();
  const dark = useColorScheme() === "dark";
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const { courses, refresh, refreshing } = useContent();
  const [filter, setFilter] = useState<FilterId>("all");
  const [q, setQ] = useState("");
  const [needle, setNeedle] = useState("");
  useEffect(() => {
    const id = setTimeout(() => setNeedle(q.trim().toLowerCase()), 300);
    return () => clearTimeout(id);
  }, [q]);
  const [sort, setSort] = useState<Sort>("level");
  const [sortOpen, setSortOpen] = useState(false);
  const hay = useHaystack(courses);

  const y = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    y.value = e.contentOffset.y;
  });

  // Only offer the stages that actually have a course.
  const filters = FILTERS.filter((f) => f.id === "all" || courses.some((x) => x.filter === f.id));
  const list = useMemo(() => {
    const out = courses.filter((x) => (filter === "all" || x.filter === filter) && (!needle || hay.get(x.id)?.includes(needle)));
    const price = (x: CourseLive) => coursePlans(x).from || Number.MAX_SAFE_INTEGER;
    if (sort === "price") out.sort((a, b) => price(a) - price(b));
    if (sort === "seats") out.sort((a, b) => (a.seatsLeft ?? 999) - (b.seatsLeft ?? 999));
    if (sort === "level") out.sort((a, b) => (a.level ?? 99) - (b.level ?? 99));
    return out;
  }, [courses, filter, needle, sort, hay]);

  const header = (
    <View style={{ gap: 14, marginBottom: 14 }}>
      <View style={{ paddingHorizontal: EDGE }}>
        <AppBrandRow />
      </View>

      {/* Title */}
      <View style={{ paddingHorizontal: EDGE, marginTop: 6 }}>
        <Txt style={{ fontSize: 30, lineHeight: 36, fontWeight: "900", letterSpacing: -0.5 }}>
          {t("nav_courses")}
        </Txt>
        <Txt v="small" muted style={{ marginTop: 2 }}>
          {t("k_lead")}
        </Txt>
      </View>

      <TestBanner />

      {/* Search + sort */}
      <View style={{ flexDirection: "row", gap: 10, paddingHorizontal: EDGE }}>
        <View style={[{ flex: 1, flexDirection: "row", alignItems: "center", gap: space.sm, height: 52, paddingHorizontal: space.lg, borderRadius: 18, backgroundColor: c.card, borderWidth: dark ? 1 : 0, borderColor: c.line }, shadow("#000", 6, 18, dark ? 0 : 0.06)]}>
          <Icon ios="magnifyingglass" md="search" size={19} color={c.inkSoft} />
          <TextInput
            value={q}
            onChangeText={setQ}
            placeholder={t("k_search")}
            placeholderTextColor={c.muted}
            selectionColor={c.seal}
            returnKeyType="search"
            style={{ flex: 1, fontSize: 15, color: c.ink, outlineWidth: 0 }}
          />
          {q ? (
            <Tap onPress={() => setQ("")} hitSlop={10}>
              <Icon ios="xmark.circle.fill" md="cancel" size={18} color={c.muted} />
            </Tap>
          ) : null}
        </View>
        <Tap
          onPress={() => setSortOpen(!sortOpen)}
          style={[{ width: 52, height: 52, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: sortOpen || sort !== "level" ? c.seal : c.card, borderWidth: dark && !(sortOpen || sort !== "level") ? 1 : 0, borderColor: c.line }, shadow("#000", 6, 18, dark ? 0 : 0.06)]}
        >
          <Icon ios="slider.horizontal.3" md="tune" size={20} color={sortOpen || sort !== "level" ? "#fff" : c.ink} />
        </Tap>
      </View>

      {sortOpen ? (
        <Animated.View entering={FadeIn.duration(160)} style={{ marginHorizontal: EDGE, padding: 6, borderRadius: radius.lg, backgroundColor: c.card, borderWidth: 1, borderColor: c.line, gap: 2 }}>
          <Txt v="label" muted style={{ padding: 8 }}>
            {t("k_sort")}
          </Txt>
          {SORTS.map((s) => {
            const on = s === sort;
            return (
              <Tap
                key={s}
                onPress={() => {
                  setSort(s);
                  setSortOpen(false);
                  haptic.tap();
                }}
                style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 12, height: 44, borderRadius: 12, backgroundColor: on ? c.sealSoft : "transparent" }}
              >
                <Txt v="body" color={on ? c.seal : c.ink} style={{ fontWeight: on ? "800" : "500" }}>
                  {t(`k_sort_${s}`)}
                </Txt>
                {on ? <Icon ios="checkmark" md="check" size={16} color={c.seal} weight="bold" /> : null}
              </Tap>
            );
          })}
        </Animated.View>
      ) : null}

      <HskPath />

      {/* Level chips */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: EDGE, gap: 8 }}>
        {filters.map((f) => {
          const on = f.id === filter;
          return (
            <Tap
              key={f.id}
              onPress={() => setFilter(f.id)}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              style={[
                { justifyContent: "center", paddingHorizontal: 18, height: 44, borderRadius: radius.pill, backgroundColor: on ? c.seal : c.card, borderWidth: on ? 0 : StyleSheet.hairlineWidth, borderColor: c.line },
                on ? shadow(c.seal, 8, 16, 0.28) : null,
              ]}
            >
              <Txt v="small" color={on ? "#fff" : c.ink} style={{ fontWeight: "800" }}>
                {f.id === "all" ? `${t("a_all")} · ${courses.length}` : t(`k_f_${f.id}`)}
              </Txt>
            </Tap>
          );
        })}
      </ScrollView>

      {q || filter !== "all" ? (
        <Txt v="caption" muted style={{ paddingHorizontal: EDGE }}>
          {t("k_found").replace("{n}", String(list.length))}
        </Txt>
      ) : null}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Animated.FlatList
        data={list}
        keyExtractor={(x) => x.id}
        onScroll={onScroll}
        scrollEventThrottle={16}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: insets.top + space.md, paddingBottom: 110 + insets.bottom }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={c.seal} />}
        ListHeaderComponent={header}
        ListEmptyComponent={
          <EmptyState
            title={t("e_t_search")}
            body={t("e_d_search")}
            action={t("e_clear")}
            onAction={() => {
              setQ("");
              setFilter("all");
            }}
          />
        }
        renderItem={({ item, index }) => (
          <Appear index={index} style={{ paddingHorizontal: EDGE, marginBottom: index === 0 ? 0 : 10 }}>
            {index === 0 ? (
              <>
                <CourseRow course={item} />
                {list.length > 1 ? (
                  <View style={{ marginTop: space.xxl }}>
                    <SectionHead edge={0} title={t("k_others")} />
                  </View>
                ) : null}
              </>
            ) : (
              <CourseLine course={item} />
            )}
          </Appear>
        )}
      />
      <GlassBar title={t("nav_courses")} y={y} />
    </View>
  );
}

