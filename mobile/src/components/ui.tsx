import * as Haptics from "expo-haptics";
import { Image, type ImageProps } from "expo-image";
import { SymbolView } from "expo-symbols";
import type { ComponentProps, ReactNode } from "react";
import { useEffect } from "react";
import { Platform, Pressable, StyleSheet, Text, View, type PressableProps, type StyleProp, type TextProps, type TextStyle, type ViewStyle } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSpring,
  withTiming,
} from "react-native-reanimated";

import { radius, space, useTheme } from "@/theme";

/* ------------------------------------------------------------------ media */

const SITE = "https://www.khanz.mn";

/** Site images are stored as "/courses/x.webp"; the app loads them from khanz.mn. */
export function mediaUrl(src?: string | null) {
  if (!src) return undefined;
  return src.startsWith("/") ? `${SITE}${src}` : src;
}

export function Img({ src, style, ...rest }: Omit<ImageProps, "source"> & { src?: string | null }) {
  const c = useTheme();
  return (
    <Image
      source={mediaUrl(src)}
      style={[{ backgroundColor: c.skeleton }, style]}
      contentFit="cover"
      transition={220}
      cachePolicy="memory-disk"
      recyclingKey={src ?? undefined}
      {...rest}
    />
  );
}

/* ------------------------------------------------------------------ haptics */

export const haptic = {
  tap: () => Platform.OS !== "web" && void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light),
  soft: () => Platform.OS !== "web" && void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light),
  success: () => Platform.OS !== "web" && void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
  error: () => Platform.OS !== "web" && void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error),
  /** The thud of a seal pressed onto paper. */
  stamp: () => Platform.OS !== "web" && void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy),
};

/* ------------------------------------------------------------------ Tap */

/** A press that sinks a little under the finger, on the UI thread, with a tick. */
export function Tap({
  children,
  style,
  scaleTo = 0.96,
  onPress,
  hapticOff,
  ...rest
}: Omit<PressableProps, "style" | "children"> & {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  scaleTo?: number;
  hapticOff?: boolean;
}) {
  const s = useSharedValue(1);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  // Placement (absolute position, flex share, margins) belongs to the Pressable,
  // which is what the parent lays out; the look stays on the view that scales.
  const { outer, inner } = splitStyle(style);
  return (
    <Pressable
      style={outer}
      onPressIn={() => {
        s.set(withSpring(scaleTo, { damping: 18, stiffness: 420, mass: 0.6 }));
      }}
      onPressOut={() => {
        s.set(withSpring(1, { damping: 14, stiffness: 320, mass: 0.6 }));
      }}
      onPress={(e) => {
        if (!hapticOff) haptic.tap();
        onPress?.(e);
      }}
      {...rest}
    >
      <Animated.View style={[inner, anim]}>{children}</Animated.View>
    </Pressable>
  );
}

const OUTER_KEYS = new Set<string>([
  "position", "top", "left", "right", "bottom", "inset", "zIndex",
  "flex", "flexGrow", "flexShrink", "flexBasis", "alignSelf",
  "margin", "marginTop", "marginBottom", "marginLeft", "marginRight", "marginHorizontal", "marginVertical",
]);

function splitStyle(style: StyleProp<ViewStyle>) {
  const flat = (StyleSheet.flatten(style) ?? {}) as Record<string, unknown>;
  const outer: Record<string, unknown> = {};
  const inner: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(flat)) (OUTER_KEYS.has(k) ? outer : inner)[k] = v;
  // A positioned or flexed Pressable passes its size down to the visible view.
  if (outer.flex != null || outer.flexGrow != null) inner.flexGrow = 1;
  // A percentage width is relative to the parent, so it belongs on the Pressable.
  if (typeof inner.width === "string" && inner.width.endsWith("%")) {
    outer.width = inner.width;
    inner.width = "100%";
  }
  return { outer: outer as ViewStyle, inner: inner as ViewStyle };
}

/* ------------------------------------------------------------------ Icon */

type SymbolName = ComponentProps<typeof SymbolView>["name"];
type Sf = Extract<SymbolName, string>;
type Md = NonNullable<Exclude<SymbolName, string>["android"]>;

/** SF Symbol on iOS, Material Symbol on Android and web. */
export function Icon({
  ios,
  md,
  size = 22,
  color,
  weight,
}: {
  ios: Sf;
  md: Md;
  size?: number;
  color?: string;
  weight?: "regular" | "semibold" | "bold";
}) {
  const c = useTheme();
  return (
    <SymbolView
      name={{ ios, android: md, web: md }}
      size={size}
      tintColor={color ?? c.ink}
      weight={weight}
      resizeMode="scaleAspectFit"
      style={{ width: size, height: size }}
    />
  );
}

/* ------------------------------------------------------------------ Txt */

type Variant = "hero" | "title" | "h2" | "h3" | "body" | "small" | "caption" | "label" | "num";

