import { Image } from "expo-image";
import { useEffect, useState } from "react";
import { Pressable, type StyleProp, type ViewStyle } from "react-native";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withSequence, withSpring, withTiming } from "react-native-reanimated";

import { RIVE_FILE, RiveMascot } from "./mascot-rive";
import { haptic } from "./ui";

const PHOTO = require("@/assets/images/mascot-hero.png");

/**
 * Rive file for the mascot, with a state machine "Mascot" and inputs
 * "tap" (trigger) and "celebrate" (trigger); idle (blinking) is its resting state.
 * The file and player live in mascot-rive.native.tsx (set RIVE_FILE there once
 * assets/anim/mascot.riv exists; needs a new native build). Until then, and on web,
 * the photo stands in, with the same three moods done in Reanimated.
 */

export type MascotMood = "idle" | "tap" | "celebrate";

/** The mascot in a circle: breathes when idle, waves when tapped, jumps to celebrate. */
export function Mascot({ size, mood = "idle", bg = "#E5262B", ring, style }: { size: number; mood?: MascotMood; bg?: string; ring?: string; style?: StyleProp<ViewStyle> }) {
  const reduce = useReducedMotion();
  const [tapKey, setTapKey] = useState(0);
  const y = useSharedValue(0);
  const rot = useSharedValue(0);
  const s = useSharedValue(1);

  // Idle: a slow breath.
  useEffect(() => {
    if (reduce) return;
    s.set(withRepeat(withSequence(withTiming(1.025, { duration: 1400 }), withTiming(1, { duration: 1400 })), -1));
  }, [reduce, s]);

  // Celebrate: three hops.
  useEffect(() => {
    if (mood !== "celebrate" || reduce) return;
    y.set(withRepeat(withSequence(withTiming(-size * 0.12, { duration: 180 }), withSpring(0, { damping: 7, stiffness: 300 })), 3));
  }, [mood, reduce, size, y]);

  // Tap: a little wave.
  useEffect(() => {
    if (!tapKey || reduce) return;
    rot.set(withSequence(withTiming(-8, { duration: 90 }), withTiming(8, { duration: 120 }), withTiming(-6, { duration: 110 }), withSpring(0, { damping: 6 })));
  }, [tapKey, reduce, rot]);

  const anim = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }, { rotate: `${rot.value}deg` }, { scale: s.value }] }));

  const tap = () => {
    haptic.soft();
    setTapKey((k) => k + 1);
  };

  const inner = RIVE_FILE ? <RiveMascot size={size} mood={mood} tapKey={tapKey} /> : <Image source={PHOTO} style={{ width: size, height: size }} contentFit="cover" contentPosition={{ top: "0%", left: "50%" }} />;

  return (
    <Pressable onPress={tap} accessibilityRole="image" accessibilityLabel="Hanz" style={style}>
      <Animated.View style={[{ width: size, height: size, borderRadius: size / 2, overflow: "hidden", backgroundColor: bg, borderWidth: ring ? size * 0.05 : 0, borderColor: ring }, anim]}>{inner}</Animated.View>
    </Pressable>
  );
}

