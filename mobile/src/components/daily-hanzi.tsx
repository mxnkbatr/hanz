import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Speech from "expo-speech";
import { router } from "expo-router";
import { useEffect, useState } from "react";

import { AccessibilityInfo, Pressable, useColorScheme, View } from "react-native";
import Animated, { interpolate, useAnimatedStyle, useSharedValue, withSpring, ZoomIn } from "react-native-reanimated";
import Svg, { G, Line, Path } from "react-native-svg";

import { useGame } from "@/lib/game";
import { loadChar, type CharData } from "@/lib/strokes";
import { useI18n } from "@/lib/i18n";
import { dayNumber, meaningOf, wordFor, wordNumber } from "@/lib/words";
import { hanziSerif, night, shadow, useTheme } from "@/theme";
import { haptic, Icon, Tap, Txt } from "./ui";

export function speakChinese(text: string) {
  Speech.stop();
  Speech.speak(text, { language: "zh-CN", rate: 0.8 });
}

const XP_KEY = "hanz-daily-xp-day";
const DAILY_XP = 10;

/** A 田字格 practice square: frame plus dashed centre lines, the character on top. */
function PracticeBox({ ch, size }: { ch: string; size: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: 10, borderWidth: 1.5, borderColor: "rgba(255,255,255,0.6)", alignItems: "center", justifyContent: "center" }}>
      <Svg width={size} height={size} style={{ position: "absolute" }}>
        <Line x1={size / 2} y1={4} x2={size / 2} y2={size - 4} stroke="rgba(255,255,255,0.35)" strokeWidth={1} strokeDasharray="4 4" />
        <Line x1={4} y1={size / 2} x2={size - 4} y2={size / 2} stroke="rgba(255,255,255,0.35)" strokeWidth={1} strokeDasharray="4 4" />
      </Svg>
      <Txt style={{ fontSize: size * 0.68, lineHeight: size * 0.86, fontWeight: "900", fontFamily: hanziSerif, color: "#fff" }}>{ch}</Txt>
    </View>
  );
}

/**
 * «Өдрийн ханз»: the characters in practice squares on the red front; tap the card
 * (or «Хариу харах») to turn it over for pinyin, meaning, sound and +10 XP once a day.
 * «Зурж үзэх» opens the writing game on these characters.
 */
export function DailyHanzi() {
  const c = useTheme();
  const dark = useColorScheme() === "dark";
  const { t, lang } = useI18n();
  const game = useGame();
  const [word] = useState(() => wordFor());
  const [no] = useState(() => wordNumber());
  const flip = useSharedValue(0);
  const [back, setBack] = useState(false);
  const [claimed, setClaimed] = useState<boolean | null>(null);

  useEffect(() => {
    void AsyncStorage.getItem(XP_KEY).then((v) => setClaimed(v === String(dayNumber())));
  }, []);

  const turn = () => {
    const next = !back;
    setBack(next);
    flip.set(withSpring(next ? 1 : 0, { damping: 18, stiffness: 120, mass: 1, overshootClamping: true }));
    haptic.soft();
    if (next && word) {
      speakChinese(word.hanzi);
      if (claimed === false) {
        setClaimed(true);
        game.addXp(DAILY_XP);
        void AsyncStorage.setItem(XP_KEY, String(dayNumber()));
      }
    }
  };

  const front = useAnimatedStyle(() => ({
    transform: [{ perspective: 1000 }, { rotateY: `${interpolate(flip.value, [0, 1], [0, 180])}deg` }],
    opacity: flip.value < 0.5 ? 1 : 0,
  }));
  const rear = useAnimatedStyle(() => ({
    transform: [{ perspective: 1000 }, { rotateY: `${interpolate(flip.value, [0, 1], [-180, 0])}deg` }],
    opacity: flip.value >= 0.5 ? 1 : 0,
  }));

  if (!word) return null;
  const meaning = meaningOf(word, lang);
  const chars = [...word.hanzi];
  const box = chars.length > 2 ? 64 : chars.length === 2 ? 84 : 100;
  const level = word.level.replace(/\D/g, "");
  const face = { position: "absolute", inset: 0, borderRadius: 28, overflow: "hidden", backfaceVisibility: "hidden", padding: 18 } as const;

  return (
    <View style={{ paddingHorizontal: 16 }}>
      <View style={[{ height: 230 }, shadow(c.seal, 14, 30, 0.22)]}>
        {/* Front: the characters to recognise. The card itself turns over; its buttons sit on top. */}
        <Animated.View style={[face, { backgroundColor: c.seal, justifyContent: "space-between" }, front]} pointerEvents={back ? "none" : "auto"}>
          <Pressable onPress={turn} accessibilityRole="button" accessibilityLabel={t("h_reveal")} style={{ position: "absolute", inset: 0 }} />
          <View style={{ flexDirection: "row", gap: 12 }} pointerEvents="none">
            <View style={{ flex: 1, gap: 6, paddingTop: 2 }}>
              <Txt style={{ fontSize: 11, lineHeight: 14, fontWeight: "900", letterSpacing: 1.2 }} color="rgba(255,255,255,0.8)">
                HSK {level} · №{no}
              </Txt>
              <Txt v="h3" color="#fff" style={{ fontSize: 18, lineHeight: 23 }}>
                {t("a_daily_q")}
              </Txt>
            </View>
            <View style={{ flexDirection: "row", gap: 8 }}>
              {chars.map((ch, i) => (
                <PracticeBox key={i} ch={ch} size={box} />
              ))}
            </View>
          </View>
          <View style={{ flexDirection: "row", gap: 10 }}>
            <Tap
              onPress={() => router.push({ pathname: "/game/write", params: { chars: word.hanzi, pinyin: word.pinyin, meaning } })}
              scaleTo={0.97}
              accessibilityRole="button"
              style={{ flex: 1, height: 48, borderRadius: 16, backgroundColor: "rgba(255,255,255,0.18)", flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 }}
            >
              <Icon ios="pencil" md="edit" size={16} color="#fff" />
              <Txt v="h3" color="#fff" style={{ fontSize: 15 }}>
                {t("h_draw")}
              </Txt>
            </Tap>
            <Tap onPress={turn} hapticOff scaleTo={0.97} accessibilityRole="button" style={{ flex: 1, height: 48, borderRadius: 16, backgroundColor: "#fff", alignItems: "center", justifyContent: "center" }}>
              <Txt v="h3" color={c.seal} style={{ fontSize: 15 }}>
                {t("h_reveal")}
              </Txt>
            </Tap>
          </View>
        </Animated.View>

        {/* Back: pinyin, meaning, sound */}
        <Animated.View style={[face, { backgroundColor: dark ? night.bg : c.card, borderWidth: 1, borderColor: dark ? night.line : c.line, justifyContent: "space-between" }, rear]} pointerEvents={back ? "auto" : "none"}>
          <Pressable onPress={turn} accessibilityRole="button" accessibilityLabel={t("a_daily_q")} style={{ position: "absolute", inset: 0 }} />
          <View style={{ flexDirection: "row", alignItems: "center", gap: 16 }} pointerEvents="none">
            <StrokeWord chars={chars} play={back} size={chars.length > 2 ? 50 : 66} color={dark ? "#fff" : c.ink} />
            <View style={{ flex: 1, gap: 4 }}>
              <Txt color={dark ? night.redHi : c.seal} style={{ fontSize: 24, lineHeight: 30, fontWeight: "800" }}>
                {word.pinyin}
              </Txt>
              <Txt v="body" color={dark ? night.ink : c.inkSoft} numberOfLines={3}>
                {meaning}
              </Txt>
            </View>
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <Tap
              onPress={() => speakChinese(word.hanzi)}
              scaleTo={0.95}
              accessibilityRole="button"
              accessibilityLabel={t("h_listen")}
              style={{ flex: 1, height: 48, borderRadius: 16, backgroundColor: night.red, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 }}
            >
              <Icon ios="speaker.wave.2" md="volume_up" size={18} color="#fff" />
              <Txt v="h3" color="#fff" style={{ fontSize: 15 }}>
                {t("h_listen")}
              </Txt>
            </Tap>
            {claimed ? (
              <Animated.View entering={ZoomIn.springify().damping(10)} style={{ height: 48, paddingHorizontal: 16, borderRadius: 16, backgroundColor: "rgba(245,158,11,0.16)", flexDirection: "row", alignItems: "center", gap: 6 }}>
                <Icon ios="bolt" md="bolt" size={15} color="#F59E0B" />
                <Txt v="h3" color="#F59E0B" style={{ fontSize: 15 }}>
                  +{DAILY_XP} XP
                </Txt>
              </Animated.View>
            ) : null}
          </View>
        </Animated.View>
      </View>
    </View>
  );
}

