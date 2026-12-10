import { Image } from "expo-image";
import { router } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { Pressable, ScrollView, useColorScheme, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming } from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";

import { CHEST_XP, STAGES, useGame, WORLDS, type Stage, type WorldId } from "@/lib/game";
import { useContent } from "@/lib/content";
import { useI18n } from "@/lib/i18n";
import { usePrefs } from "@/lib/prefs";
import { hanziSerif, night, useTheme } from "@/theme";
import { CHEST_LOTTIE, ChestLottie } from "./chest-lottie";
import { openCourse } from "./course";
import { haptic, Icon, Tap, Txt } from "./ui";

const MASCOT = require("@/assets/images/mascot-hero.png");
const EDGE = 16;
/** Stages per chapter. */
const CHAPTER = 5;
/** S-curve offsets, in points from the centre. */
const ZIG = [0, -60, -90, -60, 0, 60, 90, 60];
const ROW = 104;
const SEP = 72;
/** One faint character per chapter (not 一, which reads as a stripe). */
const NUMERALS = "学说读写听问看想找教";
const hsk = (w: WorldId) => `HSK ${w.slice(3)}`;

type Item =
  | { kind: "stage"; stage: Stage; exam: boolean; chapter: number }
  | { kind: "chest"; id: string; after: Stage[]; chapter: number }
  | { kind: "sep"; chapter: number; locked: boolean };

/** Cuts a world into chapters of five stages: two stages, a chest, two more, then the test. */
function chaptersOf(world: WorldId) {
  const all = STAGES[world];
  const out: Stage[][] = [];
  for (let i = 0; i < all.length; i += CHAPTER) out.push(all.slice(i, i + CHAPTER));
  return out;
}

/* ------------------------------------------------------------------ banner */

function ChapterBanner({ world, n, stages, onGuide }: { world: WorldId; n: number; stages: Stage[]; onGuide: () => void }) {
  const c = useTheme();
  const { t } = useI18n();
  const { stars } = useGame();
  const done = stages.filter((s) => (stars[s.id] ?? 0) > 0).length;
  const q = Math.round(stages.reduce((a, s) => a + s.questions.length, 0) / Math.max(1, stages.length));
  return (
    <View style={{ marginHorizontal: EDGE, borderRadius: 24, backgroundColor: c.sealDeep, paddingBottom: 6 }}>
      <View style={{ height: 96, borderRadius: 24, backgroundColor: c.seal, paddingHorizontal: 16, flexDirection: "row", alignItems: "center", overflow: "hidden" }}>
        <Txt style={{ position: "absolute", right: 60, top: -26, fontSize: 130, lineHeight: 150, fontWeight: "900", fontFamily: hanziSerif, color: "rgba(255,255,255,0.14)" }}>{NUMERALS[n - 1] ?? "章"}</Txt>
        <View style={{ flex: 1, gap: 2 }}>
          <Txt style={{ fontSize: 11, lineHeight: 14, fontWeight: "900", letterSpacing: 1.4, textTransform: "uppercase" }} color="rgba(255,255,255,0.85)">
            {`${hsk(world)} · ${t("g_ch_tag").replace("{n}", String(n)).replace("{d}", String(done)).replace("{t}", String(stages.length))}`}
          </Txt>
          <Txt color="#fff" style={{ fontSize: 19, lineHeight: 24, fontWeight: "900" }}>
            {t("g_ch_title").replace("{n}", String(n))}
          </Txt>
          <Txt v="caption" color="rgba(255,255,255,0.85)" numberOfLines={1}>
            {t("g_ch_goal").replace("{q}", String(q)).replace("{s}", String(stages.length * 3))}
          </Txt>
        </View>
        <Tap onPress={onGuide} accessibilityRole="button" accessibilityLabel={t("g_guide")} style={{ width: 44, height: 44, borderRadius: 14, borderWidth: 1.5, borderColor: "rgba(255,255,255,0.6)", alignItems: "center", justifyContent: "center" }}>
          <Icon ios="book.closed" md="menu_book" size={20} color="#fff" />
        </Tap>
      </View>
    </View>
  );
}

