// Tone checker: finds the pitch of the voice (YIN), splits the utterance into
// syllables and reads the tone of each from the shape of its pitch curve.
// Pure TypeScript, no React, so it runs the same on iOS, Android and web.

export type Tone = 1 | 2 | 3 | 4 | 5;

/** Tone colours, the same everywhere in the app (5 = neutral). */
export const TONE_COLORS: Record<Tone, string> = {
  1: "#E3262B",
  2: "#F08C00",
  3: "#16A34A",
  4: "#2563EB",
  5: "#8A857C",
};

/* ------------------------------------------------------------------ tones from pinyin */

const MARKED: Record<string, Tone> = {};
for (const chars of ["āáǎà", "ēéěè", "īíǐì", "ōóǒò", "ūúǔù", "ǖǘǚǜ"]) {
  [...chars].forEach((ch, i) => (MARKED[ch] = (i + 1) as Tone));
}
const isVowel = (ch: string) => "aeiouüv".includes(ch) || ch in MARKED;

/** The dictionary tone of each character, e.g. ("谢谢", "xièxie") → [4, 5]. */
export function tonesOf(hanzi: string, pinyin: string): Tone[] {
  const n = [...hanzi].length;
  const tones: Tone[] = [];
  // Each run of vowels is one syllable's nucleus: xiè|xie, duì|bu|qǐ.
  for (const piece of pinyin.toLowerCase().normalize("NFC").split(/[\s'’-]+/)) {
    let inVowels = false;
    for (const ch of piece) {
      if (isVowel(ch)) {
        if (!inVowels) tones.push(5);
        if (ch in MARKED) tones[tones.length - 1] = MARKED[ch];
        inVowels = true;
      } else inVowels = false;
    }
  }
  while (tones.length < n) tones.push(5);
  return tones.slice(0, n);
}

/** The tones as actually spoken: 3+3 → 2+3, and the changes of 不 and 一. */
export function spokenTones(hanzi: string, tones: Tone[]): Tone[] {
  const chars = [...hanzi];
  const out = [...tones];
  for (let i = 0; i < out.length; i++) {
    const next = tones[i + 1];
    if (tones[i] === 3 && next === 3) out[i] = 2;
    if (chars[i] === "不" && next === 4) out[i] = 2;
    if (chars[i] === "一" && next) out[i] = next === 4 ? 2 : next === 5 ? 1 : 4;
  }
  return out;
}

/* ------------------------------------------------------------------ pitch tracking */

const RATE = 16000;
const WIN = 400; // 25 ms integration window
const MIN_TAU = Math.floor(RATE / 480); // highest voice ~480 Hz
const MAX_TAU = Math.ceil(RATE / 70); // lowest voice ~70 Hz
const FRAME = WIN + MAX_TAU;
const HOP = 160; // a frame every 10 ms
export const FRAME_MS = (HOP / RATE) * 1000;

export type Frame = { hz: number | null; rms: number };

/** Feed it microphone buffers at any sample rate; it gives back one pitch frame per 10 ms. */
export class PitchTracker {
  private buf = new Float32Array(FRAME * 8);
  private len = 0;
  private frac = 0;
  private last = 0;
  private d = new Float32Array(MAX_TAU + 1);

  push(data: Float32Array, sampleRate: number): Frame[] {
    this.resampleInto(data, sampleRate);
    const frames: Frame[] = [];
    let off = 0;
    while (off + FRAME <= this.len) {
      frames.push(this.analyse(off));
      off += HOP;
    }
    this.buf.copyWithin(0, off, this.len);
    this.len -= off;
    return frames;
  }

  private ensure(extra: number) {
    if (this.len + extra <= this.buf.length) return;
    const next = new Float32Array((this.len + extra) * 2);
    next.set(this.buf.subarray(0, this.len));
    this.buf = next;
  }

  /** Linear-interpolation resampling to 16 kHz, carried across buffers. */
  private resampleInto(data: Float32Array, rate: number) {
    if (rate === RATE) {
      this.ensure(data.length);
      this.buf.set(data, this.len);
      this.len += data.length;
      return;
    }
    const step = rate / RATE;
    this.ensure(Math.ceil(data.length / step) + 2);
    // Virtual source: [last, ...data]; t is the read position in it.
    let t = this.frac;
    const at = (i: number) => (i === 0 ? this.last : data[i - 1]);
    while (t + 1 < data.length + 1) {
      const i = Math.floor(t);
      const f = t - i;
      this.buf[this.len++] = at(i) * (1 - f) + at(i + 1) * f;
      t += step;
    }
    this.frac = t - data.length;
    this.last = data[data.length - 1] ?? this.last;
  }

  /** YIN pitch estimate for the window starting at off. */
  private analyse(off: number): Frame {
    const x = this.buf;
    let energy = 0;
    for (let j = 0; j < WIN; j++) energy += x[off + j] * x[off + j];
    const rms = Math.sqrt(energy / WIN);
    if (rms < 0.004) return { hz: null, rms };

    const d = this.d;
    d[0] = 1;
    let running = 0;
    for (let tau = 1; tau <= MAX_TAU; tau++) {
      let sum = 0;
      for (let j = 0; j < WIN; j++) {
        const diff = x[off + j] - x[off + j + tau];
        sum += diff * diff;
      }
      running += sum;
      d[tau] = running > 0 ? (sum * tau) / running : 1;
    }
    let best = -1;
    for (let tau = MIN_TAU; tau < MAX_TAU; tau++) {
      if (d[tau] < 0.15) {
        while (tau + 1 < MAX_TAU && d[tau + 1] < d[tau]) tau++;
        best = tau;
        break;
      }
    }
    if (best < 0) {
      // No clear dip: take the deepest one, but only if it is periodic enough.
      let min = Infinity;
      for (let tau = MIN_TAU; tau < MAX_TAU; tau++) {
        if (d[tau] < min) {
          min = d[tau];
          best = tau;
        }
      }
      if (min > 0.35) return { hz: null, rms };
    }
    // Parabolic interpolation around the dip for sub-sample accuracy.
    const a = d[best - 1];
    const b = d[best];
    const c = d[best + 1] ?? b;
    const denom = a - 2 * b + c;
    const shift = denom !== 0 ? (0.5 * (a - c)) / denom : 0;
    return { hz: RATE / (best + Math.max(-1, Math.min(1, shift))), rms };
  }
}

/* ------------------------------------------------------------------ tone reading */

export type SyllableResult = {
  expected: Tone;
  heard: Tone | null;
  ok: boolean;
  /** Frame range in the utterance. */
  start: number;
  end: number;
  /** Pitch in Chao levels (1 low … 5 high), one per frame; null where unvoiced. */
  curve: (number | null)[];
};

export type ToneResult = { syllables: SyllableResult[]; frames: number; allOk: boolean; okCount: number };

const median = (v: number[]) => {
  const s = [...v].sort((a, b) => a - b);
  return s.length ? s[s.length >> 1] : 0;
};
const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / Math.max(1, v.length);
const semis = (hz: number) => 12 * Math.log2(hz / 100);

/** Which frames count as voice: pitched and loud enough relative to the loudest part. */
export function voicedMask(frames: Frame[]): boolean[] {
  const loud = Math.max(0, ...frames.map((f) => f.rms));
  const floor = Math.max(0.008, loud * 0.12);
  return frames.map((f) => f.hz !== null && f.rms >= floor);
}

/** Pitch in semitones, octave errors folded back and lightly smoothed. */
function pitchTrack(frames: Frame[], voiced: boolean[]): (number | null)[] {
  const raw = frames.map((f, i) => (voiced[i] && f.hz ? semis(f.hz) : null));
  // Octave slips show up as a sudden 12-semitone jump from the frame before; fold them back.
  const folded: (number | null)[] = [];
  let prev: number | null = null;
  let prevAt = -99;
  raw.forEach((v, i) => {
    if (v === null) return folded.push(null);
    let w = v;
    if (prev !== null && i - prevAt <= 5) {
      if (w - prev > 7) w -= 12;
      else if (prev - w > 7) w += 12;
    }
    folded.push(w);
    prev = w;
    prevAt = i;
  });
  return folded.map((v, i) => {
    if (v === null) return null;
    const near: number[] = [];
    for (let k = i - 2; k <= i + 2; k++) if (folded[k] != null) near.push(folded[k] as number);
    return median(near);
  });
}

type Run = { start: number; end: number };

/** Voiced stretches, joined across tiny gaps, then bent to the number of syllables. */
function syllableRuns(voiced: boolean[], rms: number[], n: number): Run[] {
  let runs: Run[] = [];
  for (let i = 0; i < voiced.length; i++) {
    if (!voiced[i]) continue;
    const prev = runs[runs.length - 1];
    if (prev && i - prev.end <= 5) prev.end = i;
    else runs.push({ start: i, end: i });
  }
  runs = runs.filter((r) => r.end - r.start >= 5);
  while (runs.length > n) {
    // Join the two closest neighbours.
    let k = 0;
    for (let i = 1; i < runs.length - 1; i++) if (runs[i + 1].start - runs[i].end < runs[k + 1].start - runs[k].end) k = i;
    runs.splice(k, 2, { start: runs[k].start, end: runs[k + 1].end });
  }
  while (runs.length > 0 && runs.length < n) {
    // Split the longest at its quietest point (the gap between two syllables).
    let k = 0;
    runs.forEach((r, i) => {
      if (r.end - r.start > runs[k].end - runs[k].start) k = i;
    });
    const r = runs[k];
    const len = r.end - r.start;
    if (len < 16) break;
    let cut = r.start + Math.floor(len / 2);
    for (let i = r.start + Math.floor(len * 0.3); i <= r.start + Math.floor(len * 0.7); i++) if (rms[i] < rms[cut]) cut = i;
    runs.splice(k, 1, { start: r.start, end: cut - 1 }, { start: cut + 1, end: r.end });
  }
  return runs;
}

/** Reads one syllable's tone from its pitch curve (semitones); height is its mean against the whole utterance. */
export function classify(curve: number[], height: number): Tone {
  const n = curve.length;
  if (n < 3) return 5;
  const k = Math.max(1, Math.round(n * 0.2));
  const s = mean(curve.slice(0, k));
  const e = mean(curve.slice(n - k));
  let iMin = 0;
  let iMax = 0;
  curve.forEach((v, i) => {
    if (v < curve[iMin]) iMin = i;
    if (v > curve[iMax]) iMax = i;
  });
  const lo = curve[iMin];
  const range = curve[iMax] - lo;
  const pos = iMin / (n - 1);

  if (range < 2) return height < -2.5 ? 3 : 1;
  // Rising at the end: a late low point (dip, then rise) is the 3rd tone, an early one the 2nd.
  if (e - lo >= 1.5 && pos > 0.33 && pos < 0.85 && s - lo >= 0.6) return 3;
  if (e - s >= 1.5) return 2;
  if (s - e >= 1.5) return height <= -2 && s - e < 4 ? 3 : 4;
  return height < -2.5 ? 3 : 1;
}

/** Semitones against the speaker's middle → Chao levels 1..5 (about 2.5 semitones a level). */
const toChao = (st: number, mid: number) => Math.max(0.6, Math.min(5.4, 3 + (st - mid) / 2.5));

export function readTones(frames: Frame[], expected: Tone[]): ToneResult | null {
  const voiced = voicedMask(frames);
  const track = pitchTrack(frames, voiced);
  const runs = syllableRuns(voiced, frames.map((f) => f.rms), expected.length);
  if (!runs.length) return null;
  const all = track.filter((v): v is number => v !== null);
  const mid = median(all);

  const syllables = expected.map((exp, i): SyllableResult => {
    const run = runs[i];
    if (!run) return { expected: exp, heard: null, ok: exp === 5, start: 0, end: 0, curve: [] };
    const part = track.slice(run.start, run.end + 1);
    const values = part.filter((v): v is number => v !== null);
    // Onsets and endings wobble; read the tone from the middle 80%.
    const trim = Math.floor(values.length * 0.1);
    const core = values.slice(trim, values.length - trim || undefined);
    const heard = classify(core, mean(core) - mid);
    const final = i === expected.length - 1;
    const ok =
      exp === 5 ||
      heard === exp ||
      // A 3rd tone before another syllable is usually only the low falling half.
      (exp === 3 && !final && heard === 4 && mean(core) - mid < -1);
    return { expected: exp, heard, ok, start: run.start, end: run.end, curve: part.map((v) => (v === null ? null : toChao(v, mid))) };
  });
  const okCount = syllables.filter((s) => s.ok).length;
  return { syllables, frames: frames.length, allOk: okCount === syllables.length, okCount };
}

/** Live trace while speaking: every voiced frame in Chao levels against the median so far. */
export function liveCurve(frames: Frame[]): (number | null)[] {
  const voiced = voicedMask(frames);
  const track = pitchTrack(frames, voiced);
  const mid = median(track.filter((v): v is number => v !== null));
  return track.map((v) => (v === null ? null : toChao(v, mid)));
}

/** The textbook shape of each tone in Chao levels, start → (middle) → end. */
export const TONE_SHAPES: Record<Tone, number[]> = {
  1: [5, 5],
  2: [3, 5],
  3: [2, 1, 4],
  4: [5, 1],
  5: [3, 3],
};
