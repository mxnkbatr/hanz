import { BlurView } from "expo-blur";
import { router } from "expo-router";
import { FlatList, Linking, RefreshControl, useWindowDimensions, View } from "react-native";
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
import { NewsRow } from "@/components/news";
import { Icon, Img, SectionHead, Tap, Txt } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { useContent } from "@/lib/content";
import { useI18n } from "@/lib/i18n";
import { useInbox } from "@/lib/inbox";
import { usePrefs } from "@/lib/prefs";
import { displayIdentity, loc } from "@/shared";
import { radius, shadow, space, useTheme } from "@/theme";

/** Bell with the unread count; the badge pops in when something new arrives. */
function Bell() {
  const c = useTheme();
  const { unread } = useInbox();
  return (
    <Tap
      onPress={() => router.push("/notifications")}
      style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: c.card, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: c.line }}
    >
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
    </Tap>
  );
}

const enter = (i: number) => FadeInDown.delay(60 + i * 70).springify().damping(18).stiffness(140);

export default function Home() {
  const c = useTheme();
  const { t, lang } = useI18n();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { courses, news, team, academy, refresh, refreshing, offline } = useContent();
  const { session } = useAuth();
  const { level } = usePrefs();
  const recommended = level ? courses.find((x) => x.id === `hsk${level}`) : undefined;

  const y = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    y.value = e.contentOffset.y;
  });
  const barStyle = useAnimatedStyle(() => ({ opacity: interpolate(y.value, [20, 80], [0, 1], Extrapolation.CLAMP) }));
  const sealStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: interpolate(y.value, [-200, 0, 300], [-60, 0, 120]) },
      { rotate: `${interpolate(y.value, [-200, 0, 300], [-18, -8, 14])}deg` },
      { scale: interpolate(y.value, [-200, 0], [1.25, 1], Extrapolation.CLAMP) },
    ],
  }));

  const cardW = Math.min(width * 0.72, 320);
  const phone = academy.phoneRaw?.[0];
  const name = session?.user?.email ? displayIdentity(session.user.email) : "";

  const quick = [
    { key: "a_quick_enroll", ios: "pencil.and.list.clipboard", md: "edit_note", run: () => router.push("/enroll") },
    { key: "a_quick_call", ios: "phone.fill", md: "call", run: () => phone && Linking.openURL(`tel:${phone}`) },
    { key: "a_quick_chat", ios: "bubble.left.and.bubble.right.fill", md: "forum", run: () => Linking.openURL(academy.messenger) },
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
        contentContainerStyle={{ paddingTop: insets.top + 56, paddingBottom: 140 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={c.seal} progressViewOffset={insets.top + 40} />}
      >
        {/* Hero */}
        <View style={{ paddingHorizontal: space.xl, paddingTop: space.lg, paddingBottom: space.xxl }}>
          <Animated.View
            style={[
              {
                position: "absolute",
                right: 22,
                top: -8,
                width: 76,
                height: 76,
                borderRadius: 20,
                backgroundColor: c.seal,
                alignItems: "center",
                justifyContent: "center",
              },
              shadow(c.seal, 18, 36, 0.35),
              sealStyle,
            ]}
          >
            <Txt style={{ fontSize: 46, lineHeight: 54, fontWeight: "900", color: "#fff" }}>汉</Txt>
          </Animated.View>

          <Animated.View entering={enter(0)}>
            <Txt v="label" color={c.seal}>
              {t("a_hello")}
              {name ? ` · ${name}` : ""}
            </Txt>
          </Animated.View>
          <Animated.View entering={enter(1)} style={{ marginTop: space.md }}>
            <Txt v="hero">{t("a_hero_1")}</Txt>
            <Txt v="hero" color={c.seal}>
              {t("a_hero_2")}
            </Txt>
          </Animated.View>
          <Animated.View entering={enter(2)}>
            <Txt v="small" muted style={{ marginTop: space.md }}>
              {t("a_hero_sub")}
            </Txt>
          </Animated.View>

          {/* Stats */}
          <Animated.View entering={enter(3)} style={[{ flexDirection: "row", marginTop: space.xxl, backgroundColor: c.card, borderRadius: radius.lg, paddingVertical: space.lg }, shadow("#000", 8, 24, 0.06)]}>
            {[
              { n: academy.graduates, k: "a_graduates" },
              { n: `${academy.yearsExp}+`, k: "a_years" },
              { n: academy.partnerUniversities, k: "a_unis" },
            ].map((s, i) => (
              <View key={s.k} style={{ flex: 1, alignItems: "center", borderLeftWidth: i ? 1 : 0, borderLeftColor: c.line }}>
                <Txt v="num">{s.n}</Txt>
                <Txt v="caption" muted>
                  {t(s.k)}
                </Txt>
              </View>
            ))}
          </Animated.View>

          {/* Quick actions */}
          <Animated.View entering={enter(4)} style={{ flexDirection: "row", justifyContent: "space-between", marginTop: space.xl }}>
            {quick.map((q, i) => (
              <Tap key={q.key} onPress={q.run} style={{ alignItems: "center", gap: 8, width: (width - space.xl * 2) / 4 }}>
                <View
                  style={{
                    width: 58,
                    height: 58,
                    borderRadius: 20,
                    alignItems: "center",
                    justifyContent: "center",
                    backgroundColor: i === 0 ? c.seal : c.card,
                    borderWidth: i === 0 ? 0 : 1,
                    borderColor: c.line,
                  }}
                >
                  <Icon ios={q.ios} md={q.md} size={24} color={i === 0 ? c.onSeal : c.ink} />
                </View>
                <Txt v="caption" color={c.inkSoft}>
                  {t(q.key)}
                </Txt>
              </Tap>
            ))}
          </Animated.View>
        </View>

        {/* Hanzi of the day */}
        <Animated.View entering={enter(5)} style={{ marginBottom: space.xxl }}>
          <DailyHanzi />
        </Animated.View>

        {/* For you: the quiz result, or an invitation to take it */}
        <Animated.View entering={enter(6)} style={{ marginBottom: space.xxl }}>
          {recommended ? (
            <>
              <SectionHead title={t("a_for_you")} action={t("a_retake")} onAction={() => router.push("/quiz")} />
              <View style={{ paddingHorizontal: space.xl }}>
                <CourseRow course={recommended} />
              </View>
            </>
          ) : (
            <View style={{ paddingHorizontal: space.xl }}>
              <Tap
                onPress={() => router.push("/quiz")}
                style={[{ flexDirection: "row", alignItems: "center", gap: space.lg, padding: space.lg, borderRadius: radius.xl, backgroundColor: c.ink }, shadow("#000", 12, 28, 0.16)]}
              >
                <View style={{ width: 56, height: 56, borderRadius: 16, backgroundColor: c.seal, alignItems: "center", justifyContent: "center", transform: [{ rotate: "-6deg" }] }}>
                  <Txt style={{ color: "#fff", fontSize: 30, lineHeight: 36, fontWeight: "900" }}>级</Txt>
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Txt v="h3" color={c.bg}>
                    {t("a_test_t")}
                  </Txt>
                  <Txt v="small" color={c.muted}>
                    {t("a_test_d")}
                  </Txt>
                </View>
                <Icon ios="arrow.right.circle.fill" md="arrow_circle_right" size={30} color={c.seal} />
              </Tap>
            </View>
          )}
        </Animated.View>

        {/* Courses carousel */}
        <Animated.View entering={enter(7)}>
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

        {/* Teachers */}
        <Animated.View entering={enter(8)} style={{ marginTop: space.md }}>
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
        <Animated.View entering={enter(9)} style={{ marginTop: space.lg }}>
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
      <View style={{ position: "absolute", top: 0, left: 0, right: 0, height: insets.top + 52 }} pointerEvents="box-none">
        <Animated.View style={[{ position: "absolute", inset: 0 }, barStyle]}>
          <BlurView tint={c.blurTint} intensity={80} style={{ flex: 1, borderBottomWidth: 0.5, borderBottomColor: c.line }} />
        </Animated.View>
        <View style={{ position: "absolute", left: space.xl, right: space.xl, bottom: 10, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <View style={{ width: 30, height: 30, borderRadius: 8, backgroundColor: c.seal, alignItems: "center", justifyContent: "center" }}>
              <Txt style={{ color: "#fff", fontWeight: "900", fontSize: 17 }}>汉</Txt>
            </View>
            <Txt v="h3" style={{ letterSpacing: 2 }}>
              ХАНЗ
            </Txt>
          </View>
          <View style={{ flexDirection: "row", gap: 8 }}>
            {phone ? (
              <Tap onPress={() => Linking.openURL(`tel:${phone}`)} style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: c.card, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: c.line }}>
                <Icon ios="phone.fill" md="call" size={17} />
              </Tap>
            ) : null}
            <Bell />
          </View>
        </View>
      </View>
    </View>
  );
}
