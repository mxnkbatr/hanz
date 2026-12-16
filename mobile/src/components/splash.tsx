import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { Easing, runOnJS, useAnimatedStyle, useSharedValue, withDelay, withSequence, withSpring, withTiming } from "react-native-reanimated";

import { useTheme } from "@/theme";
import { haptic, Txt } from "./ui";

/**
 * Plays once at launch, over the first screen: the 汉 seal is stamped down, the
 * name appears, then the whole layer fades away (about 1.3 s, never blocking taps
 * once it starts to fade).
 */
export function SplashStamp() {
  const c = useTheme();
  const [gone, setGone] = useState(false);
  const scale = useSharedValue(2.4);
  const rot = useSharedValue(-28);
  const seal = useSharedValue(0);
  const name = useSharedValue(0);
  const layer = useSharedValue(1);

  useEffect(() => {
    seal.set(withTiming(1, { duration: 160 }));
    scale.set(withSequence(withTiming(0.92, { duration: 260, easing: Easing.in(Easing.cubic) }), withSpring(1, { damping: 7, stiffness: 260 })));
    rot.set(withTiming(-8, { duration: 300, easing: Easing.out(Easing.cubic) }));
    const thump = setTimeout(() => haptic.soft(), 260);
    name.set(withDelay(420, withTiming(1, { duration: 300 })));
    layer.set(
      withDelay(1050, withTiming(0, { duration: 320 }, (done) => {
        if (done) runOnJS(setGone)(true);
      })),
    );
    return () => clearTimeout(thump);
  }, [scale, rot, seal, name, layer]);

  const stamp = useAnimatedStyle(() => ({ opacity: seal.value, transform: [{ scale: scale.value }, { rotate: `${rot.value}deg` }] }));
  const word = useAnimatedStyle(() => ({ opacity: name.value, transform: [{ translateY: (1 - name.value) * 10 }] }));
  const fade = useAnimatedStyle(() => ({ opacity: layer.value }));

  if (gone) return null;
  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: c.bg, alignItems: "center", justifyContent: "center", zIndex: 100 }, fade]}>
      <Animated.View style={[{ width: 120, height: 120, borderRadius: 32, backgroundColor: c.seal, alignItems: "center", justifyContent: "center", shadowColor: c.seal, shadowOpacity: 0.4, shadowRadius: 18, shadowOffset: { width: 0, height: 12 }, elevation: 10 }, stamp]}>
        <Txt style={{ fontSize: 76, lineHeight: 90, fontWeight: "900", color: "#fff" }}>汉</Txt>
      </Animated.View>
      <Animated.View style={[{ marginTop: 22, alignItems: "center" }, word]}>
        <Txt style={{ fontSize: 26, lineHeight: 30, fontWeight: "900", letterSpacing: 4 }}>ХАНЗ</Txt>
        <View style={{ width: 28, height: 3, borderRadius: 2, backgroundColor: c.seal, marginTop: 8 }} />
      </Animated.View>
    </Animated.View>
  );
}
