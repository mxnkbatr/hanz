import { BlurView } from "expo-blur";
import { usePathname } from "expo-router";
import { defaultTabsSlotRender, TabList, Tabs, TabSlot, TabTrigger, type TabListProps, type TabTriggerSlotProps } from "expo-router/ui";
import { useEffect, useState, type ComponentProps, type ReactNode } from "react";
import { Platform, Pressable, useColorScheme, View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withSpring, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useCards } from "@/lib/cards";
import { useI18n } from "@/lib/i18n";
import { useInbox } from "@/lib/inbox";
import { night, shadow, useTheme } from "@/theme";
import { haptic, Icon, Txt } from "./ui";

type IconProps = ComponentProps<typeof Icon>;

const ROUTES = ["/", "/courses", "/play", "/news", "/profile"] as const;
const CENTER = 2;
const BAR_H = 66;
const BAR_R = 26;
const OFF = "#8E8881";

/** The bar's own colours: white glass on paper, a dark capsule at night. */
function useBar() {
  const c = useTheme();
  const dark = useColorScheme() === "dark";
  return dark
    ? { dark, fill: "rgba(20,20,20,0.95)", glass: "rgba(20,20,20,0.72)", on: "#fff", line: night.line, ring: c.bg }
    : { dark, fill: "rgba(255,255,255,0.97)", glass: "rgba(255,255,255,0.78)", on: c.ink, line: c.line, ring: c.bg };
}

function routeIndex(path: string) {
  const i = ROUTES.findIndex((r) => r !== "/" && path.startsWith(r));
  return i === -1 ? 0 : i;
}

function Badge({ text, color, ink = "#fff" }: { text: string; color: string; ink?: string }) {
  const bar = useBar();
  return (
    <View style={{ position: "absolute", top: -6, right: -10, minWidth: 20, height: 20, paddingHorizontal: 5, borderRadius: 10, backgroundColor: color, alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: bar.dark ? night.bg : "#fff" }}>
      <Txt style={{ color: ink, fontSize: 10, lineHeight: 12, fontWeight: "900" }}>{text}</Txt>
    </View>
  );
}

/** A side tab: icon pops when chosen; label turns seal-red. */
function TabButton({ isFocused, label, ios, md, badge, ref: _ref, ...props }: TabTriggerSlotProps & { label: string; ios: IconProps["ios"]; md: IconProps["md"]; badge?: string }) {
  const c = useTheme();
  const on = useBar().on;
  const pop = useSharedValue(1);
  useEffect(() => {
    if (isFocused) pop.set(withSequence(withTiming(1.22, { duration: 110 }), withSpring(1, { damping: 7, stiffness: 260 })));
  }, [isFocused, pop]);
  const icon = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }));
  return (
    <Pressable {...props} onPressIn={() => haptic.tap()} accessibilityRole="tab" accessibilityLabel={label} style={{ flex: 1, height: BAR_H, alignItems: "center", justifyContent: "center", gap: 3 }}>
      <Animated.View style={icon}>
        <Icon ios={ios} md={md} size={22} color={isFocused ? on : OFF} weight={isFocused ? "semibold" : "regular"} />
        {badge ? <Badge text={badge} color={c.seal} /> : null}
      </Animated.View>
      <Txt v="caption" color={isFocused ? on : OFF} style={{ fontSize: 10.5, lineHeight: 13, fontWeight: isFocused ? "800" : "600" }} numberOfLines={1}>
        {label}
      </Txt>
    </Pressable>
  );
}

