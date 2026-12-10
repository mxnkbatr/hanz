import { useEffect, useMemo, useRef, useState } from "react";
import { View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { Easing, runOnJS, useAnimatedProps, useSharedValue, withRepeat, withSequence, withTiming } from "react-native-reanimated";
import Svg, { Circle, ClipPath, Defs, G, Line, Path, Rect, Text as SvgText } from "react-native-svg";

import { matchStroke, medianPts, pathLength, type CharData, type Pt } from "@/lib/strokes";
import { useTheme } from "@/theme";

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

/** SVG works in the data's own 1024 box; this flips it upright (y up, baseline 900). */
const FLIP = "translate(0, 900) scale(1, -1)";

/** One stroke drawn along its centre line, clipped to its outline, like a brush. */
function BrushStroke({ outline, median, id, color, duration, onDone }: { outline: string; median: [number, number][]; id: string; color: string; duration: number; onDone?: () => void }) {
  const p = useSharedValue(0);
  // Keep the latest callback without restarting the animation when it changes.
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  }, [onDone]);
  const fire = () => done.current?.();
  const len = useMemo(() => pathLength(medianPts(median)), [median]);
  const d = useMemo(() => median.map(([x, y], i) => `${i ? "L" : "M"}${x},${y}`).join(" "), [median]);
  useEffect(() => {
    p.set(0);
    p.set(
      withTiming(1, { duration, easing: Easing.inOut(Easing.quad) }, (finished) => {
        if (finished) runOnJS(fire)();
      }),
    );
  }, [id, duration, p]);
  const props = useAnimatedProps(() => ({ strokeDashoffset: (len + 10) * (1 - p.value) }));
  return (
    <>
      <Defs>
        <ClipPath id={`clip-${id}`}>
          <Path d={outline} />
        </ClipPath>
      </Defs>
      <AnimatedPath
        d={d}
        clipPath={`url(#clip-${id})`}
        stroke={color}
        strokeWidth={200}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
        strokeDasharray={[len + 10, len + 10]}
        animatedProps={props}
      />
    </>
  );
}

/** Pulsing dot where the hinted stroke begins. */
function StartDot({ at, color }: { at: [number, number]; color: string }) {
  const r = useSharedValue(30);
  useEffect(() => {
    r.set(withRepeat(withSequence(withTiming(60, { duration: 500 }), withTiming(30, { duration: 500 })), -1));
  }, [r]);
  const props = useAnimatedProps(() => ({ r: r.value, opacity: 1.4 - r.value / 60 }));
  return (
    <>
      <AnimatedCircle cx={at[0]} cy={at[1]} fill={color} animatedProps={props} />
      <Circle cx={at[0]} cy={at[1]} r={26} fill={color} />
    </>
  );
}

export type CanvasMode = "watch" | "write";

/**
 * The writing square (米字格 guide lines). "watch" draws every stroke in order;
 * "write" checks each finger stroke against the next expected one: a match is
 * painted in, a miss is counted, and after two misses the stroke is shown.
 */
