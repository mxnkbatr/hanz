import { BlurView } from "expo-blur";
import { usePathname } from "expo-router";
import { TabList, Tabs, TabSlot, TabTrigger, type TabListProps, type TabTriggerSlotProps } from "expo-router/ui";
import { useEffect, useState, type ComponentProps } from "react";
import { Platform, Pressable, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useCards } from "@/lib/cards";
import { useI18n } from "@/lib/i18n";
import { useInbox } from "@/lib/inbox";
import { radius, shadow, useTheme } from "@/theme";
import { haptic, Icon, Txt } from "./ui";

type IconProps = ComponentProps<typeof Icon>;

const ROUTES = ["/", "/courses", "/play", "/news", "/profile"] as const;
const CENTER = 2;
const BAR_H = 66;

function routeIndex(path: string) {
  const i = ROUTES.findIndex((r) => r !== "/" && path.startsWith(r));
  return i === -1 ? 0 : i;
}

function Badge({ text, color }: { text: string; color: string }) {
  const c = useTheme();
  return (
    <View style={{ position: "absolute", top: -4, right: -10, minWidth: 18, height: 18, paddingHorizontal: 4, borderRadius: 9, backgroundColor: color, alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: c.card }}>
      <Txt style={{ color: "#fff", fontSize: 10, lineHeight: 12, fontWeight: "900" }}>{text}</Txt>
    </View>
  );
}

/** A side tab: icon pops when chosen; label turns seal-red. */
function TabButton({ isFocused, label, ios, md, badge, ref: _ref, ...props }: TabTriggerSlotProps & { label: string; ios: IconProps["ios"]; md: IconProps["md"]; badge?: string }) {
  const c = useTheme();
  const pop = useSharedValue(1);
  useEffect(() => {
    if (isFocused) pop.set(withSequence(withTiming(1.22, { duration: 110 }), withSpring(1, { damping: 7, stiffness: 260 })));
  }, [isFocused, pop]);
  const icon = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }));
  return (
    <Pressable {...props} onPressIn={() => haptic.tap()} style={{ flex: 1, height: BAR_H, alignItems: "center", justifyContent: "center", gap: 3 }}>
      <Animated.View style={icon}>
        <Icon ios={ios} md={md} size={22} color={isFocused ? c.seal : c.muted} weight={isFocused ? "semibold" : "regular"} />
        {badge ? <Badge text={badge} color={c.seal} /> : null}
      </Animated.View>
      <Txt v="caption" color={isFocused ? c.seal : c.muted} style={{ fontSize: 10.5, lineHeight: 13, fontWeight: isFocused ? "800" : "600" }} numberOfLines={1}>
        {label}
      </Txt>
    </Pressable>
  );
}

/** The middle tab: a raised seal that lifts out of the bar. */
function CenterButton({ isFocused, label, badge, ref: _ref, ...props }: TabTriggerSlotProps & { label: string; badge?: string }) {
  const c = useTheme();
  const s = useSharedValue(1);
  useEffect(() => {
    s.set(withSpring(isFocused ? 1.08 : 1, { damping: 9, stiffness: 220 }));
  }, [isFocused, s]);
  const anim = useAnimatedStyle(() => ({ transform: [{ translateY: -20 }, { scale: s.value }, { rotate: `${(s.value - 1) * -60}deg` }] }));
  return (
    <Pressable {...props} onPressIn={() => haptic.soft()} style={{ flex: 1, height: BAR_H, alignItems: "center", justifyContent: "flex-end", paddingBottom: 8 }}>
      <Animated.View
        style={[
          { position: "absolute", top: 0, width: 62, height: 62, borderRadius: 20, backgroundColor: c.seal, alignItems: "center", justifyContent: "center", borderWidth: 4, borderColor: c.bg },
          shadow(c.seal, 10, 22, 0.45),
          anim,
        ]}
      >
        <Icon ios="gamecontroller.fill" md="sports_esports" size={26} color="#fff" />
        {badge ? <Badge text={badge} color="#0EA5A4" /> : null}
      </Animated.View>
      <Txt v="caption" color={isFocused ? c.seal : c.muted} style={{ fontSize: 10.5, lineHeight: 13, fontWeight: "800" }}>
        {label}
      </Txt>
    </Pressable>
  );
}

/**
 * The floating glass bar. TabList reads its triggers from direct children, so they
 * are passed through untouched; the sliding seal pill is drawn behind them.
 */
function GlassTabList({ children, style: _style, ...props }: TabListProps) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const path = usePathname();
  const index = routeIndex(path);
  const [w, setW] = useState(0);
  const slot = w / ROUTES.length;
  const x = useSharedValue(0);
  const o = useSharedValue(1);
  useEffect(() => {
    if (!slot) return;
    x.set(withSpring(index * slot + 6, { damping: 18, stiffness: 190, mass: 0.8 }));
    o.set(withTiming(index === CENTER ? 0 : 1, { duration: 150 }));
  }, [index, slot, x, o]);
  const pill = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }], opacity: o.value }));

  return (
    <View {...props} pointerEvents="box-none" style={{ position: "absolute", left: 14, right: 14, bottom: Math.max(insets.bottom, 10) }}>
      <View
        onLayout={(e) => setW(e.nativeEvent.layout.width)}
        style={[{ height: BAR_H, borderRadius: radius.xl + 6, borderWidth: 0.5, borderColor: c.line }, shadow("#000", 12, 30, 0.16)]}
      >
        <View style={{ position: "absolute", inset: 0, borderRadius: radius.xl + 6, overflow: "hidden" }}>
          <BlurView tint={c.blurTint} intensity={90} style={{ flex: 1, backgroundColor: Platform.OS === "android" || Platform.OS === "web" ? `${c.card}F0` : `${c.card}99` }} />
        </View>
        {slot ? <Animated.View style={[{ position: "absolute", top: 8, left: 0, width: slot - 12, height: BAR_H - 16, borderRadius: 22, backgroundColor: c.sealSoft }, pill]} /> : null}
        <View style={{ flexDirection: "row" }}>{children}</View>
      </View>
    </View>
  );
}

/** Tabs with the brand bar, the same on iOS, Android and web. */
export function BrandTabs() {
  const { t } = useI18n();
  const { unread } = useInbox();
  const { dueCount } = useCards();
  return (
    <Tabs>
      <TabSlot style={{ height: "100%" }} />
      <TabList asChild>
        <GlassTabList>
          <TabTrigger name="index" href="/" asChild>
            <TabButton label={t("nav_home")} ios="house.fill" md="home" />
          </TabTrigger>
          <TabTrigger name="courses" href="/courses" asChild>
            <TabButton label={t("nav_courses")} ios="book.fill" md="menu_book" />
          </TabTrigger>
          <TabTrigger name="play" href="/play" asChild>
            <CenterButton label={t("g_tab")} badge={dueCount ? String(Math.min(dueCount, 99)) : undefined} />
          </TabTrigger>
          <TabTrigger name="news" href="/news" asChild>
            <TabButton label={t("nav_news")} ios="newspaper.fill" md="newspaper" badge={unread ? String(Math.min(unread, 9)) : undefined} />
          </TabTrigger>
          <TabTrigger name="profile" href="/profile" asChild>
            <TabButton label={t("a_menu")} ios="line.3.horizontal" md="menu" />
          </TabTrigger>
        </GlassTabList>
      </TabList>
    </Tabs>
  );
}
