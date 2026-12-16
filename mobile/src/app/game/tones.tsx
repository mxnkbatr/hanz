// Tone check 🎤: hear a word, say it aloud, and see the pitch of your voice
// drawn over the shape each tone should have. Ханз (the mascot) says how it went.
import * as Speech from "expo-speech";
import { Image } from "expo-image";
import { router } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { useWindowDimensions, View } from "react-native";
import Animated, { FadeIn, FadeInDown, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withSpring, withTiming, ZoomIn } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { speakChinese } from "@/components/daily-hanzi";
import { Confetti, GameTopBar } from "@/components/game-ui";
import { PitchChart } from "@/components/pitch-chart";
import { StampBurst } from "@/components/stamp";
import { Button, haptic, Icon, Tap, Txt } from "@/components/ui";
import { useGame } from "@/lib/game";
import { useI18n } from "@/lib/i18n";
import { useMic } from "@/lib/mic";
import { liveCurve, PitchTracker, readTones, spokenTones, TONE_COLORS, tonesOf, type Frame, type Tone, type ToneResult } from "@/lib/tone";
import { HSK1_WORDS, type Word } from "@/lib/vocab";
import { radius, shadow, space, useTheme } from "@/theme";

const MASCOT = require("@/assets/images/mascot-hero.png");
const ROUND = 5;
/** Stop by itself after this much silence once the voice has started (frames of 10 ms). */
const SILENCE_STOP = 70;
const MAX_FRAMES = 400;
const TIPS = { 1: "t_tip1", 2: "t_tip2", 3: "t_tip3", 4: "t_tip4", 5: "t_tip1" } as const;

function pickWords(): Word[] {
  const pool = HSK1_WORDS.filter((w) => [...w.hanzi].length <= 2);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, ROUND);
}

type Phase = "idle" | "listen" | "result" | "done";
type Mood = "hi" | "happy" | "close" | "sad";