/* ------------------------------------------------------------------ nodes */

type NodeState = "done" | "current" | "locked";

function Node({ item, state, stars, onPress }: { item: Item & { kind: "stage" | "chest" }; state: NodeState; stars: number; onPress: (shake: () => void) => void }) {
  const c = useTheme();
  const { t } = useI18n();
  const dark = useColorScheme() === "dark";
  const x = useSharedValue(0);
  const pulse = useSharedValue(1);
  useEffect(() => {
    if (state === "current") pulse.set(withRepeat(withSequence(withTiming(1.12, { duration: 800 }), withTiming(1, { duration: 800 })), -1));
  }, [state, pulse]);
  const shakeStyle = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  const press = useSharedValue(0);
  // Chest opening: a wobble, a pop and a burst of gold light.
  const wob = useSharedValue(0);
  const burst = useSharedValue(0);
  const was = useRef(state);
  const [opened, setOpened] = useState(0);
  useEffect(() => {
    if (item.kind === "chest" && was.current === "current" && state === "done") {
      wob.set(withSequence(withTiming(-12, { duration: 70 }), withTiming(12, { duration: 70 }), withTiming(-10, { duration: 70 }), withTiming(10, { duration: 70 }), withSpring(0, { damping: 6 })));
      setOpened((k) => k + 1);
      if (!CHEST_LOTTIE) {
        burst.set(0);
        burst.set(withDelay(280, withTiming(1, { duration: 700 })));
      }
    }
    was.current = state;
  }, [state, item.kind, wob, burst]);
  const wobble = useAnimatedStyle(() => ({ transform: [{ rotate: `${wob.value}deg` }, { scale: 1 + Math.max(0, burst.value < 0.3 ? burst.value : 0.3 - (burst.value - 0.3) / 2.3) }] }));
  const rays = useAnimatedStyle(() => ({ opacity: burst.value > 0 && burst.value < 1 ? 1 - burst.value : 0, transform: [{ scale: 0.6 + burst.value * 1.4 }, { rotate: `${burst.value * 60}deg` }] }));
  const sink = useAnimatedStyle(() => ({ transform: [{ translateY: press.value * 4 }] }));
  const ring = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }], opacity: 1.6 - pulse.value }));
  const shake = () => x.set(withSequence(withTiming(-8, { duration: 50 }), withTiming(8, { duration: 50 }), withTiming(-6, { duration: 50 }), withTiming(6, { duration: 50 }), withTiming(0, { duration: 50 })));

  const exam = item.kind === "stage" && item.exam;
  const chest = item.kind === "chest";
  const W = exam ? 88 : 72;
  const H = exam ? 80 : 66;
  const lockedFill = dark ? "#2A2A2F" : "#E7E2DA";
  const lockedEdge = dark ? "#1B1B1F" : "#CFC8BD";
  const [fill, edge] = exam
    ? [state === "locked" ? (dark ? "#2A2A2F" : night.bg) : state === "done" ? "#F59E0B" : c.seal, state === "locked" ? "#000" : state === "done" ? "#B45309" : c.sealDeep]
    : chest
      ? ["#F59E0B", "#B45309"]
      : state === "current"
        ? [c.seal, c.sealDeep]
        : state === "done"
          ? ["#F59E0B", "#B45309"]
          : [lockedFill, lockedEdge];
  const label = chest ? t("g_chest") : exam ? t("g_exam") : t("g_stage").replace("{n}", String((item as { stage: Stage }).stage.index + 1));

  return (
    <Animated.View style={[{ alignItems: "center", justifyContent: "center", width: 120, height: 110 }, shakeStyle]}>
      {state === "current" && !chest ? <Animated.View style={[{ position: "absolute", width: 110, height: 110, borderRadius: 55, backgroundColor: c.sealSoft }, ring]} /> : null}
      {chest ? <ChestLottie play={opened} size={160} /> : null}
      {chest ? (
        <Animated.View pointerEvents="none" style={[{ position: "absolute", width: 120, height: 120, alignItems: "center", justifyContent: "center" }, rays]}>
          {Array.from({ length: 8 }, (_, i) => (
            <View key={i} style={{ position: "absolute", width: 8, height: 120, borderRadius: 4, backgroundColor: "#FFD35C", transform: [{ rotate: `${i * 22.5}deg` }] }} />
          ))}
        </Animated.View>
      ) : null}
      {/* Pressed, the button sinks 4px onto its edge. */}
      <Animated.View style={wobble}>
      <Pressable
        onPressIn={() => press.set(withTiming(1, { duration: 80 }))}
        onPressOut={() => press.set(withSpring(0, { damping: 12, stiffness: 300 }))}
        onPress={() => onPress(shake)}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ disabled: state === "locked" }}
        style={{ width: W, height: H + 7, borderRadius: exam ? 22 : H, backgroundColor: edge, opacity: chest && state === "done" ? 0.55 : 1 }}
      >
        <Animated.View style={[{ width: W, height: H, borderRadius: exam ? 22 : H, backgroundColor: fill, alignItems: "center", justifyContent: "center" }, sink]}>
          {chest ? (
            <Icon ios="archivebox.fill" md="inventory_2" size={26} color="#fff" />
          ) : exam ? (
            <Icon ios="trophy.fill" md="emoji_events" size={30} color={state === "locked" && dark ? night.muted : "#fff"} />
          ) : state === "locked" ? (
            <Icon ios="lock.fill" md="lock" size={22} color={dark ? "#6B6B73" : "#A39D96"} />
          ) : state === "done" ? (
            <Txt color="#fff" style={{ fontSize: 18, lineHeight: 22, fontWeight: "900" }}>
              ★{stars}
            </Txt>
          ) : (
            <Icon ios="star.fill" md="star" size={28} color="#fff" />
          )}
        </Animated.View>
      </Pressable>
      </Animated.View>
    </Animated.View>
  );
}

