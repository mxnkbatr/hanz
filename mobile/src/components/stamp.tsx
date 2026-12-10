// The red seal (印章) pressed onto the screen: drops in large and tilted,
// lands with a thud and a ring of ink, then lifts away. Used for right
// answers (small, quick) and for wins and level-ups (big, stays a moment).
import { useEffect, useState } from "react";
import { View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";

import { haptic, Txt } from "./ui";

const SEAL = "#E3262B";
const DROPS = 10;

type Props = {
  /** Change this number to press the seal again (e.g. a counter of right answers). 0 = hidden. */
  fire: number;
  /** One or two characters carved in the seal. */
  glyph?: string;
  /** Side of the seal in points. */
  size?: number;
  /** How long it stays before lifting (ms). */
  hold?: number;
  /** Small caption under the seal, e.g. "Түвшин 3". */
  caption?: string;
};

export function StampBurst({ fire, glyph = "对", size = 112, hold = 420, caption }: Props) {
  const press = useSharedValue(0); // 0 = in the air, 1 = on the paper
  const lift = useSharedValue(1); // opacity while lifting away
  const ring = useSharedValue(0); // ink ring and drops spreading out
  const [tilt] = useState(() => -8 - Math.random() * 8);

  useEffect(() => {
    if (!fire) return;
    press.set(0);
    lift.set(1);
    ring.set(0);
    press.set(withSpring(1, { damping: 11, stiffness: 260, mass: 0.7 }));
    ring.set(withDelay(110, withTiming(1, { duration: 520, easing: Easing.out(Easing.cubic) })));
    lift.set(withSequence(withTiming(1, { duration: 180 + hold }), withTiming(0, { duration: 260 })));
    const t = setTimeout(() => haptic.stamp(), 110);
    return () => clearTimeout(t);
  }, [fire, hold, press, lift, ring]);

  const seal = useAnimatedStyle(() => {
    const p = press.value;
    return {
      opacity: Math.min(1, p * 3) * lift.value,
      transform: [{ scale: 2.4 - 1.4 * p }, { rotate: `${tilt * (0.4 + 0.6 * p)}deg` }],
    };
  });
  const halo = useAnimatedStyle(() => ({
    opacity: (1 - ring.value) * 0.55 * lift.value,
    transform: [{ scale: 0.8 + ring.value * 1.1 }],
  }));

  if (!fire) return null;
  return (
    <View pointerEvents="none" style={{ position: "absolute", inset: 0, zIndex: 100, alignItems: "center", justifyContent: "center" }}>
      <Animated.View style={[{ position: "absolute", width: size * 1.5, height: size * 1.5, borderRadius: size, borderWidth: 3, borderColor: SEAL }, halo]} />
      {Array.from({ length: DROPS }, (_, i) => (
        <Drop key={`${fire}-${i}`} i={i} ring={ring} lift={lift} size={size} />
      ))}
      <Animated.View style={[{ alignItems: "center", gap: 10 }, seal]}>
        <View
          style={{
            width: size,
            height: size,
            borderRadius: size * 0.16,
            backgroundColor: SEAL,
            alignItems: "center",
            justifyContent: "center",
            boxShadow: `0 ${size * 0.08}px ${size * 0.22}px rgba(227,38,43,0.45)`,
          }}
        >
          {/* Carved inner border, as on a real seal. */}
          <View style={{ position: "absolute", inset: size * 0.07, borderRadius: size * 0.1, borderWidth: Math.max(2, size * 0.025), borderColor: "rgba(255,255,255,0.85)" }} />
          <Txt style={{ color: "#fff", fontSize: size * (glyph.length > 1 ? 0.36 : 0.56), lineHeight: size * (glyph.length > 1 ? 0.44 : 0.68), fontWeight: "900" }}>{glyph}</Txt>
        </View>
        {caption ? (
          <View style={{ paddingHorizontal: 12, paddingVertical: 4, borderRadius: 999, backgroundColor: SEAL }}>
            <Txt style={{ color: "#fff", fontSize: 13, fontWeight: "800", letterSpacing: 0.5 }}>{caption}</Txt>
          </View>
        ) : null}
      </Animated.View>
    </View>
  );
}

function Drop({ i, ring, lift, size }: { i: number; ring: SharedValue<number>; lift: SharedValue<number>; size: number }) {
  const [seed] = useState(() => ({
    angle: (i / DROPS) * Math.PI * 2 + Math.random() * 0.5,
    dist: size * (0.75 + Math.random() * 0.55),
    r: 4 + Math.random() * 6,
  }));
  const anim = useAnimatedStyle(() => ({
    opacity: (ring.value < 0.7 ? 1 : (1 - ring.value) / 0.3) * lift.value,
    transform: [
      { translateX: Math.cos(seed.angle) * seed.dist * ring.value },
      { translateY: Math.sin(seed.angle) * seed.dist * ring.value },
      { scale: 1 - ring.value * 0.5 },
    ],
  }));
  return <Animated.View style={[{ position: "absolute", width: seed.r * 2, height: seed.r * 2, borderRadius: seed.r, backgroundColor: SEAL }, anim]} />;
}
