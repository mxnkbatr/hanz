import { router } from "expo-router";
import { useRef, useState } from "react";
import { useWindowDimensions, View } from "react-native";
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  type SharedValue,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button, haptic, Tap, Txt } from "@/components/ui";
import { useI18n } from "@/lib/i18n";
import { usePrefs } from "@/lib/prefs";
import { radius, space, useTheme } from "@/theme";

const SLIDES = [
  { glyph: "汉", t: "a_ob1_t", d: "a_ob1_d" },
  { glyph: "日", t: "a_ob2_t", d: "a_ob2_d" },
  { glyph: "级", t: "a_ob3_t", d: "a_ob3_d" },
] as const;

function Slide({ i, x, width }: { i: number; x: SharedValue<number>; width: number }) {
  const c = useTheme();
  const { t } = useI18n();
  const s = SLIDES[i];
  const range = [(i - 1) * width, i * width, (i + 1) * width];
  // The seal drifts slower than the page and turns as it leaves; the text fades.
  const seal = useAnimatedStyle(() => ({
    transform: [
      { translateX: interpolate(x.value, range, [width * 0.45, 0, -width * 0.45], Extrapolation.CLAMP) },
      { rotate: `${interpolate(x.value, range, [18, -6, -30], Extrapolation.CLAMP)}deg` },
      { scale: interpolate(x.value, range, [0.6, 1, 0.6], Extrapolation.CLAMP) },
    ],
  }));
  const text = useAnimatedStyle(() => ({
    opacity: interpolate(x.value, range, [0, 1, 0], Extrapolation.CLAMP),
    transform: [{ translateY: interpolate(x.value, range, [30, 0, 30], Extrapolation.CLAMP) }],
  }));
  return (
    <View style={{ width, flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: space.xxl }}>
      <Animated.View
        style={[
          { width: 180, height: 180, borderRadius: 44, backgroundColor: c.seal, alignItems: "center", justifyContent: "center", marginBottom: space.xxxl },
          seal,
        ]}
      >
        <Txt style={{ fontSize: 120, lineHeight: 140, fontWeight: "900", color: "#fff" }}>{s.glyph}</Txt>
      </Animated.View>
      <Animated.View style={[{ alignItems: "center", gap: space.md }, text]}>
        <Txt v="title" style={{ textAlign: "center" }}>
          {t(s.t)}
        </Txt>
        <Txt v="body" muted style={{ textAlign: "center", maxWidth: 320 }}>
          {t(s.d)}
        </Txt>
      </Animated.View>
    </View>
  );
}

function Dot({ i, x, width }: { i: number; x: SharedValue<number>; width: number }) {
  const c = useTheme();
  const style = useAnimatedStyle(() => {
    const d = Math.abs(x.value / width - i);
    return {
      width: interpolate(d, [0, 1], [26, 8], Extrapolation.CLAMP),
      opacity: interpolate(d, [0, 1], [1, 0.3], Extrapolation.CLAMP),
    };
  });
  return <Animated.View style={[{ height: 8, borderRadius: 4, backgroundColor: c.seal }, style]} />;
}

/** First launch: three slides, then the placement quiz (or skip). */
export default function Welcome() {
  const c = useTheme();
  const { t } = useI18n();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { finishOnboarding } = usePrefs();
  const ref = useAnimatedRef<Animated.ScrollView>();
  const x = useSharedValue(0);
  const [page, setPage] = useState(0);
  const pageRef = useRef(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    x.value = e.contentOffset.x;
  });
  const last = page === SLIDES.length - 1;

  const skip = () => {
    finishOnboarding();
    router.dismissTo("/");
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top, paddingBottom: insets.bottom + space.lg }}>
      <View style={{ height: 48, alignItems: "flex-end", justifyContent: "center", paddingHorizontal: space.xl }}>
        <Tap onPress={skip} style={{ paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.pill, backgroundColor: c.cardAlt }}>
          <Txt v="small" style={{ fontWeight: "700" }}>
            {t("a_ob_skip")}
          </Txt>
        </Tap>
      </View>

      <Animated.ScrollView
        ref={ref}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
        onMomentumScrollEnd={(e) => {
          const p = Math.round(e.nativeEvent.contentOffset.x / width);
          if (p !== pageRef.current) haptic.tap();
          pageRef.current = p;
          setPage(p);
        }}
        style={{ flex: 1 }}
      >
        {SLIDES.map((_, i) => (
          <Slide key={i} i={i} x={x} width={width} />
        ))}
      </Animated.ScrollView>

      <View style={{ flexDirection: "row", justifyContent: "center", gap: 8, marginBottom: space.xxl }}>
        {SLIDES.map((_, i) => (
          <Dot key={i} i={i} x={x} width={width} />
        ))}
      </View>

      <View style={{ paddingHorizontal: space.xl }}>
        <Button
          title={last ? t("a_quiz_start") : t("a_ob_next")}
          tone={last ? "seal" : "ink"}
          onPress={() => {
            if (last) {
              finishOnboarding();
              router.replace("/quiz");
              return;
            }
            const next = page + 1;
            ref.current?.scrollTo({ x: next * width, animated: true });
            pageRef.current = next;
            setPage(next);
          }}
        />
      </View>
    </View>
  );
}