export default function ToneCheck() {
  const c = useTheme();
  const { t, lang } = useI18n();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const game = useGame();

  const [words, setWords] = useState(pickWords);
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("idle");
  const [live, setLive] = useState<(number | null)[]>([]);
  const [result, setResult] = useState<ToneResult | null>(null);
  const [say, setSay] = useState<{ text: string; mood: Mood; id: number }>({ text: t("t_hint"), mood: "hi", id: 0 });
  const [stamps, setStamps] = useState(0);
  const [best, setBest] = useState<number[]>([]);
  const [xp, setXp] = useState(0);

  const word = words[index];
  const expected = word ? spokenTones(word.hanzi, tonesOf(word.hanzi, word.pinyin)) : [];

  const tracker = useRef(new PitchTracker());
  const frames = useRef<Frame[]>([]);
  const firstVoice = useRef(-1);
  const lastVoice = useRef(-1);
  const listening = useRef(false);
  const finishRef = useRef<() => void>(() => {});

  const onSamples = useCallback((data: Float32Array, rate: number) => {
    if (!listening.current) return;
    const got = tracker.current.push(data, rate);
    if (!got.length) return;
    const all = frames.current;
    for (const f of got) {
      all.push(f);
      if (f.hz && f.rms > 0.01) {
        if (firstVoice.current < 0) firstVoice.current = all.length;
        lastVoice.current = all.length;
      }
    }
    setLive(liveCurve(all));
    const n = all.length;
    if ((firstVoice.current >= 0 && n - lastVoice.current > SILENCE_STOP) || n > MAX_FRAMES) finishRef.current();
  }, []);
  const mic = useMic(onSamples);

  const tell = (text: string, mood: Mood) => setSay((s) => ({ text, mood, id: s.id + 1 }));

  const finish = () => {
    if (!listening.current) return;
    listening.current = false;
    mic.stop();
    const r = firstVoice.current >= 0 ? readTones(frames.current, expected) : null;
    if (!r) {
      haptic.error();
      setPhase("idle");
      tell(t("t_quiet"), "sad");
      return;
    }
    setResult(r);
    setPhase("result");
    setBest((b) => {
      const next = [...b];
      next[index] = Math.max(next[index] ?? 0, r.okCount / r.syllables.length);
      return next;
    });
    const wrong = r.syllables.find((s) => !s.ok);
    const tip = wrong ? t(TIPS[wrong.expected]) : "";
    if (r.allOk) {
      setStamps((n) => n + 1);
      tell(t("t_perfect"), "happy");
    } else if (r.okCount > 0) {
      haptic.soft();
      tell(t("t_close").replace("{n}", String(r.okCount)).replace("{m}", String(r.syllables.length)).replace("{tip}", tip), "close");
    } else {
      haptic.error();
      tell(t("t_miss").replace("{tip}", tip), "sad");
    }
  };
  useEffect(() => {
    finishRef.current = finish;
  });

  const startListening = async () => {
    Speech.stop();
    tracker.current = new PitchTracker();
    frames.current = [];
    firstVoice.current = -1;
    lastVoice.current = -1;
    setLive([]);
    setResult(null);
    listening.current = true;
    setPhase("listen");
    haptic.tap();
    const s = await mic.start();
    if (s !== "ok") {
      listening.current = false;
      setPhase("idle");
      tell(t(s === "denied" ? "t_denied" : "t_error"), "sad");
    }
  };

  const onMic = () => (phase === "listen" ? finish() : void startListening());

  // Each new word is said once by itself.
  useEffect(() => {
    if (word && phase === "idle" && !result) speakChinese(word.hanzi);
    // Only when the word changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, words]);

  const next = () => {
    mic.stop();
    listening.current = false;
    if (index + 1 >= words.length) {
      const perfect = best.filter((b) => b === 1).length;
      const earned = 10 + perfect * 10 + Math.round(best.reduce((a, b) => a + b, 0) * 5);
      game.addXp(earned);
      setXp(earned);
      setPhase("done");
      return;
    }
    setIndex(index + 1);
    setResult(null);
    setLive([]);
    setPhase("idle");
    tell(t("t_hint"), "hi");
  };

  const restart = () => {
    setWords(pickWords());
    setIndex(0);
    setBest([]);
    setResult(null);
    setLive([]);
    setXp(0);
    setPhase("idle");
    tell(t("t_hint"), "hi");
  };

  const close = () => {
    mic.stop();
    listening.current = false;
    Speech.stop();
    router.dismissTo("/play");
  };

  if (phase === "done") {
    const perfect = best.filter((b) => b === 1).length;
    return (
      <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top + space.xl, paddingBottom: insets.bottom + space.lg, paddingHorizontal: space.xl }}>
        <Confetti />
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: space.lg }}>
          <Animated.View entering={ZoomIn.springify().damping(10)} style={{ width: 150, height: 150, borderRadius: 75, overflow: "hidden", backgroundColor: c.sealSoft }}>
            <Image source={MASCOT} style={{ width: 150, height: 150 }} contentFit="cover" contentPosition={{ top: "0%", left: "50%" }} />
          </Animated.View>
          <Txt v="title" style={{ textAlign: "center" }}>
            {t("t_done")}
          </Txt>
          <Txt v="h3" muted>
            {t("t_score").replace("{n}", String(perfect)).replace("{m}", String(words.length))}
          </Txt>
          <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap", justifyContent: "center" }}>
            {words.map((w, i) => (
              <View key={w.id} style={{ paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.pill, backgroundColor: (best[i] ?? 0) === 1 ? c.success : (best[i] ?? 0) > 0 ? "#F08C00" : c.cardAlt }}>
                <Txt v="h3" color={(best[i] ?? 0) > 0 ? "#fff" : c.muted}>
                  {w.hanzi}
                </Txt>
              </View>
            ))}
          </View>
        </View>
        <Animated.View entering={FadeInDown.delay(600)} style={{ gap: space.sm }}>
          <Button title={t("g_retry")} onPress={restart} />
          <Button tone="ghost" title={t("g_to_map")} onPress={close} />
        </Animated.View>
        <StampBurst fire={1} glyph="声" size={150} hold={1100} caption={`+${xp} XP`} />
      </View>
    );
  }

  if (!word) return null;
  const chars = [...word.hanzi];
  const meaning = lang === "mn" ? word.mn : word.en;
  const chartW = Math.min(width - space.xl * 2, 420);

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top + space.sm, paddingBottom: insets.bottom + space.lg }}>
      <GameTopBar onClose={close}>
        <View style={{ flex: 1, gap: 6 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <Icon ios="waveform" md="graphic_eq" size={16} color={c.seal} />
            <Txt v="h3">{t("t_title")}</Txt>
          </View>
          <View style={{ flexDirection: "row", gap: 4 }}>
            {words.map((w, i) => (
              <View key={w.id} style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: i < index ? ((best[i] ?? 0) === 1 ? c.success : "#F08C00") : i === index ? c.seal : c.cardAlt }} />
            ))}
          </View>
        </View>
      </GameTopBar>

      <View style={{ flex: 1, paddingHorizontal: space.xl, gap: space.md, justifyContent: "center" }}>
        {/* The word: each character in its tone colour, with the tone heard underneath after a try. */}
        <Animated.View key={word.id} entering={FadeIn} style={[{ borderRadius: radius.xl, backgroundColor: c.card, padding: space.lg, alignItems: "center", gap: space.sm }, shadow("#000", 8, 24, 0.08)]}>
          <View style={{ flexDirection: "row", gap: space.md }}>
            {chars.map((ch, i) => {
              const exp = expected[i];
              const s = result?.syllables[i];
              return (
                <View key={i} style={{ alignItems: "center", gap: 4 }}>
                  <Txt style={{ fontSize: chars.length > 1 ? 64 : 84, lineHeight: chars.length > 1 ? 76 : 98, fontWeight: "800", color: TONE_COLORS[exp] }}>{ch}</Txt>
                  <ToneChip tone={exp} label={t("t_should")} />
                  {s ? (
                    <Animated.View entering={ZoomIn.delay(120 * i).springify()}>
                      <ToneChip tone={s.heard} label={t("t_heard")} ok={s.ok} />
                    </Animated.View>
                  ) : null}
                </View>
              );
            })}
          </View>
          <Txt v="h2" color={c.seal}>
            {word.pinyin}
          </Txt>
          <Txt muted>{meaning}</Txt>
          <Tap onPress={() => speakChinese(word.hanzi)} hitSlop={8} style={{ position: "absolute", right: 12, top: 12, width: 40, height: 40, borderRadius: 20, backgroundColor: c.sealSoft, alignItems: "center", justifyContent: "center" }}>
            <Icon ios="speaker.wave.2.fill" md="volume_up" size={18} color={c.seal} />
          </Tap>
        </Animated.View>

        {/* Pitch of the voice over the shape each tone should have. */}
        <View style={{ alignItems: "center", borderRadius: radius.lg, backgroundColor: c.card, paddingVertical: 4 }}>
          <PitchChart width={chartW - 8} height={130} expected={expected} live={phase === "listen" ? live : undefined} result={phase === "result" ? result : null} />
        </View>

        <Mascot text={say.text} mood={say.mood} id={say.id} />
      </View>

      <View style={{ alignItems: "center", gap: space.sm, paddingHorizontal: space.xl }}>
        {phase === "result" ? (
          <View style={{ flexDirection: "row", gap: space.sm, alignSelf: "stretch" }}>
            <Button style={{ flex: 1 }} tone="ghost" title={t("t_again")} onPress={() => void startListening()} />
            <Button style={{ flex: 1 }} title={index + 1 >= words.length ? t("t_finish") : t("t_next")} onPress={next} />
          </View>
        ) : (
          <>
            <MicButton listening={phase === "listen"} onPress={onMic} />
            <Txt v="caption" muted>
              {phase === "listen" ? t("t_listening") : t("t_tap")}
            </Txt>
          </>
        )}
      </View>

      <StampBurst fire={stamps} glyph="对" size={110} hold={500} />
    </View>
  );
}

