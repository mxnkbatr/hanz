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

import { space, useTheme } from "@/theme";
import { Icon, Img, Tap, Txt } from "./ui";

/**
 * Detail page frame: a photo that stretches when pulled and drifts slower than the
 * page, a glass bar with the title once the photo has gone, and a floating back button.
 */
export function ParallaxDetail({
  image,
  title,
  heroOverlay,
  footer,
  children,
}: {
  image?: string;
  title: string;
  heroOverlay?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
}) {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const H = Math.round(width * 1.05);
  const y = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    y.value = e.contentOffset.y;
  });

  const hero = useAnimatedStyle(() => ({
    transform: [
      { translateY: interpolate(y.value, [-H, 0, H], [-H / 2, 0, H * 0.55]) },
      { scale: interpolate(y.value, [-H, 0], [2, 1], Extrapolation.CLAMP) },
    ],
  }));
  const bar = useAnimatedStyle(() => ({ opacity: interpolate(y.value, [H * 0.55, H * 0.8], [0, 1], Extrapolation.CLAMP) }));

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Animated.ScrollView onScroll={onScroll} scrollEventThrottle={16} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 140 }}>
        <Animated.View style={[{ height: H, overflow: "hidden" }, hero]}>
          {/* Where a zooming course card lands (iOS 18+). */}
          <Link.AppleZoomTarget>
            <Img src={image} style={{ width: "100%", height: "100%" }} transition={0} />
          </Link.AppleZoomTarget>
          <LinearGradient colors={["rgba(0,0,0,0.35)", "transparent", "rgba(8,6,6,0.85)"]} locations={[0, 0.35, 1]} style={{ position: "absolute", inset: 0 }} />
          {heroOverlay}
        </Animated.View>
        <View style={{ marginTop: -28, borderTopLeftRadius: 28, borderTopRightRadius: 28, backgroundColor: c.bg, paddingTop: space.xl }}>{children}</View>
      </Animated.ScrollView>

      {/* Glass title bar */}
      <Animated.View pointerEvents="none" style={[{ position: "absolute", top: 0, left: 0, right: 0, height: insets.top + 52 }, bar]}>
        <BlurView tint={c.blurTint} intensity={85} style={{ flex: 1, borderBottomWidth: 0.5, borderBottomColor: c.line, backgroundColor: Platform.OS === "web" ? `${c.bg}E6` : undefined }} />
        <View style={{ position: "absolute", left: 70, right: 70, bottom: 14, alignItems: "center" }}>
          <Txt v="h3" numberOfLines={1}>
            {title}
          </Txt>
        </View>
      </Animated.View>

      <Tap
        onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))}
        style={{ position: "absolute", top: insets.top + 6, left: space.lg, width: 40, height: 40, borderRadius: 20, overflow: "hidden" }}
      >
        <BlurView tint="dark" intensity={50} style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(0,0,0,0.18)" }}>
          <Icon ios="chevron.left" md="arrow_back" size={18} color="#fff" weight="bold" />
        </BlurView>
      </Tap>

      {footer ? (
        <View style={{ position: "absolute", left: 0, right: 0, bottom: 0 }}>
          <BlurView tint={c.blurTint} intensity={90} style={{ paddingHorizontal: space.xl, paddingTop: space.md, paddingBottom: Math.max(insets.bottom, space.md) + 4, borderTopWidth: 0.5, borderTopColor: c.line }}>
            {footer}
          </BlurView>
        </View>
      ) : null}
    </View>
  );
}
