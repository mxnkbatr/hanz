import AsyncStorage from "@react-native-async-storage/async-storage";

/**
 * Stroke data from hanzi-writer-data (Make Me a Hanzi, Arphic Public License):
 * each stroke is an SVG outline plus a "median" — the centre line the pen follows.
 * Coordinates live in a 1024 box with y pointing up; see toView / toData.
 */
import type { Pt } from "./stroke-geometry";

export type CharData = { strokes: string[]; medians: [number, number][][] };
export type { Pt };

const CDN = "https://cdn.jsdelivr.net/npm/hanzi-writer-data@2.0.1/";
const KEY = (ch: string) => `hanz-strokes-${ch}`;
const memory = new Map<string, CharData>();

/** Characters on the practice path: few strokes first, then the words of HSK 1. */
export const WRITE_CHARS: { ch: string; pinyin: string; mn: string; en: string }[] = [
  { ch: "一", pinyin: "yī", mn: "нэг", en: "one" },
  { ch: "二", pinyin: "èr", mn: "хоёр", en: "two" },
  { ch: "三", pinyin: "sān", mn: "гурав", en: "three" },
  { ch: "人", pinyin: "rén", mn: "хүн", en: "person" },
  { ch: "大", pinyin: "dà", mn: "том", en: "big" },
  { ch: "小", pinyin: "xiǎo", mn: "жижиг", en: "small" },
  { ch: "口", pinyin: "kǒu", mn: "ам", en: "mouth" },
  { ch: "日", pinyin: "rì", mn: "нар, өдөр", en: "sun, day" },
  { ch: "月", pinyin: "yuè", mn: "сар", en: "moon, month" },
  { ch: "山", pinyin: "shān", mn: "уул", en: "mountain" },
  { ch: "水", pinyin: "shuǐ", mn: "ус", en: "water" },
  { ch: "火", pinyin: "huǒ", mn: "гал", en: "fire" },
  { ch: "中", pinyin: "zhōng", mn: "дунд, Хятад", en: "middle, China" },
  { ch: "你", pinyin: "nǐ", mn: "чи", en: "you" },
  { ch: "好", pinyin: "hǎo", mn: "сайн", en: "good" },
  { ch: "我", pinyin: "wǒ", mn: "би", en: "I, me" },
  { ch: "学", pinyin: "xué", mn: "сурах", en: "to study" },
  { ch: "汉", pinyin: "hàn", mn: "ханз (хятад)", en: "Han (Chinese)" },
  { ch: "字", pinyin: "zì", mn: "үсэг, тэмдэгт", en: "character" },
  { ch: "爱", pinyin: "ài", mn: "хайр", en: "love" },
];

/** Memory → disk → CDN. Characters already practised work offline. */
export async function loadChar(ch: string): Promise<CharData> {
  const hit = memory.get(ch);
  if (hit) return hit;
  const saved = await AsyncStorage.getItem(KEY(ch));
  if (saved) {
    const data = JSON.parse(saved) as CharData;
    memory.set(ch, data);
    return data;
  }
  const res = await fetch(`${CDN}${encodeURIComponent(ch)}.json`);
  if (!res.ok) throw new Error(`stroke data ${res.status}`);
  const data = (await res.json()) as CharData;
  memory.set(ch, data);
  void AsyncStorage.setItem(KEY(ch), JSON.stringify(data));
  return data;
}

/** Fetch the next few in the background so the next card opens instantly. */
export function prefetch(chars: string[]) {
  for (const ch of chars) void loadChar(ch).catch(() => undefined);
}

export { matchStroke, medianPath, medianPts, pathLength, toData, toView } from "./stroke-geometry";
