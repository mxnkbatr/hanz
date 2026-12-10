import { useEffect, useState } from "react";
import { useWindowDimensions, View } from "react-native";
import Animated, {
  Easing,
  FadeOutUp,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
  ZoomIn,
} from "react-native-reanimated";

import { hanziOnly, type GameQ } from "@/lib/game";
import { radius, space, useTheme } from "@/theme";
import { speakChinese } from "./daily-hanzi";
import { Icon, Tap, Txt } from "./ui";

/* ------------------------------------------------------------------ hearts */

function Heart({ full }: { full: boolean }) {
  const c = useTheme();
  const s = useSharedValue(1);
  useEffect(() => {
    if (!full) s.set(withSequence(withTiming(1.5, { duration: 120 }), withSpring(1, { damping: 6 })));
  }, [full, s]);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return (
    <Animated.View style={anim}>
      {/* Text glyphs: Material icons have no filled variant on Android or web. */}
      <Txt style={{ fontSize: 24, lineHeight: 28, color: full ? c.seal : c.cardAlt }}>♥</Txt>
    </Animated.View>
  );
}

export function Hearts({ left, max }: { left: number; max: number }) {
  return (
    <View style={{ flexDirection: "row", gap: 4 }}>
      {Array.from({ length: max }, (_, i) => (
        <Heart key={i} full={i < left} />
      ))}
    </View>
  );
}

/* ------------------------------------------------------------------ timer */

/** Shrinking bar; turns red in the last third. `run` restarts it when the key changes. */
export function TimerBar({ seconds, runKey, paused }: { seconds: number; runKey: string | number; paused: boolean }) {
  const c = useTheme();
  const w = useSharedValue(1);
  useEffect(() => {
    w.set(1);
    w.set(withTiming(0, { duration: seconds * 1000, easing: Easing.linear }));
  }, [runKey, seconds, w]);
  useEffect(() => {
    if (paused) w.set(w.value);
  }, [paused, w]);
  const bar = useAnimatedStyle(() => ({
    width: `${w.value * 100}%`,
    backgroundColor: w.value < 0.33 ? "#E3262B" : w.value < 0.6 ? "#E08A1E" : "#1F9D55",
  }));
  return (
    <View style={{ height: 8, borderRadius: 4, backgroundColor: c.cardAlt, overflow: "hidden" }}>
      <Animated.View style={[{ height: "100%", borderRadius: 4 }, bar]} />
    </View>
  );
}

/* ------------------------------------------------------------------ combo badge */

export function ComboBadge({ combo, mult }: { combo: number; mult: number }) {
  const c = useTheme();
  if (combo < 2) return <View style={{ height: 30 }} />;
  return (
    <Animated.View
      key={combo}
      entering={ZoomIn.springify().damping(8)}
      style={{ flexDirection: "row", alignItems: "center", gap: 4, alignSelf: "center", height: 30, paddingHorizontal: 12, borderRadius: radius.pill, backgroundColor: mult >= 3 ? c.seal : c.ink }}
    >
      <Icon ios="flame.fill" md="local_fire_department" size={14} color={mult >= 3 ? "#fff" : "#FFB020"} />
      <Txt v="caption" color={mult >= 3 ? "#fff" : c.bg} style={{ fontWeight: "900" }}>
        {combo} combo · ×{mult}
      </Txt>
    </Animated.View>
  );
}

/* ------------------------------------------------------------------ floating points */

/** "+30" that rises and fades over the question after a right answer. */
export function FloatPoints({ text, id, color, delay = 0 }: { text: string; id: number; color?: string; delay?: number }) {
  const c = useTheme();
  const y = useSharedValue(0);
  const o = useSharedValue(1);
  useEffect(() => {
    y.set(0);
    o.set(1);
    o.set(delay ? 0 : 1);
    if (delay) o.set(withDelay(delay, withTiming(1, { duration: 120 })));
    y.set(withDelay(delay, withTiming(-70, { duration: 900, easing: Easing.out(Easing.cubic) })));
    o.set(withDelay(delay + 450, withTiming(0, { duration: 450 })));
  }, [id, y, o, delay]);
  const anim = useAnimatedStyle(() => ({ opacity: o.value, transform: [{ translateY: y.value }, { scale: 1 + (-y.value / 70) * 0.25 }] }));
  return (
    <Animated.View pointerEvents="none" style={[{ position: "absolute", alignSelf: "center", top: "38%" }, anim]}>
      <Txt style={{ fontSize: 34, lineHeight: 40, fontWeight: "900", color: color ?? c.success }}>{text}</Txt>
    </Animated.View>
  );
}