export function HanziCanvas({
  data,
  size,
  mode,
  ghost,
  playKey,
  onStroke,
  onDone,
  coach,
  glow,
}: {
  data: CharData;
  size: number;
  mode: CanvasMode;
  /** Show the faint outline to trace over. */
  ghost: boolean;
  /** Used in stroke ids; the parent also remounts the canvas (key) to start over. */
  playKey: number;
  onStroke?: (ok: boolean, index: number) => void;
  onDone?: (mistakes: number) => void;
  /** Teaching mode: the next stroke's number, direction and start always show; one miss shows the path. */
  coach?: boolean;
  /** Finished: the character turns gold. */
  glow?: boolean;
}) {
  const c = useTheme();
  const n = data.strokes.length;
  const [shown, setShown] = useState(0); // strokes finished (watch) or written (write)
  const [misses, setMisses] = useState(0); // misses on the current stroke
  const [total, setTotal] = useState(0); // misses on the whole character
  const [hint, setHint] = useState(0); // bumps to replay the hint stroke
  const [ink, setInk] = useState<string>("");
  const pts = useSharedValue<number[]>([]);

  const check = (flat: number[]) => {
    setInk("");
    if (mode !== "write" || shown >= n) return;
    const drawn: Pt[] = [];
    for (let i = 0; i < flat.length; i += 2) drawn.push({ x: flat[i], y: flat[i + 1] });
    const ok = matchStroke(drawn, medianPts(data.medians[shown]));
    onStroke?.(ok, shown);
    if (ok) {
      const next = shown + 1;
      setShown(next);
      setMisses(0);
      if (next === n) onDone?.(total);
    } else {
      setMisses(misses + 1);
      setTotal(total + 1);
      if (misses + 1 >= 2) setHint(hint + 1);
    }
  };

  const toPath = (flat: number[]) => {
    let d = "";
    for (let i = 0; i < flat.length; i += 2) d += `${i ? "L" : "M"}${flat[i].toFixed(0)},${flat[i + 1].toFixed(0)}`;
    return d;
  };

  const drawInk = (flat: number[]) => setInk(toPath(flat));

  const pan = Gesture.Pan()
    .enabled(mode === "write" && shown < n)
    .minDistance(0)
    .onBegin((e) => {
      pts.value = [(e.x / size) * 1024, 900 - (e.y / size) * 1024];
    })
    .onUpdate((e) => {
      const next = pts.value.slice();
      next.push((e.x / size) * 1024, 900 - (e.y / size) * 1024);
      pts.value = next;
      runOnJS(drawInk)(next);
    })
    .onFinalize(() => {
      runOnJS(check)(pts.value);
      pts.value = [];
    });

  const S = 1024;
  const stroke = (i: number) => data.strokes[i];
  const showHint = mode === "write" && misses >= (coach ? 1 : 2) && shown < n;
  // Coach marks for the next stroke: where it starts and which way it goes.
  const cue = coach && mode === "write" && shown < n ? data.medians[shown] : null;
  const cueTo = cue ? cue[Math.min(cue.length - 1, Math.max(1, Math.floor(cue.length / 3)))] : null;
  const cueAngle = cue && cueTo ? Math.atan2(cueTo[1] - cue[0][1], cueTo[0] - cue[0][0]) : 0;

  return (
    <GestureDetector gesture={pan}>
      <View style={{ width: size, height: size, borderRadius: 24, backgroundColor: c.card, overflow: "hidden" }}>
        <Svg width={size} height={size} viewBox={`0 0 ${S} ${S}`}>
          {/* 米字格 guide */}
          <Rect x={8} y={8} width={S - 16} height={S - 16} rx={40} fill="none" stroke={c.seal} strokeOpacity={0.35} strokeWidth={6} />
          <Line x1={S / 2} y1={8} x2={S / 2} y2={S - 8} stroke={c.seal} strokeOpacity={0.18} strokeWidth={4} strokeDasharray={[24, 18]} />
          <Line x1={8} y1={S / 2} x2={S - 8} y2={S / 2} stroke={c.seal} strokeOpacity={0.18} strokeWidth={4} strokeDasharray={[24, 18]} />
          <Line x1={8} y1={8} x2={S - 8} y2={S - 8} stroke={c.seal} strokeOpacity={0.1} strokeWidth={4} strokeDasharray={[24, 18]} />
          <Line x1={S - 8} y1={8} x2={8} y2={S - 8} stroke={c.seal} strokeOpacity={0.1} strokeWidth={4} strokeDasharray={[24, 18]} />

          <G transform={FLIP}>
            {/* Ghost outline to trace over */}
            {ghost ? data.strokes.map((s, i) => <Path key={`g${i}`} d={s} fill={c.cardAlt} />) : null}

            {/* Strokes already done */}
            {data.strokes.slice(0, shown).map((s, i) => (
              <Path key={`d${i}`} d={s} fill={glow ? "#F59E0B" : mode === "write" && i === shown - 1 ? c.seal : c.ink} />
            ))}

            {/* Watch: the next stroke brushes itself in */}
            {mode === "watch" && shown < n ? (
              <BrushStroke
                key={`w${playKey}-${shown}`}
                id={`w${playKey}-${shown}`}
                outline={stroke(shown)}
                median={data.medians[shown]}
                color={c.seal}
                duration={Math.max(380, pathLength(medianPts(data.medians[shown])) * 1.1)}
                onDone={() => setTimeout(() => setShown((s) => s + 1), 140)}
              />
            ) : null}

            {/* Write: after two misses, show the stroke and where it starts */}
            {showHint ? (
              <>
                <BrushStroke key={`h${hint}`} id={`h${hint}-${shown}`} outline={stroke(shown)} median={data.medians[shown]} color={`${c.seal}88`} duration={700} />
                <StartDot at={data.medians[shown][0]} color={c.seal} />
              </>
            ) : null}

            {/* Coach: direction arrow and pulsing start */}
            {cue && cueTo && !showHint ? (
              <>
                <Line x1={cue[0][0]} y1={cue[0][1]} x2={cueTo[0]} y2={cueTo[1]} stroke={c.seal} strokeWidth={14} strokeLinecap="round" strokeDasharray={[30, 24]} opacity={0.7} />
                <Path
                  d={`M${cueTo[0]},${cueTo[1]} L${cueTo[0] - 70 * Math.cos(cueAngle - 0.5)},${cueTo[1] - 70 * Math.sin(cueAngle - 0.5)} M${cueTo[0]},${cueTo[1]} L${cueTo[0] - 70 * Math.cos(cueAngle + 0.5)},${cueTo[1] - 70 * Math.sin(cueAngle + 0.5)}`}
                  stroke={c.seal}
                  strokeWidth={14}
                  strokeLinecap="round"
                  opacity={0.7}
                />
                <StartDot at={cue[0]} color={c.seal} />
              </>
            ) : null}

            {/* The finger's ink */}
            {ink ? <Path d={ink} stroke={c.ink} strokeWidth={46} strokeLinecap="round" strokeLinejoin="round" fill="none" opacity={0.85} /> : null}
          </G>
          {cue ? (
            <SvgText x={cue[0][0] + 58} y={900 - cue[0][1] - 40} fill={c.seal} fontSize={72} fontWeight="900">
              {shown + 1}
            </SvgText>
          ) : null}
        </Svg>
      </View>
    </GestureDetector>
  );
}
