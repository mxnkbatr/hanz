import { BlurView } from "expo-blur";
import { router } from "expo-router";
import { Platform, FlatList, Linking, RefreshControl, useWindowDimensions, View } from "react-native";
import Animated, {
  Extrapolation,
  FadeInDown,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  ZoomIn,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { CourseCardTall, CourseRow } from "@/components/course";
import { DailyHanzi } from "@/components/daily-hanzi";
import { HomeHero, LevelTestCard, ProgramCards, ScholarshipBanner, StatsCard, WhyKhanz } from "@/components/home";
import { NewsRow } from "@/components/news";
import { Icon, Img, SectionHead, Tap, Txt } from "@/components/ui";
import { useContent } from "@/lib/content";
import { useI18n } from "@/lib/i18n";
import { useInbox } from "@/lib/inbox";
import { usePrefs } from "@/lib/prefs";
import { loc } from "@/shared";
import { radius, shadow, space, useTheme } from "@/theme";

function RoundButton({ onPress, children }: { onPress: () => void; children: React.ReactNode }) {
  const c = useTheme();
  return (
    <Tap
      onPress={onPress}
      style={[{ width: 40, height: 40, borderRadius: 20, backgroundColor: c.card, alignItems: "center", justifyContent: "center" }, shadow("#000", 4, 12, 0.08)]}
    >
      {children}
    </Tap>
  );
}

/** Bell with the unread count; the badge pops in when something new arrives. */
function Bell() {
  const c = useTheme();
  const { unread } = useInbox();
  return (
    <RoundButton onPress={() => router.push("/notifications")}>
      <Icon ios={unread ? "bell.badge.fill" : "bell"} md="notifications" size={17} color={unread ? c.seal : c.ink} />
      {unread ? (
        <Animated.View
          key={unread}
          entering={ZoomIn.springify().damping(10)}
          style={{ position: "absolute", top: -4, right: -4, minWidth: 18, height: 18, paddingHorizontal: 4, borderRadius: 9, backgroundColor: c.seal, alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: c.bg }}
        >
          <Txt style={{ color: "#fff", fontSize: 10, lineHeight: 12, fontWeight: "800" }}>{unread > 9 ? "9+" : unread}</Txt>
        </Animated.View>
      ) : null}
    </RoundButton>
  );
}

const enter = (i: number) => FadeInDown.delay(60 + i * 70).springify().damping(18).stiffness(140);

export default function Home() {
  const c = useTheme();
  const { t, lang } = useI18n();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { courses, news, team, academy, refresh, refreshing, offline } = useContent();
  const { level } = usePrefs();
  const recommended = level ? courses.find((x) => x.id === `hsk${level}`) : undefined;

  const y = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    y.value = e.contentOffset.y;
  });
  const barStyle = useAnimatedStyle(() => ({ opacity: interpolate(y.value, [20, 80], [0, 1], Extrapolation.CLAMP) }));

  const cardW = Math.min(width * 0.72, 320);
  const phone = academy.phoneRaw?.[0];

  const quick = [
    { key: "a_quick_enroll", ios: "square.and.pencil", md: "edit_square", run: () => router.push("/enroll") },
    { key: "a_quick_call", ios: "phone", md: "call", run: () => phone && Linking.openURL(`tel:${phone}`) },
    { key: "a_quick_chat", ios: "ellipsis.message", md: "sms", run: () => Linking.openURL(academy.messenger) },
    {
      key: "a_quick_map",
      ios: "mappin.and.ellipse",
      md: "location_on",
      run: () => Linking.openURL(`https://maps.google.com/?q=${encodeURIComponent("Union Building, Ulaanbaatar")}`),
    },
  ] as const;

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: insets.top + 66, paddingBottom: 140 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={c.seal} progressViewOffset={insets.top + 50} />}
      >
        <Animated.View entering={enter(0)}>
          <HomeHero y={y} />
        </Animated.View>

        <Animated.View entering={enter(1)} style={{ marginTop: space.lg }}>
          <StatsCard
            stats={[
              { n: academy.graduates, k: "a_graduates", ios: "person.3.fill", md: "groups" },
              { n: `${academy.yearsExp}+`, k: "a_years", ios: "calendar", md: "calendar_month" },
              { n: academy.partnerUniversities, k: "a_unis", ios: "graduationcap", md: "school" },
            ]}
          />
        </Animated.View>

        {/* Quick actions */}
        <Animated.View entering={enter(2)} style={{ flexDirection: "row", gap: space.sm, marginHorizontal: space.xl, marginTop: space.md }}>
          {quick.map((q, i) => (
            <Tap
              key={q.key}
              onPress={q.run}
              style={[
                { flex: 1, alignItems: "center", gap: 8, paddingVertical: space.lg, borderRadius: radius.lg, backgroundColor: i === 0 ? c.seal : c.card },
                i === 0 ? shadow(c.seal, 10, 22, 0.3) : shadow("#000", 6, 16, 0.05),
              ]}
            >
              <Icon ios={q.ios} md={q.md} size={24} color={i === 0 ? c.onSeal : c.seal} />
              <Txt v="caption" color={i === 0 ? c.onSeal : c.inkSoft}>
                {t(q.key)}
              </Txt>
            </Tap>
          ))}
        </Animated.View>

        {/* Programmes */}
        <Animated.View entering={enter(3)} style={{ marginTop: space.xxl }}>
          <SectionHead title={t("a_programs_home")} action={t("a_see_all")} onAction={() => router.navigate("/courses")} />
          <ProgramCards />
        </Animated.View>

        <Animated.View entering={enter(4)} style={{ marginTop: space.lg }}>
          <ScholarshipBanner />
        </Animated.View>

        {/* Level: the quiz result, or an invitation to take it */}
        <Animated.View entering={enter(5)} style={{ marginTop: space.xl }}>
          {recommended ? (
            <>
              <SectionHead title={t("a_for_you")} action={t("a_retake")} onAction={() => router.push("/quiz")} />
              <View style={{ paddingHorizontal: space.xl }}>
                <CourseRow course={recommended} />
              </View>
            </>
          ) : (
            <LevelTestCard />
          )}
        </Animated.View>

        <Animated.View entering={enter(6)} style={{ marginTop: space.xxl }}>
          <DailyHanzi />
        </Animated.View>

        {/* Courses carousel */}
        <Animated.View entering={enter(7)} style={{ marginTop: space.xxl }}>
          <SectionHead title={t("a_courses")} action={t("a_see_all")} onAction={() => router.navigate("/courses")} />
          <FlatList
            horizontal
            data={courses}
            keyExtractor={(x) => x.id}
            showsHorizontalScrollIndicator={false}
            snapToInterval={cardW + space.md}
            decelerationRate="fast"
            contentContainerStyle={{ paddingHorizontal: space.xl, gap: space.md, paddingBottom: space.xl }}
            renderItem={({ item }) => <CourseCardTall course={item} width={cardW} />}
          />
        </Animated.View>

        <Animated.View entering={enter(8)} style={{ marginTop: space.md }}>
          <SectionHead title={t("a_why")} />
          <WhyKhanz />
        </Animated.View>

        {/* Teachers */}
        <Animated.View entering={enter(9)} style={{ marginTop: space.xl }}>
          <SectionHead title={t("a_teachers")} />
          <FlatList
            horizontal
            data={team.filter((m) => m.photo)}
            keyExtractor={(m) => m.id}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: space.xl, gap: space.lg, paddingBottom: space.lg }}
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
        <Animated.View entering={enter(10)} style={{ marginTop: space.lg }}>
          <SectionHead title={t("a_news")} action={t("a_see_all")} onAction={() => router.navigate("/news")} />
          <View style={{ paddingHorizontal: space.xl, gap: space.md }}>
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

      {/* Top bar: glass appears once content slides under it */}
      <View style={{ position: "absolute", top: 0, left: 0, right: 0, height: insets.top + 60 }} pointerEvents="box-none">
        <Animated.View style={[{ position: "absolute", inset: 0 }, barStyle]}>
          <BlurView tint={c.blurTint} intensity={80} style={{ flex: 1, borderBottomWidth: 0.5, borderBottomColor: c.line, backgroundColor: Platform.OS === "web" ? `${c.bg}E6` : undefined }} />
        </Animated.View>
        <View style={{ position: "absolute", left: space.xl, right: space.xl, bottom: 10, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <View style={[{ width: 38, height: 38, borderRadius: 11, backgroundColor: c.seal, alignItems: "center", justifyContent: "center" }, shadow(c.seal, 6, 14, 0.3)]}>
              <Txt style={{ color: "#fff", fontWeight: "900", fontSize: 22, lineHeight: 27 }}>汉</Txt>
            </View>
            <View>
              <Txt style={{ fontSize: 19, lineHeight: 20, fontWeight: "900", letterSpacing: 0.5 }}>KHANZ</Txt>
              <Txt style={{ fontSize: 9, lineHeight: 11, fontWeight: "700", letterSpacing: 3.2 }} color={c.inkSoft}>
                {t("a_brand_sub")}
              </Txt>
            </View>
          </View>
          <View style={{ flexDirection: "row", gap: 8 }}>
            {phone ? (
              <RoundButton onPress={() => Linking.openURL(`tel:${phone}`)}>
                <Icon ios="phone" md="call" size={17} />
              </RoundButton>
            ) : null}
            <Bell />
            <RoundButton onPress={() => router.navigate("/profile")}>
              <Icon ios="person" md="person" size={18} />
            </RoundButton>
          </View>
        </View>
      </View>
    </View>
  );
}