function ToneChip({ tone, label, ok }: { tone: Tone | null; label: string; ok?: boolean }) {
  const c = useTheme();
  const { t } = useI18n();
  const color = tone ? TONE_COLORS[tone] : c.muted;
  const text = tone === 5 ? t("t_neutral") : tone ? t("t_tone").replace("{n}", String(tone)) : "?";
  return (
    <View accessibilityLabel={`${label}: ${text}`} style={{ flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.pill, backgroundColor: ok === undefined ? `${color}1F` : color }}>
      {ok !== undefined ? <Icon ios={ok ? "checkmark" : "xmark"} md={ok ? "check" : "close"} size={11} weight="bold" color="#fff" /> : null}
      <Txt v="caption" color={ok === undefined ? color : "#fff"} style={{ fontWeight: "800" }}>
        {text}
      </Txt>
    </View>
  );
}

/** Ханз with a speech bubble; hops when happy, droops when it went wrong. */
function Mascot({ text, mood, id }: { text: string; mood: Mood; id: number }) {
  const c = useTheme();
  const hop = useSharedValue(0);
  useEffect(() => {
    if (mood === "happy") hop.set(withSequence(withTiming(-16, { duration: 140 }), withSpring(0, { damping: 5 }), withTiming(-10, { duration: 120 }), withSpring(0, { damping: 6 })));
    else if (mood === "sad") hop.set(withSequence(withTiming(6, { duration: 160 }), withSpring(0, { damping: 8 })));
    else if (mood === "close") hop.set(withSequence(withTiming(-6, { duration: 120 }), withSpring(0, { damping: 8 })));
  }, [id, mood, hop]);
  const anim = useAnimatedStyle(() => ({ transform: [{ translateY: hop.value }, { rotate: `${hop.value * -0.6}deg` }] }));
  const ring = mood === "happy" ? c.success : mood === "close" ? "#F08C00" : mood === "sad" ? c.seal : c.line;
  return (
    <View style={{ flexDirection: "row", alignItems: "flex-end", gap: space.sm }}>
      <Animated.View style={[{ width: 64, height: 64, borderRadius: 32, overflow: "hidden", backgroundColor: c.sealSoft, borderWidth: 3, borderColor: ring }, anim]}>
        <Image source={MASCOT} style={{ width: 58, height: 58 }} contentFit="cover" contentPosition={{ top: "-4%", left: "50%" }} />
      </Animated.View>
      <Animated.View key={id} entering={ZoomIn.springify().damping(14)} style={{ flex: 1, padding: space.md, borderRadius: radius.lg, borderBottomLeftRadius: 4, backgroundColor: c.card }}>
        <Txt v="small" style={{ fontWeight: "600" }}>
          {text}
        </Txt>
      </Animated.View>
    </View>
  );
}

function MicButton({ listening, onPress }: { listening: boolean; onPress: () => void }) {
  const c = useTheme();
  const pulse = useSharedValue(1);
  useEffect(() => {
    pulse.set(listening ? withRepeat(withSequence(withTiming(1.35, { duration: 650 }), withTiming(1, { duration: 650 })), -1) : withTiming(1));
  }, [listening, pulse]);
  const ring = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }], opacity: listening ? 1.6 - pulse.value : 0 }));
  return (
    <View style={{ width: 96, height: 96, alignItems: "center", justifyContent: "center" }}>
      <Animated.View style={[{ position: "absolute", width: 96, height: 96, borderRadius: 48, backgroundColor: c.seal }, ring]} />
      <Tap hapticOff onPress={onPress} scaleTo={0.9} style={[{ width: 84, height: 84, borderRadius: 42, backgroundColor: c.seal, alignItems: "center", justifyContent: "center", borderBottomWidth: 5, borderBottomColor: c.sealDeep }, shadow(c.seal, 10, 22, 0.35)]}>
        <Icon ios={listening ? "stop.fill" : "mic.fill"} md={listening ? "stop" : "mic"} size={34} color="#fff" />
      </Tap>
    </View>
  );
}
