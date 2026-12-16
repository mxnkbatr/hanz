// The pitch of the learner's voice drawn over the textbook tone shapes
// (Chao levels 1 low … 5 high). Dashed: how it should go. Solid: how it went,
// coloured by the tone that was heard.
import Svg, { Line, Path } from "react-native-svg";

import { TONE_COLORS, TONE_SHAPES, type Tone, type ToneResult } from "@/lib/tone";
import { useTheme } from "@/theme";

type Props = {
  width: number;
  height: number;
  expected: Tone[];
  /** Live trace while listening (Chao levels per 10 ms frame). */
  live?: (number | null)[];
  result?: ToneResult | null;
};

const PAD = 14;

export function PitchChart({ width, height, expected, live, result }: Props) {
  const c = useTheme();
  const y = (lvl: number) => PAD + ((5.5 - lvl) / 5) * (height - PAD * 2);

  /** A polyline through the values, broken where the voice stopped. */
  const trace = (values: (number | null)[], x0: number, x1: number) => {
    let d = "";
    let pen = false;
    const step = values.length > 1 ? (x1 - x0) / (values.length - 1) : 0;
    values.forEach((v, i) => {
      if (v === null) {
        pen = false;
        return;
      }
      d += `${pen ? "L" : "M"}${(x0 + i * step).toFixed(1)},${y(v).toFixed(1)}`;
      pen = true;
    });
    return d;
  };

  /** The ideal shape of a tone, eased into a curve over [x0, x1]. */
  const shape = (tone: Tone, x0: number, x1: number) => {
    const pts = TONE_SHAPES[tone];
    if (pts.length === 2) return `M${x0},${y(pts[0])} C${x0 + (x1 - x0) * 0.4},${y(pts[0])} ${x0 + (x1 - x0) * 0.6},${y(pts[1])} ${x1},${y(pts[1])}`;
    const xm = (x0 + x1) / 2;
    return `M${x0},${y(pts[0])} Q${x0 + (xm - x0) * 0.5},${y(pts[1])} ${xm},${y(pts[1])} Q${xm + (x1 - xm) * 0.7},${y(pts[1])} ${x1},${y(pts[2])}`;
  };

  // Where each syllable sits across the chart: measured spans after a try, equal slots before.
  const inner = width - PAD * 2;
  let slots: [number, number][];
  if (result && result.syllables.some((s) => s.end > s.start)) {
    const spoken = result.syllables.filter((s) => s.end > s.start);
    const first = Math.min(...spoken.map((s) => s.start));
    const last = Math.max(...spoken.map((s) => s.end));
    const span = Math.max(1, last - first);
    const fallback = inner / expected.length;
    slots = result.syllables.map((s, i) =>
      s.end > s.start ? [PAD + ((s.start - first) / span) * inner, PAD + ((s.end - first) / span) * inner] : [PAD + i * fallback + 6, PAD + (i + 1) * fallback - 6],
    );
  } else {
    const w = inner / expected.length;
    slots = expected.map((_, i) => [PAD + i * w + 10, PAD + (i + 1) * w - 10]);
  }

  // The live trace fills the chart from the left as the seconds go by (3.5 s across).
  const liveMax = Math.max(350, live?.length ?? 0);

  return (
    <Svg width={width} height={height}>
      {[1, 2, 3, 4, 5].map((lvl) => (
        <Line key={lvl} x1={PAD} x2={width - PAD} y1={y(lvl)} y2={y(lvl)} stroke={c.line} strokeWidth={lvl === 3 ? 1.5 : 1} />
      ))}
      {expected.map((tone, i) =>
        tone === 5 ? null : (
          <Path key={`e${i}`} d={shape(tone, slots[i][0], slots[i][1])} stroke={TONE_COLORS[tone]} strokeOpacity={0.35} strokeWidth={10} strokeLinecap="round" fill="none" strokeDasharray="2 12" />
        ),
      )}
      {result
        ? result.syllables.map((s, i) =>
            s.curve.length ? <Path key={`r${i}`} d={trace(s.curve, slots[i][0], slots[i][1])} stroke={s.heard ? TONE_COLORS[s.heard] : c.muted} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" fill="none" /> : null,
          )
        : null}
      {!result && live?.length ? <Path d={trace(live, PAD, PAD + (inner * live.length) / liveMax)} stroke={c.seal} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" fill="none" /> : null}
    </Svg>
  );
}