/** The middle tab: a raised seal that lifts out of the bar. */
function CenterButton({ isFocused, label, badge, ref: _ref, ...props }: TabTriggerSlotProps & { label: string; badge?: string }) {
  const c = useTheme();
  const bar = useBar();
  const s = useSharedValue(1);
  useEffect(() => {
    s.set(withSpring(isFocused ? 1.08 : 1, { damping: 9, stiffness: 220 }));
  }, [isFocused, s]);
  const anim = useAnimatedStyle(() => ({ transform: [{ translateY: -34 }, { scale: s.value }, { rotate: `${(s.value - 1) * -60}deg` }] }));
  return (
    <Pressable {...props} onPressIn={() => haptic.soft()} accessibilityRole="tab" accessibilityLabel={label} style={{ flex: 1, height: BAR_H, alignItems: "center", justifyContent: "flex-end", paddingBottom: 9 }}>
      <Animated.View
        style={[
          { position: "absolute", top: 8, width: 76, height: 76, borderRadius: 26, backgroundColor: c.bg, alignItems: "center", justifyContent: "center" },
          anim,
        ]}
      >
        <View style={[{ width: 64, height: 64, borderRadius: 21, backgroundColor: night.red, alignItems: "center", justifyContent: "center" }, shadow(night.red, 12, 26, 0.6)]}>
          <Icon ios="gamecontroller.fill" md="sports_esports" size={28} color="#fff" />
        </View>
        {badge ? (
          <View style={{ position: "absolute", top: 0, right: 0 }}>
            <Badge text={badge} color="#F59E0B" ink="#141414" />
          </View>
        ) : null}
      </Animated.View>
      <Txt v="caption" color={isFocused ? bar.on : OFF} style={{ fontSize: 10.5, lineHeight: 13, fontWeight: "800" }}>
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
  const bar = useBar();
  const insets = useSafeAreaInsets();
  const path = usePathname();
  const index = routeIndex(path);
  const [w, setW] = useState(0);
  const slot = w / ROUTES.length;
  const x = useSharedValue(0);
  const o = useSharedValue(1);
  useEffect(() => {
    if (!slot) return;
    x.set(withSpring(index * slot + slot / 2 - 9, { damping: 18, stiffness: 190, mass: 0.8 }));
    o.set(withTiming(index === CENTER ? 0 : 1, { duration: 150 }));
  }, [index, slot, x, o]);
  const pill = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }], opacity: o.value }));

  return (
    <View {...props} pointerEvents="box-none" style={{ position: "absolute", left: 14, right: 14, bottom: Math.max(insets.bottom, 16) }}>
      <View
        onLayout={(e) => setW(e.nativeEvent.layout.width)}
        style={[{ height: BAR_H, borderRadius: BAR_R, borderWidth: 1, borderColor: bar.line }, shadow("#000", 14, 32, bar.dark ? 0.28 : 0.12)]}
      >
        <View style={{ position: "absolute", inset: 0, borderRadius: BAR_R, overflow: "hidden" }}>
          {Platform.OS === "ios" ? <BlurView tint={bar.dark ? "dark" : "light"} intensity={60} style={{ position: "absolute", inset: 0 }} /> : null}
          <View style={{ position: "absolute", inset: 0, backgroundColor: Platform.OS === "ios" ? bar.glass : bar.fill }} />
        </View>
        {slot ? <Animated.View style={[{ position: "absolute", top: 0, left: 0, width: 18, height: 3, borderBottomLeftRadius: 2, borderBottomRightRadius: 2, backgroundColor: night.red }, pill]} /> : null}
        <View style={{ flexDirection: "row" }}>{children}</View>
      </View>
    </View>
  );
}

/** A tab's content rises 8px and fades in each time the tab is opened (fade only with Reduce Motion). */
function TabScene({ focused, children }: { focused: boolean; children: ReactNode }) {
  const reduce = useReducedMotion();
  const p = useSharedValue(1);
  useEffect(() => {
    if (!focused) return;
    p.set(0);
    p.set(withTiming(1, { duration: 250, easing: Easing.out(Easing.cubic) }));
  }, [focused, p]);
  const style = useAnimatedStyle(() => ({ flex: 1, opacity: p.value, transform: [{ translateY: reduce ? 0 : (1 - p.value) * 8 }] }));
  return <Animated.View style={style}>{children}</Animated.View>;
}

/** Tabs with the brand bar, the same on iOS, Android and web. */
export function BrandTabs() {
  const { t } = useI18n();
  const { unread } = useInbox();
  const { dueCount } = useCards();
  return (
    <Tabs>
      <TabSlot
        style={{ height: "100%" }}
        renderFn={(d, o) => defaultTabsSlotRender({ ...d, render: () => <TabScene focused={o.isFocused}>{d.render()}</TabScene> }, o)}
      />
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
