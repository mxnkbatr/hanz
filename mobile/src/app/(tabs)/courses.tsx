import { useMemo, useState } from "react";
import { RefreshControl, ScrollView, View } from "react-native";
import Animated, { FadeIn, FadeInDown, LinearTransition, useAnimatedScrollHandler, useSharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { CourseRow } from "@/components/course";
import { GlassBar, LargeTitle } from "@/components/screen";
import { Tap, Txt } from "@/components/ui";
import { useContent } from "@/lib/content";
import { useI18n } from "@/lib/i18n";
import { radius, space, useTheme } from "@/theme";

const FILTERS = ["all", "beginner", "intermediate", "advanced"] as const;

export default function Courses() {
  const c = useTheme();
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const { courses, refresh, refreshing } = useContent();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("all");

  const y = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    y.value = e.contentOffset.y;
  });

  // Only offer the stages that actually have a course.
  const filters = FILTERS.filter((f) => f === "all" || courses.some((x) => x.filter === f));
  const list = useMemo(() => (filter === "all" ? courses : courses.filter((x) => x.filter === filter)), [courses, filter]);

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Animated.FlatList
        data={list}
        keyExtractor={(x) => x.id}
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        itemLayoutAnimation={LinearTransition.springify().damping(20)}
        contentContainerStyle={{ paddingTop: insets.top + 24, paddingBottom: 140 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={c.seal} />}
        ListHeaderComponent={
          <LargeTitle title={t("nav_courses")} y={y}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: space.lg, marginHorizontal: -space.xl }} contentContainerStyle={{ paddingHorizontal: space.xl, gap: space.sm }}>
              {filters.map((f) => {
                const on = f === filter;
                return (
                  <Tap
                    key={f}
                    onPress={() => setFilter(f)}
                    style={{
                      paddingHorizontal: 18,
                      height: 38,
                      justifyContent: "center",
                      borderRadius: radius.pill,
                      backgroundColor: on ? c.ink : c.card,
                      borderWidth: on ? 0 : 1,
                      borderColor: c.line,
                    }}
                  >
                    <Txt v="small" color={on ? c.bg : c.ink} style={{ fontWeight: "700" }}>
                      {f === "all" ? t("a_all") : t(`tag_${f}`)}
                    </Txt>
                  </Tap>
                );
              })}
            </ScrollView>
          </LargeTitle>
        }
        renderItem={({ item, index }) => (
          <Animated.View
            entering={FadeInDown.delay(index * 60).springify().damping(18)}
            exiting={FadeIn.duration(1)}
            style={{ paddingHorizontal: space.xl, marginBottom: space.lg }}
          >
            <CourseRow course={item} />
          </Animated.View>
        )}
      />
      <GlassBar title={t("nav_courses")} y={y} />
    </View>
  );
}
