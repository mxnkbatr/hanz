import { BlurView } from "expo-blur";
import { router } from "expo-router";
import type { ReactNode } from "react";
import { Platform, View } from "react-native";
import Animated, { Extrapolation, interpolate, useAnimatedStyle, type SharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { space, useTheme } from "@/theme";
import { Icon, Tap, Txt } from "./ui";

/**
 * Large title that scrolls away while a small centred title fades in on glass —
 * the iOS large-title pattern, drawn by hand so it looks the same on Android.
 */
export function LargeTitle({ title, y, children }: { title: string; y: SharedValue<number>; children?: ReactNode }) {
  const big = useAnimatedStyle(() => ({
    opacity: interpolate(y.value, [0, 40], [1, 0], Extrapolation.CLAMP),
    transform: [{ scale: interpolate(y.value, [-120, 0], [1.12, 1], Extrapolation.CLAMP) }],
  }));
  return (
    <View style={{ paddingHorizontal: space.xl, paddingBottom: space.lg }}>
      <Animated.View style={[{ transformOrigin: "left center" }, big]}>
        <Txt v="title" style={{ fontSize: 34, lineHeight: 40 }}>
          {title}
        </Txt>
      </Animated.View>
      {children}
    </View>
  );
}

export function GlassBar({ title, y, right }: { title: string; y: SharedValue<number>; right?: ReactNode }) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const fade = useAnimatedStyle(() => ({ opacity: interpolate(y.value, [24, 60], [0, 1], Extrapolation.CLAMP) }));
  return (
    <View pointerEvents="box-none" style={{ position: "absolute", top: 0, left: 0, right: 0, height: insets.top + 48 }}>
      {/* Invisible until scrolled, and never in the way of the buttons under it. */}
      <Animated.View pointerEvents="none" style={[{ position: "absolute", inset: 0 }, fade]}>
        <BlurView tint={c.blurTint} intensity={80} style={{ flex: 1, borderBottomWidth: 0.5, borderBottomColor: c.line, backgroundColor: Platform.OS === "web" ? `${c.bg}E6` : undefined }} />
      </Animated.View>
      <Animated.View pointerEvents="none" style={[{ position: "absolute", left: 0, right: 0, bottom: 12, alignItems: "center" }, fade]}>
        <Txt v="h3">{title}</Txt>
      </Animated.View>
      {right ? <View style={{ position: "absolute", right: space.lg, bottom: 6 }}>{right}</View> : null}
    </View>
  );
}

/**
 * Title row for sheets (enrol, sign-in, notifications) with a visible close
 * button — swipe-down works on iOS, but not everyone knows it, and Android and
 * web have no grabber at all.
 */
export function SheetHeader({ title, left }: { title: string; left?: ReactNode }) {
  const c = useTheme();
  const close = () => (router.canGoBack() ? router.back() : router.dismissTo("/"));
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: space.md }}>
      {left}
      <Txt v="title" style={{ flex: 1 }} numberOfLines={1}>
        {title}
      </Txt>
      <Tap
        onPress={close}
        accessibilityRole="button"
        accessibilityLabel="Close"
        hitSlop={10}
        style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: c.cardAlt, alignItems: "center", justifyContent: "center" }}
      >
        <Icon ios="xmark" md="close" size={15} weight="bold" color={c.inkSoft} />
      </Tap>
    </View>
  );
}