/* ------------------------------------------------------------------ answer button */

export type AnswerState = "idle" | "right" | "wrong" | "dim";

export function AnswerButton({ label, state, onPress, index }: { label: string; state: AnswerState; onPress: () => void; index: number }) {
  const c = useTheme();
  const shake = useSharedValue(0);
  const pop = useSharedValue(1);
  useEffect(() => {
    if (state === "wrong") shake.set(withSequence(withTiming(-10, { duration: 50 }), withTiming(10, { duration: 50 }), withTiming(-6, { duration: 50 }), withSpring(0)));
    if (state === "right") pop.set(withSequence(withTiming(1.05, { duration: 110 }), withSpring(1, { damping: 8 })));
  }, [state, shake, pop]);
  const anim = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value }, { scale: pop.value }] }));
  const bg = { idle: c.card, right: c.success, wrong: c.seal, dim: c.card }[state];
  const fg = state === "right" || state === "wrong" ? "#fff" : c.ink;
  const letter = "ABCD"[index] ?? "";
  return (
    <Animated.View style={anim}>
      <Tap
        onPress={onPress}
        disabled={state !== "idle"}
        hapticOff
        style={{
          minHeight: 58,
          borderRadius: radius.lg,
          paddingHorizontal: space.md,
          paddingVertical: 10,
          flexDirection: "row",
          alignItems: "center",
          gap: space.md,
          backgroundColor: bg,
          borderWidth: state === "idle" || state === "dim" ? 1.5 : 0,
          borderBottomWidth: state === "idle" ? 4 : state === "dim" ? 1.5 : 0,
          borderColor: c.line,
          opacity: state === "dim" ? 0.4 : 1,
        }}
      >
        <View style={{ width: 30, height: 30, borderRadius: 9, alignItems: "center", justifyContent: "center", backgroundColor: state === "idle" || state === "dim" ? c.cardAlt : "rgba(255,255,255,0.22)" }}>
          <Txt v="caption" color={fg} style={{ fontWeight: "900" }}>
            {letter}
          </Txt>
        </View>
        <Txt v="h3" color={fg} style={{ flex: 1 }}>
          {label}
        </Txt>
        {state === "right" ? <Icon ios="checkmark.circle.fill" md="check_circle" size={22} color="#fff" /> : null}
        {state === "wrong" ? <Icon ios="xmark.circle.fill" md="cancel" size={22} color="#fff" /> : null}
      </Tap>
    </Animated.View>
  );
}

/* ------------------------------------------------------------------ confetti */

const COLORS = ["#E3262B", "#FFB020", "#1F9D55", "#2F6FEB", "#8B5CF6", "#FF6B8B"];

function Piece({ i, width, height }: { i: number; width: number; height: number }) {
  const [seed] = useState(() => ({
    x: Math.random() * width,
    drift: (Math.random() - 0.5) * 160,
    delay: Math.random() * 500,
    dur: 1800 + Math.random() * 1400,
    rot: (Math.random() - 0.5) * 1080,
    size: 7 + Math.random() * 7,
    color: COLORS[i % COLORS.length],
    round: Math.random() > 0.6,
  }));
  const t = useSharedValue(0);
  useEffect(() => {
    t.set(withDelay(seed.delay, withTiming(1, { duration: seed.dur, easing: Easing.out(Easing.quad) })));
  }, [t, seed]);
  const anim = useAnimatedStyle(() => ({
    opacity: t.value < 0.85 ? 1 : (1 - t.value) / 0.15,
    transform: [
      { translateX: seed.x + seed.drift * t.value },
      { translateY: -40 + t.value * (height + 60) },
      { rotate: `${seed.rot * t.value}deg` },
    ],
  }));
  return (
    <Animated.View
      style={[
        { position: "absolute", left: 0, top: 0, width: seed.size, height: seed.round ? seed.size : seed.size * 1.6, borderRadius: seed.round ? seed.size : 2, backgroundColor: seed.color },
        anim,
      ]}
    />
  );
}

