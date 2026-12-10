import { BlurView } from "expo-blur";
import { router } from "expo-router";
import { useState } from "react";
import { FlatList, Platform, RefreshControl, useWindowDimensions, View } from "react-native";
import Animated, {
  Extrapolation,
  FadeInDown,
  interpolate,
  runOnJS,
  useAnimatedReaction,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { DailyHanzi } from "@/components/daily-hanzi";
import { Bell } from "@/components/header";
import { LevelTestCard, ProgramCards, ScholarshipBanner, WhyKhanz } from "@/components/home";
import { EnrollCard, GAP, HeroToday, LevelCarousel, QuickRow, StatsRow, StreakPill, WeekCard } from "@/components/home-today";
import { NewsRow } from "@/components/news";
import { Img, SectionHead, Txt } from "@/components/ui";
import { useContent } from "@/lib/content";
import { useI18n } from "@/lib/i18n";
import { usePrefs } from "@/lib/prefs";
import { loc } from "@/shared";
import { hanziSerif, shadow, space, useTheme } from "@/theme";

/** Cards rise in one after another, 60 ms apart. */
const enter = (i: number) => FadeInDown.delay(60 + i * 60).springify().damping(18).stiffness(140);

export default function Home() {
  const c = useTheme();
  const { t, lang } = useI18n();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const { courses, news, team, refresh, refreshing, offline } = useContent();
  const { level } = usePrefs();
  const recommended = level ? courses.find((x) => x.id === `hsk${level}`) : undefined;

  const y = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    y.value = e.contentOffset.y;
  });
  const barStyle = useAnimatedStyle(() => ({ opacity: interpolate(y.value, [20, 80], [0, 1], Extrapolation.CLAMP) }));

  // Stats count up once their row scrolls into view.
  const [statsY, setStatsY] = useState(0);
  const [statsSeen, setStatsSeen] = useState(false);
  useAnimatedReaction(
    () => statsY > 0 && y.value + height > statsY + 60,
    (now, before) => {
      if (now && !before) runOnJS(setStatsSeen)(true);
    },
    [statsY, height],
  );

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: insets.top + 68, paddingBottom: 110 + insets.bottom }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={c.seal} progressViewOffset={insets.top + 50} />}
      >
        <Animated.View entering={enter(0)}>
          <HeroToday y={y} />
        </Animated.View>

        <Animated.View entering={enter(1)} style={{ marginTop: GAP }}>
          <WeekCard />
        </Animated.View>

        <Animated.View entering={enter(2)} style={{ marginTop: space.xxl }}>
          <SectionHead edge={16} title={t("a_daily")} action={t("h_daily_tap")} />
          <DailyHanzi />
        </Animated.View>

        <Animated.View entering={enter(3)} style={{ marginTop: GAP }}>
          <EnrollCard />
        </Animated.View>

        <Animated.View entering={enter(4)} style={{ marginTop: space.xxl }}>
          <SectionHead edge={16} title={t("h_courses")} action={t("a_see_all")} onAction={() => router.navigate("/courses")} />
          <LevelCarousel />
        </Animated.View>

        <Animated.View entering={enter(5)} style={{ marginTop: GAP }} onLayout={(e) => setStatsY(e.nativeEvent.layout.y)}>
          <StatsRow go={statsSeen} />
        </Animated.View>

        <Animated.View entering={enter(6)} style={{ marginTop: GAP }}>
          <QuickRow />
        </Animated.View>

        {/* No level yet: invite to the placement quiz (the HSK cards above cover the rest). */}
        {recommended ? null : (
          <Animated.View entering={enter(7)} style={{ marginTop: space.xxl }}>
            <LevelTestCard />
          </Animated.View>
        )}

        <Animated.View entering={enter(8)} style={{ marginTop: space.xxl }}>
          <SectionHead edge={16} title={t("a_programs_home")} />
          <ProgramCards />
        </Animated.View>

        <Animated.View entering={enter(9)} style={{ marginTop: space.md }}>
          <ScholarshipBanner />
        </Animated.View>

        <Animated.View entering={enter(10)} style={{ marginTop: space.xxl }}>
          <SectionHead edge={16} title={t("a_why")} />
          <WhyKhanz />
        </Animated.View>

        {/* Teachers */}
        <Animated.View entering={enter(11)} style={{ marginTop: space.xl }}>
          <SectionHead edge={16} title={t("a_teachers")} />
          <FlatList
            horizontal
            data={team.filter((m) => m.photo)}
            keyExtractor={(m) => m.id}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 16, gap: space.lg, paddingBottom: space.lg }}
            renderItem={({ item: m }) => (
              <View style={{ width: 92, alignItems: "center", gap: 8 }}>
                <View style={{ padding: 3, borderRadius: 50, borderWidth: 2, borderColor: c.seal }}>
                  <Img src={m.photo} style={{ width: 78, height: 78, borderRadius: 39 }} />
                </View>
                <Txt v="caption" numberOfLines={2} style={{ textAlign: "center" }}>
                  {loc(lang, t, m.name, m.nameKey)}
                </Txt>
              </View>
            )}
          />
        </Animated.View>

        {/* News */}
        <Animated.View entering={enter(12)} style={{ marginTop: space.lg }}>
          <SectionHead edge={16} title={t("a_news")} action={t("a_see_all")} onAction={() => router.navigate("/news")} />
          <View style={{ paddingHorizontal: 16, gap: space.md }}>
            {news.slice(0, 3).map((n) => (
              <NewsRow key={n.id} item={n} />
            ))}
          </View>
        </Animated.View>

        {offline ? (
          <Txt v="caption" muted style={{ textAlign: "center", marginTop: space.xl }}>
            {t("a_offline")}
          </Txt>
        ) : null}
      </Animated.ScrollView>

      {/* Top bar: logo, streak and bell; glass appears once content slides under it */}
      <View style={{ position: "absolute", top: 0, left: 0, right: 0, height: insets.top + 62 }} pointerEvents="box-none">
        <Animated.View style={[{ position: "absolute", inset: 0 }, barStyle]}>
          <BlurView tint={c.blurTint} intensity={80} style={{ flex: 1, borderBottomWidth: 0.5, borderBottomColor: c.line, backgroundColor: Platform.OS === "web" ? `${c.bg}E6` : undefined }} />
        </Animated.View>
        <View style={{ position: "absolute", left: 16, right: 16, bottom: 8, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }} accessibilityRole="header" accessibilityLabel="KHANZ Academy">
            <View style={[{ width: 40, height: 40, borderRadius: 12, backgroundColor: c.seal, alignItems: "center", justifyContent: "center" }, shadow(c.seal, 6, 14, 0.3)]}>
              <Txt style={{ color: "#fff", fontWeight: "900", fontSize: 23, lineHeight: 28, fontFamily: hanziSerif }}>汉</Txt>
            </View>
            <View>
              <Txt style={{ fontSize: 19, lineHeight: 20, fontWeight: "900", letterSpacing: 0.5 }}>KHANZ</Txt>
              <Txt style={{ fontSize: 9, lineHeight: 11, fontWeight: "700", letterSpacing: 3.2 }} color={c.muted}>
                {t("a_brand_sub")}
              </Txt>
            </View>
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <StreakPill />
            <Bell />
          </View>
        </View>
      </View>
    </View>
  );
}
