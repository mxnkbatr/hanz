import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import { Link, router } from "expo-router";
import type { ReactNode } from "react";
import { Platform, useWindowDimensions, View } from "react-native";
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { radius, shadow, space, useTheme } from "@/theme";
import { Icon, Img, Tap, Txt } from "./ui";

/**
 * Detail page frame. The photo stays pinned behind the page and the content sheet
 * slides up over it; each hero layer moves at its own pace:
 * - photo: drifts up at half speed, zooms in a touch and darkens; stretches when pulled;
 * - glyph (the big hanzi): lags behind, turns and grows, then fades;
 * - title block: leaves fastest and fades first;
 * - sheet: its rounded top straightens as it meets the bar;
 * - bar: glass with the title rises in, a seal-red line shows reading progress.
 */
export function ParallaxDetail({
  image,
  title,
  glyph,
  heroOverlay,
  footer,
  actions,
  footerCard,
  children,
}: {
  image?: string;
  title: string;
  /** Big decorative character on the photo (e.g. 三 for HSK 3). */
  glyph?: string;
  heroOverlay?: ReactNode;
  footer?: ReactNode;
  /** Round buttons on the hero's top right (e.g. save, share). */
  actions?: ReactNode;
  /** Footer as a raised card with rounded top corners. */
  footerCard?: boolean;
  children: ReactNode;
}) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const H = Math.round(width * 1.08);
  const BAR = insets.top + 52;
  const y = useSharedValue(0);
  const progress = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    y.value = e.contentOffset.y;
    const room = e.contentSize.height - e.layoutMeasurement.height;
    progress.value = room > 0 ? Math.min(1, Math.max(0, e.contentOffset.y / room)) : 0;
  });

  // Photo: half-speed drift up, slow zoom in; on pull-down it stretches from the top.
  const photo = useAnimatedStyle(() => {
    const v = y.value;
    if (v < 0) {
      const s = 1 + -v / H;
      return { transform: [{ translateY: v / 2 }, { scale: s }] };
    }
    return {
      transform: [
        { translateY: -v * 0.5 },
        { scale: interpolate(v, [0, H], [1, 1.14], Extrapolation.CLAMP) },
      ],
    };
  });
  const dim = useAnimatedStyle(() => ({ opacity: interpolate(y.value, [0, H * 0.75], [0, 0.62], Extrapolation.CLAMP) }));

  // Glyph: lags, turns, grows, fades.
  const glyphStyle = useAnimatedStyle(() => ({
    opacity: interpolate(y.value, [0, H * 0.55], [1, 0], Extrapolation.CLAMP),
    transform: [
      { translateY: interpolate(y.value, [-H, 0, H], [H * 0.25, 0, -H * 0.22]) },
      { rotate: `${interpolate(y.value, [-H, 0, H], [8, 0, -14])}deg` },
      { scale: interpolate(y.value, [-H, 0, H], [1.3, 1, 1.35], Extrapolation.CLAMP) },
    ],
  }));

  // Title block: leaves first.
  const titleStyle = useAnimatedStyle(() => ({
    opacity: interpolate(y.value, [0, H * 0.35], [1, 0], Extrapolation.CLAMP),
    transform: [
      { translateY: interpolate(y.value, [-H, 0, H], [H * 0.35, 0, -H * 0.85]) },
      { scale: interpolate(y.value, [-H, 0], [1.1, 1], Extrapolation.CLAMP) },
    ],
  }));

  // Sheet corners straighten as the sheet reaches the bar.
  const sheet = useAnimatedStyle(() => {
    const r = interpolate(y.value, [H - BAR - 120, H - BAR], [28, 0], Extrapolation.CLAMP);
    return { borderTopLeftRadius: r, borderTopRightRadius: r };
  });
  const grabber = useAnimatedStyle(() => ({ opacity: interpolate(y.value, [H - BAR - 120, H - BAR - 40], [1, 0], Extrapolation.CLAMP) }));

  const barStyle = useAnimatedStyle(() => ({ opacity: interpolate(y.value, [H - BAR - 90, H - BAR - 20], [0, 1], Extrapolation.CLAMP) }));
  const barTitle = useAnimatedStyle(() => ({
    transform: [{ translateY: interpolate(y.value, [H - BAR - 90, H - BAR], [12, 0], Extrapolation.CLAMP) }],
  }));
  const progressStyle = useAnimatedStyle(() => ({ width: `${progress.value * 100}%` }));

  // Back button: dark glass on the photo, light card once the bar is in.
  const backDark = useAnimatedStyle(() => ({ opacity: interpolate(y.value, [H - BAR - 90, H - BAR - 20], [1, 0], Extrapolation.CLAMP) }));

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      {/* Pinned hero (behind the scroll view) */}
      <View style={{ position: "absolute", top: 0, left: 0, right: 0, height: H, overflow: "hidden" }}>
        <Animated.View style={[{ position: "absolute", inset: 0, transformOrigin: "top center" }, photo]}>
          {/* Where a zooming course card lands (iOS 18+). */}
          <Link.AppleZoomTarget>
            <Img src={image} style={{ width: "100%", height: "100%" }} transition={0} />
          </Link.AppleZoomTarget>
          <LinearGradient colors={["rgba(0,0,0,0.38)", "transparent", "rgba(8,6,6,0.88)"]} locations={[0, 0.32, 1]} style={{ position: "absolute", inset: 0 }} />
          <Animated.View style={[{ position: "absolute", inset: 0, backgroundColor: "#0B0909" }, dim]} />
        </Animated.View>
        {glyph ? (
          <Animated.View pointerEvents="none" style={[{ position: "absolute", right: 18, bottom: 34 }, glyphStyle]}>
            <Txt style={{ fontSize: 156, lineHeight: 176, fontWeight: "900", color: "rgba(255,255,255,0.92)" }}>{glyph}</Txt>
          </Animated.View>
        ) : null}
        {heroOverlay ? (
          <Animated.View pointerEvents="none" style={[{ position: "absolute", inset: 0, transformOrigin: "left bottom" }, titleStyle]}>
            {heroOverlay}
          </Animated.View>
        ) : null}
      </View>

      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        style={{ backgroundColor: "transparent" }}
        contentContainerStyle={{ paddingBottom: 140 }}
      >
        {/* See-through spacer the size of the photo; the sheet rides up over it. */}
        <View style={{ height: H - 28 }} pointerEvents="none" />
        <Animated.View style={[{ backgroundColor: c.bg, paddingTop: space.xl, minHeight: 600 }, sheet]}>
          <Animated.View style={[{ position: "absolute", top: 9, alignSelf: "center", width: 40, height: 5, borderRadius: 3, backgroundColor: c.line }, grabber]} />
          {children}
        </Animated.View>
      </Animated.ScrollView>

      {/* Glass title bar with a reading-progress line */}
      <Animated.View pointerEvents="none" style={[{ position: "absolute", top: 0, left: 0, right: 0, height: BAR }, barStyle]}>
        <BlurView tint={c.blurTint} intensity={85} style={{ flex: 1, borderBottomWidth: 0.5, borderBottomColor: c.line, backgroundColor: Platform.OS === "web" ? `${c.bg}E6` : undefined }} />
        <Animated.View style={[{ position: "absolute", left: 70, right: 70, bottom: 14, alignItems: "center" }, barTitle]}>
          <Txt v="h3" numberOfLines={1}>
            {title}
          </Txt>
        </Animated.View>
        <Animated.View style={[{ position: "absolute", left: 0, bottom: 0, height: 2.5, borderRadius: radius.pill, backgroundColor: c.seal }, progressStyle]} />
      </Animated.View>

      <Tap
        onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))}
        accessibilityRole="button"
        accessibilityLabel="Back"
        style={{ position: "absolute", top: insets.top + 6, left: space.lg, width: 44, height: 44, borderRadius: 22, overflow: "hidden", backgroundColor: c.cardAlt }}
      >
        <Animated.View style={[{ position: "absolute", inset: 0 }, backDark]}>
          <BlurView tint="dark" intensity={50} style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.28)" }} />
        </Animated.View>
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <BackChevron y={y} H={H} BAR={BAR} />
        </View>
      </Tap>

      {actions ? <View style={{ position: "absolute", top: insets.top + 6, right: space.lg, flexDirection: "row", gap: 10 }}>{actions}</View> : null}

      {footer && footerCard ? (
        <View style={[{ position: "absolute", left: 0, right: 0, bottom: 0, borderTopLeftRadius: 26, borderTopRightRadius: 26 }, shadow("#000", -8, 24, 0.1)]}>
          <BlurView tint={c.blurTint} intensity={90} style={{ overflow: "hidden", borderTopLeftRadius: 26, borderTopRightRadius: 26, paddingHorizontal: space.lg, paddingTop: 14, paddingBottom: Math.max(insets.bottom, space.md) + 4, backgroundColor: Platform.OS === "web" ? `${c.card}F5` : `${c.card}CC` }}>
            {footer}
          </BlurView>
        </View>
      ) : footer ? (
        <View style={{ position: "absolute", left: 0, right: 0, bottom: 0 }}>
          <BlurView tint={c.blurTint} intensity={90} style={{ paddingHorizontal: space.xl, paddingTop: space.md, paddingBottom: Math.max(insets.bottom, space.md) + 4, borderTopWidth: 0.5, borderTopColor: c.line, backgroundColor: Platform.OS === "web" ? `${c.bg}E6` : undefined }}>
            {footer}
          </BlurView>
        </View>
      ) : null}
    </View>
  );
}

/** White chevron on the photo, ink chevron on the bar (two layers cross-fading). */
function BackChevron({ y, H, BAR }: { y: ReturnType<typeof useSharedValue<number>>; H: number; BAR: number }) {
  const c = useTheme();
  const light = useAnimatedStyle(() => ({ opacity: interpolate(y.value, [H - BAR - 90, H - BAR - 20], [1, 0], Extrapolation.CLAMP) }));
  const dark = useAnimatedStyle(() => ({ opacity: interpolate(y.value, [H - BAR - 90, H - BAR - 20], [0, 1], Extrapolation.CLAMP) }));
  return (
    <View style={{ width: 18, height: 18 }}>
      <Animated.View style={[{ position: "absolute" }, light]}>
        <Icon ios="chevron.left" md="arrow_back" size={18} color="#fff" weight="bold" />
      </Animated.View>
      <Animated.View style={[{ position: "absolute" }, dark]}>
        <Icon ios="chevron.left" md="arrow_back" size={18} color={c.ink} weight="bold" />
      </Animated.View>
    </View>
  );
}