const variants: Record<Variant, TextStyle> = {
  hero: { fontSize: 40, lineHeight: 44, fontWeight: "800", letterSpacing: -1.2 },
  title: { fontSize: 30, lineHeight: 35, fontWeight: "800", letterSpacing: -0.8 },
  h2: { fontSize: 22, lineHeight: 27, fontWeight: "700", letterSpacing: -0.4 },
  h3: { fontSize: 17, lineHeight: 22, fontWeight: "700", letterSpacing: -0.2 },
  body: { fontSize: 16, lineHeight: 23, fontWeight: "400" },
  small: { fontSize: 14, lineHeight: 19, fontWeight: "500" },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: "600", letterSpacing: 0.2 },
  label: { fontSize: 11, lineHeight: 14, fontWeight: "700", letterSpacing: 1.1, textTransform: "uppercase" },
  num: { fontSize: 26, lineHeight: 30, fontWeight: "800", letterSpacing: -0.8, fontVariant: ["tabular-nums"] },
};

export function Txt({
  v = "body",
  color,
  muted,
  style,
  ...rest
}: TextProps & { v?: Variant; color?: string; muted?: boolean }) {
  const c = useTheme();
  return (
    <Text
      maxFontSizeMultiplier={1.4}
      style={[variants[v], { color: color ?? (muted ? c.muted : c.ink) }, style]}
      {...rest}
    />
  );
}

/* ------------------------------------------------------------------ Skeleton */

export function Skeleton({ style }: { style?: StyleProp<ViewStyle> }) {
  const c = useTheme();
  const o = useSharedValue(0.55);
  useEffect(() => {
    o.value = withRepeat(withTiming(1, { duration: 750, easing: Easing.inOut(Easing.quad) }), -1, true);
  }, [o]);
  const anim = useAnimatedStyle(() => ({ opacity: o.value }));
  return <Animated.View style={[{ backgroundColor: c.skeleton, borderRadius: radius.md }, style, anim]} />;
}

/* ------------------------------------------------------------------ Section header */

export function SectionHead({ title, action, onAction, edge = space.xl }: { title: string; action?: string; onAction?: () => void; edge?: number }) {
  const c = useTheme();
  return (
    <View style={{ flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", paddingHorizontal: edge, marginBottom: space.md }}>
      <Txt v="h2">{title}</Txt>
      {action && !onAction ? (
        <Txt v="small" muted style={{ fontWeight: "700", paddingVertical: 4 }}>
          {action}
        </Txt>
      ) : action ? (
        <Tap onPress={onAction} style={{ flexDirection: "row", alignItems: "center", gap: 2, paddingVertical: 4 }}>
          <Txt v="small" color={c.seal} style={{ fontWeight: "700" }}>
            {action}
          </Txt>
          <Icon ios="chevron.right" md="chevron_right" size={14} color={c.seal} weight="bold" />
        </Tap>
      ) : null}
    </View>
  );
}

/* ------------------------------------------------------------------ Pill */

export function Pill({ children, tone = "soft" }: { children: ReactNode; tone?: "soft" | "seal" | "glass" | "ink" }) {
  const c = useTheme();
  const bg = { soft: c.sealSoft, seal: c.seal, glass: "rgba(255,255,255,0.22)", ink: c.ink }[tone];
  const fg = { soft: c.seal, seal: c.onSeal, glass: "#fff", ink: c.bg }[tone];
  return (
    <View style={{ backgroundColor: bg, paddingHorizontal: 10, paddingVertical: 5, borderRadius: radius.pill, alignSelf: "flex-start" }}>
      <Txt v="caption" color={fg}>
        {children}
      </Txt>
    </View>
  );
}

/* ------------------------------------------------------------------ Button */

export function Button({
  title,
  onPress,
  tone = "seal",
  disabled,
  icon,
  style,
}: {
  title: string;
  onPress?: () => void;
  tone?: "seal" | "ink" | "ghost";
  disabled?: boolean;
  icon?: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const c = useTheme();
  const bg = { seal: c.seal, ink: c.ink, ghost: c.cardAlt }[tone];
  const fg = { seal: c.onSeal, ink: c.bg, ghost: c.ink }[tone];
  return (
    <Tap
      disabled={disabled}
      onPress={onPress}
      style={[
        {
          height: 54,
          borderRadius: radius.pill,
          backgroundColor: bg,
          alignItems: "center",
          justifyContent: "center",
          flexDirection: "row",
          gap: 8,
          opacity: disabled ? 0.5 : 1,
          paddingHorizontal: space.xl,
        },
        style,
      ]}
    >
      {icon}
      <Txt v="h3" color={fg}>
        {title}
      </Txt>
    </Tap>
  );
}

/* ------------------------------------------------------------------ Appear */

/**
 * Fade-and-rise on mount, driven by a shared value. Used on tab screens instead of
 * Reanimated's `entering`: a layout animation that starts while the tab is still
 * hidden or frozen can stay stuck at opacity 0 (an empty-looking list), whereas a
 * shared value always reaches its end.
 */
export function Appear({ index = 0, style, children }: { index?: number; style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const v = useSharedValue(0);
  useEffect(() => {
    v.set(withDelay(Math.min(index, 8) * 60, withSpring(1, { damping: 18, stiffness: 140 })));
  }, [index, v]);
  const anim = useAnimatedStyle(() => ({ opacity: Math.min(1, v.value), transform: [{ translateY: (1 - v.value) * 18 }] }));
  return <Animated.View style={[style, anim]}>{children}</Animated.View>;
}