/* ------------------------------------------------------------------ path */

/**
 * The adventure path: HSK tabs, the current chapter's banner, then every chapter's
 * stages on an S-curve joined by a dotted line, with chests and a chapter test.
 * `onCurrentY` reports where the current stage sits, for scrolling to it.
 */
export function Adventure({ onCurrentY, onToast }: { onCurrentY?: (y: number) => void; onToast: (msg: string) => void }) {
  const c = useTheme();
  const { t } = useI18n();
  const dark = useColorScheme() === "dark";
  const game = useGame();
  const { courses } = useContent();
  const { level: placement } = usePrefs();
  const [w, setW] = useState(0);

  // Open on the furthest world the player has reached.
  const reached = useMemo(() => {
    let r: WorldId = "hsk1";
    for (const id of WORLDS) if (game.isUnlocked(STAGES[id][0], placement)) r = id;
    return r;
  }, [game, placement]);
  const [picked, setPicked] = useState<WorldId | null>(null);
  const world = picked ?? reached;
  const chapters = useMemo(() => chaptersOf(world), [world]);
  const has = (s: Stage) => (game.stars[s.id] ?? 0) > 0;
  const current = STAGES[world].find((s) => game.isUnlocked(s, placement) && !has(s));
  const chapterNow = Math.max(0, current ? chapters.findIndex((ch) => ch.includes(current)) : chapters.length - 1);
  const totalStars = STAGES[world].reduce((a, s) => a + (game.stars[s.id] ?? 0), 0);

  const items: Item[] = [];
  chapters.forEach((ch, ci) => {
    if (ci > 0) items.push({ kind: "sep", chapter: ci + 1, locked: !game.isUnlocked(ch[0], placement) });
    ch.forEach((s, i) => {
      items.push({ kind: "stage", stage: s, exam: ch.length >= 3 && i === ch.length - 1, chapter: ci + 1 });
      if (ch.length >= 4 && i === 1) items.push({ kind: "chest", id: `${world}-c${ci + 1}`, after: ch.slice(0, 2), chapter: ci + 1 });
    });
  });

  // Positions: nodes on the S-curve, separators full width.
  let y = 0;
  let zi = 0;
  const pos = items.map((it) => {
    if (it.kind === "sep") {
      const p = { top: y, h: SEP, x: 0 };
      y += SEP;
      zi = 0;
      return p;
    }
    const p = { top: y, h: ROW, x: ZIG[zi % ZIG.length] };
    zi += 1;
    y += ROW;
    return p;
  });
  const height = y;
  const cx = w / 2;

  // Dotted line between neighbours inside a chapter.
  let d = "";
  items.forEach((it, i) => {
    const prev = items[i - 1];
    if (!prev || it.kind === "sep" || prev.kind === "sep") return;
    const a = { x: cx + pos[i - 1].x, y: pos[i - 1].top + ROW / 2 };
    const b = { x: cx + pos[i].x, y: pos[i].top + ROW / 2 };
    const m = (a.y + b.y) / 2;
    d += `M ${a.x} ${a.y} C ${a.x} ${m}, ${b.x} ${m}, ${b.x} ${b.y} `;
  });

  const stateOf = (it: Item): NodeState => {
    if (it.kind === "chest") return game.chests?.includes(it.id) ? "done" : it.after.every(has) ? "current" : "locked";
    if (it.kind !== "stage") return "locked";
    if (has(it.stage)) return "done";
    return current?.id === it.stage.id ? "current" : "locked";
  };

  const currentIdx = items.findIndex((it) => it.kind === "stage" && current?.id === it.stage.id);
  useEffect(() => {
    if (currentIdx >= 0 && w) onCurrentY?.(pos[currentIdx].top);
    // Only when the path or the current stage changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentIdx, w, world]);

  const press = (it: Item, shake: () => void) => {
    const st = stateOf(it);
    if (it.kind === "chest") {
      if (st === "current") {
        game.openChest(it.id);
        haptic.success();
        onToast(t("g_chest_got").replace("{n}", String(CHEST_XP)));
      } else if (st === "locked") {
        haptic.error();
        shake();
        onToast(t("g_chest_d"));
      }
      return;
    }
    if (it.kind !== "stage") return;
    if (st === "locked") {
      haptic.error();
      shake();
      onToast(t("g_locked_msg"));
      return;
    }
    // Open stages start straight away.
    haptic.soft();
    router.push({ pathname: "/game/[id]", params: { id: it.stage.id } });
  };

  const guide = () => {
    const lv = WORLDS.indexOf(world) + 1;
    const course = courses.find((x) => x.level === lv);
    if (course) openCourse(course.id);
  };

  const dots = dark ? "#3A3A40" : "#D9D2C7";

  return (
    <View style={{ gap: 14 }}>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: EDGE }}>
        <Txt v="h2">{t("g_map")}</Txt>
        <Txt v="small" muted style={{ fontWeight: "800" }}>
          ★ {totalStars} / {STAGES[world].length * 3}
        </Txt>
      </View>

      {/* HSK tabs */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: EDGE, gap: 8 }}>
        {WORLDS.map((id) => {
          const open = game.isUnlocked(STAGES[id][0], placement);
          const on = id === world;
          const got = STAGES[id].reduce((a, s) => a + (game.stars[s.id] ?? 0), 0);
          return (
            <Tap
              key={id}
              onPress={() => {
                if (open) setPicked(id);
                else {
                  haptic.error();
                  onToast(t("g_locked_msg"));
                }
              }}
              accessibilityRole="button"
              accessibilityState={{ selected: on, disabled: !open }}
              style={{ flexDirection: "row", alignItems: "center", gap: 6, height: 40, paddingHorizontal: 14, borderRadius: 999, backgroundColor: on ? (dark ? c.seal : night.bg) : c.card, borderWidth: on ? 0 : 1, borderColor: c.line }}
            >
              {!open ? <Icon ios="lock.fill" md="lock" size={12} color={c.muted} /> : null}
              <Txt v="small" color={on ? "#fff" : open ? c.ink : c.muted} style={{ fontWeight: "800" }}>
                {hsk(id)}
              </Txt>
              {open ? (
                <Txt v="caption" color={on ? "#F59E0B" : c.muted} style={{ fontWeight: "800" }}>
                  ★{got}
                </Txt>
              ) : null}
            </Tap>
          );
        })}
      </ScrollView>

      {chapters[chapterNow] ? <ChapterBanner world={world} n={chapterNow + 1} stages={chapters[chapterNow]} onGuide={guide} /> : null}

      <View style={{ height, marginTop: 6 }} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
        {w ? (
          <>
            {/* Faint chapter numerals behind the path */}
            {chapters.map((_, ci) => {
              const first = items.findIndex((it) => it.kind !== "sep" && it.chapter === ci + 1);
              if (first < 0) return null;
              return (
                <Txt key={ci} style={{ position: "absolute", top: pos[first].top + 60, [ci % 2 ? "right" : "left"]: 8, fontSize: 120, lineHeight: 140, fontWeight: "900", fontFamily: hanziSerif, color: "rgba(229,38,43,0.07)" }}>
                  {NUMERALS[ci] ?? "章"}
                </Txt>
              );
            })}
            <Svg width={w} height={height} style={{ position: "absolute" }}>
              <Path d={d} stroke={dots} strokeWidth={10} strokeLinecap="round" strokeDasharray="1 20" fill="none" />
            </Svg>
            {items.map((it, i) => {
              const p = pos[i];
              if (it.kind === "sep")
                return (
                  <View key={`sep-${it.chapter}`} style={{ position: "absolute", top: p.top, left: EDGE, right: EDGE, height: SEP, flexDirection: "row", alignItems: "center", gap: 10 }}>
                    <View style={{ flex: 1, height: 2, backgroundColor: c.line }} />
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                      {it.locked ? <Icon ios="lock.fill" md="lock" size={12} color={c.muted} /> : null}
                      <Txt v="small" muted style={{ fontWeight: "800" }}>
                        {t("g_ch_title").replace("{n}", String(it.chapter))}
                      </Txt>
                    </View>
                    <View style={{ flex: 1, height: 2, backgroundColor: c.line }} />
                  </View>
                );
              const st = stateOf(it);
              const isCur = it.kind === "stage" && st === "current";
              return (
                <View key={it.kind === "chest" ? it.id : it.stage.id} style={{ position: "absolute", top: p.top + (ROW - 110) / 2, left: cx + p.x - 60, width: 120 }}>
                  {isCur ? (
                    <View style={{ position: "absolute", top: -12, alignSelf: "center", zIndex: 2, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: night.bg, borderWidth: dark ? 1 : 0, borderColor: night.line }}>
                      <Txt color="#fff" style={{ fontSize: 11, lineHeight: 14, fontWeight: "900", letterSpacing: 1, textTransform: "uppercase" }}>
                        {t("g_start")}
                      </Txt>
                    </View>
                  ) : null}
                  <Node item={it} state={st} stars={it.kind === "stage" ? (game.stars[it.stage.id] ?? 0) : 0} onPress={(shake) => press(it, shake)} />
                  {isCur ? (
                    <View style={{ position: "absolute", top: 9, [p.x > 0 ? "right" : "left"]: 112, width: 92, height: 92, borderRadius: 46, overflow: "hidden", backgroundColor: c.seal, borderWidth: 3, borderColor: c.card }}>
                      <Image source={MASCOT} style={{ width: 92, height: 92 }} contentFit="cover" contentPosition={{ top: "-4%", left: "50%" }} />
                    </View>
                  ) : null}
                </View>
              );
            })}
          </>
        ) : null}
      </View>

    </View>
  );
}
