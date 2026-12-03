/** Pure geometry for stroke checking (no imports, so it can be tested in plain Node). */
export type Pt = { x: number; y: number };


/** Data space (1024, y up, baseline 900) ↔ view space (size × size, y down). */
export const toView = (p: Pt, size: number): Pt => ({ x: (p.x / 1024) * size, y: ((900 - p.y) / 1024) * size });
export const toData = (p: Pt, size: number): Pt => ({ x: (p.x / size) * 1024, y: 900 - (p.y / size) * 1024 });

const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y);

export function pathLength(pts: Pt[]) {
  let l = 0;
  for (let i = 1; i < pts.length; i++) l += dist(pts[i - 1], pts[i]);
  return l;
}

/** n points spaced evenly along the polyline. */
function resample(pts: Pt[], n: number): Pt[] {
  const total = pathLength(pts);
  if (pts.length < 2 || total === 0) return Array.from({ length: n }, () => pts[0] ?? { x: 0, y: 0 });
  const step = total / (n - 1);
  const out: Pt[] = [pts[0]];
  let carried = 0;
  for (let i = 1; i < pts.length; i++) {
    let a = pts[i - 1];
    const b = pts[i];
    let d = dist(a, b);
    while (carried + d >= step && out.length < n) {
      const t = (step - carried) / d;
      const q = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
      out.push(q);
      a = q;
      d = dist(a, b);
      carried = 0;
    }
    carried += d;
  }
  while (out.length < n) out.push(pts[pts.length - 1]);
  return out;
}

export const medianPts = (m: [number, number][]): Pt[] => m.map(([x, y]) => ({ x, y }));

/**
 * Does a drawn stroke (data space) match the expected median? Forgiving on shape,
 * strict on where it starts and ends and on direction — the things a teacher checks.
 */
export function matchStroke(drawn: Pt[], median: Pt[]): boolean {
  if (drawn.length < 2) {
    // A tap only counts for a dot-like stroke.
    return pathLength(median) < 140 && dist(drawn[0], median[0]) < 180;
  }
  const lenD = pathLength(drawn);
  const lenM = pathLength(median);
  if (lenD < lenM * 0.35 || lenD > lenM * 2.6 + 120) return false;
  const start = dist(drawn[0], median[0]);
  const end = dist(drawn[drawn.length - 1], median[median.length - 1]);
  if (start > 260 || end > 260) return false;
  const a = resample(drawn, 12);
  const b = resample(median, 12);
  const avg = a.reduce((s, p, i) => s + dist(p, b[i]), 0) / a.length;
  if (avg > 190) return false;
  // Same overall direction.
  const vd = { x: a[11].x - a[0].x, y: a[11].y - a[0].y };
  const vm = { x: b[11].x - b[0].x, y: b[11].y - b[0].y };
  const cos = (vd.x * vm.x + vd.y * vm.y) / ((Math.hypot(vd.x, vd.y) || 1) * (Math.hypot(vm.x, vm.y) || 1));
  return cos > 0.3 || lenM < 160;
}

/** Median as an SVG polyline path in view space, for stroke-by-stroke animation. */
export function medianPath(m: [number, number][], size: number) {
  return m
    .map(([x, y], i) => {
      const p = toView({ x, y }, size);
      return `${i ? "L" : "M"}${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    })
    .join(" ");
}