/**
 * The word drawn stroke by stroke (stroke data as in the writing game) each time the
 * card turns to its back; until the data is in, or with Reduce Motion, plain text.
 */
function StrokeWord({ chars, play, size, color }: { chars: string[]; play: boolean; size: number; color: string }) {
  const c = useTheme();
  const [data, setData] = useState<(CharData | null)[] | null>(null);
  const [shown, setShown] = useState(0);
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setReduce);
    let live = true;
    void Promise.all(chars.map((ch) => loadChar(ch).catch(() => null))).then((d) => live && setData(d));
    return () => {
      live = false;
    };
  }, [chars.join("")]); // eslint-disable-line react-hooks/exhaustive-deps

  const total = data?.reduce((a, d) => a + (d?.strokes.length ?? 0), 0) ?? 0;
  useEffect(() => {
    if (!play || !total || reduce) return;
    let i = 0;
    let id: ReturnType<typeof setInterval> | undefined;
    const tick = () => {
      setShown(i);
      i += 1;
      if (i > total && id) clearInterval(id);
    };
    const first = setTimeout(tick, 0);
    id = setInterval(tick, 180);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [play, total, reduce]);

  if (!data || data.some((d) => !d)) {
    return (
      <Txt style={{ fontSize: size * 0.97, lineHeight: size * 1.18, fontWeight: "900", fontFamily: hanziSerif }} color={color}>
        {chars.join("")}
      </Txt>
    );
  }
  const drawn = reduce ? total : shown;
  // Where each character's strokes start in the running count.
  const starts = data.map((_, k) => data.slice(0, k).reduce((a, d) => a + (d?.strokes.length ?? 0), 0));
  return (
    <View style={{ flexDirection: "row" }} accessibilityLabel={chars.join("")}>
      {data.map((d, k) => {
        const start = starts[k];
        return (
          <Svg key={k} width={size} height={size} viewBox="0 0 1024 1024">
            <G transform="translate(0, 900) scale(1, -1)">
              {d!.strokes.map((p, i) => {
                const n = start + i;
                // Drawn strokes in ink; the one just drawn in seal red.
                return n < drawn ? <Path key={i} d={p} fill={n === drawn - 1 && drawn < total ? c.seal : color} /> : <Path key={i} d={p} fill={color} opacity={0.08} />;
              })}
            </G>
          </Svg>
        );
      })}
    </View>
  );
}