/** A burst of falling paper; runs once when mounted. */
export function Confetti({ count = 60 }: { count?: number }) {
  const { width, height } = useWindowDimensions();
  return (
    <View pointerEvents="none" style={{ position: "absolute", inset: 0, overflow: "hidden" }}>
      {Array.from({ length: count }, (_, i) => (
        <Piece key={i} i={i} width={width} height={height} />
      ))}
    </View>
  );
}

/* ------------------------------------------------------------------ stars */

export function StarRow({ stars, size = 46, animate = true }: { stars: number; size?: number; animate?: boolean }) {
  const c = useTheme();
  return (
    <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 6 }}>
      {[0, 1, 2].map((i) => {
        const on = i < stars;
        const big = i === 1;
        const s = big ? size * 1.25 : size;
        return (
          <Animated.View key={i} entering={animate ? ZoomIn.delay(350 + i * 320).springify().damping(7) : undefined} style={{ marginBottom: big ? 10 : 0 }}>
            <Txt style={{ fontSize: s, lineHeight: s * 1.15, color: on ? "#FFB020" : c.cardAlt }}>★</Txt>
          </Animated.View>
        );
      })}
    </View>
  );
}

/* ------------------------------------------------------------------ top bar */

export function GameTopBar({ onClose, children }: { onClose: () => void; children?: React.ReactNode }) {
  const c = useTheme();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: space.md, paddingHorizontal: space.xl, height: 48 }}>
      <Tap onPress={onClose} hitSlop={10} style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: c.cardAlt, alignItems: "center", justifyContent: "center" }}>
        <Icon ios="xmark" md="close" size={15} weight="bold" color={c.inkSoft} />
      </Tap>
      {children}
    </View>
  );
}

/** "Gone" animation helper for question cards. */
export const leave = FadeOutUp.duration(160);

/* ------------------------------------------------------------------ prompt */

/** Big for a word, smaller for a sentence. */
export function promptSize(s: string) {
  const n = s.length;
  if (n <= 3) return 76;
  if (n <= 6) return 54;
  if (n <= 14) return 34;
  return 24;
}

/** Counts up to `to` for the results screen. */
export function useCountUp(to: number, ms = 900) {
  const [n, setN] = useState(0);
  useEffect(() => {
    const start = Date.now();
    const id = setInterval(() => {
      const p = Math.min(1, (Date.now() - start) / ms);
      setN(Math.round(to * (1 - Math.pow(1 - p, 3))));
      if (p >= 1) clearInterval(id);
    }, 30);
    return () => clearInterval(id);
  }, [to, ms]);
  return n;
}

export function PromptCard({ q }: { q: GameQ }) {
  const c = useTheme();
  const zh = hanziOnly(q.prompt);
  return (
    <View style={{ alignItems: "center", gap: space.md, paddingHorizontal: space.sm }}>
      <Txt style={{ fontSize: promptSize(q.prompt), lineHeight: promptSize(q.prompt) * 1.25, fontWeight: "900", textAlign: "center" }}>{q.prompt}</Txt>
      {zh ? (
        <Tap
          onPress={() => speakChinese(zh)}
          style={{ flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.pill, backgroundColor: c.sealSoft }}
        >
          <Icon ios="speaker.wave.2.fill" md="volume_up" size={16} color={c.seal} />
          <Txt v="caption" color={c.seal}>
            普通话
          </Txt>
        </Tap>
      ) : null}
    </View>
  );
}

