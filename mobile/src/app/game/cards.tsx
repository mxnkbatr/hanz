import { router } from "expo-router";
import { useState } from "react";
import { useWindowDimensions, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  FadeIn,
  FadeInDown,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
  ZoomIn,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { speakChinese } from "@/components/daily-hanzi";
import { Confetti, GameTopBar } from "@/components/game-ui";
import { StampBurst } from "@/components/stamp";
import { Button, haptic, Icon, Tap, Txt } from "@/components/ui";
import { useCards } from "@/lib/cards";
import { useGame } from "@/lib/game";
import { useI18n } from "@/lib/i18n";
import type { Word } from "@/lib/vocab";
import { radius, shadow, space, useTheme } from "@/theme";

const SWIPE = 110;

/** The top card: tap to turn it over, fling right if you knew it, left if not. */
function SwipeCard({ word, width, onGrade }: { word: Word; width: number; onGrade: (ok: boolean) => void }) {
  const c = useTheme();
  const { t, lang } = useI18n();
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const flip = useSharedValue(0);
  const [back, setBack] = useState(false);

  const turn = () => {
    const next = !back;
    setBack(next);
    flip.set(withSpring(next ? 1 : 0, { damping: 15, stiffness: 120 }));
    haptic.soft();
    if (next) speakChinese(word.hanzi);
  };

  const fling = (ok: boolean) => {
    x.set(withTiming((ok ? 1 : -1) * width * 1.4, { duration: 260 }, (done) => {
      if (done) runOnJS(onGrade)(ok);
    }));
  };

  const pan = Gesture.Pan()
    .onUpdate((e) => {
      x.value = e.translationX;
      y.value = e.translationY * 0.3;
    })
    .onEnd((e) => {
      if (Math.abs(e.translationX) > SWIPE || Math.abs(e.velocityX) > 900) {
        const ok = e.translationX > 0;
        x.value = withTiming((ok ? 1 : -1) * width * 1.4, { duration: 220 }, (done) => {
          if (done) runOnJS(onGrade)(ok);
        });
      } else {
        x.value = withSpring(0, { damping: 14 });
        y.value = withSpring(0, { damping: 14 });
      }
    });
  const tap = Gesture.Tap().onEnd(() => runOnJS(turn)());

  const card = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }, { translateY: y.value }, { rotate: `${x.value / 18}deg` }],
  }));
  const yes = useAnimatedStyle(() => ({ opacity: interpolate(x.value, [20, SWIPE], [0, 1], "clamp") }));
  const no = useAnimatedStyle(() => ({ opacity: interpolate(x.value, [-SWIPE, -20], [1, 0], "clamp") }));
  const front = useAnimatedStyle(() => ({
    transform: [{ perspective: 1000 }, { rotateY: `${interpolate(flip.value, [0, 1], [0, 180])}deg` }],
    opacity: flip.value < 0.5 ? 1 : 0,
  }));
  const rear = useAnimatedStyle(() => ({
    transform: [{ perspective: 1000 }, { rotateY: `${interpolate(flip.value, [0, 1], [-180, 0])}deg` }],
    opacity: flip.value >= 0.5 ? 1 : 0,
  }));

  const face = { position: "absolute", inset: 0, borderRadius: radius.xl, alignItems: "center", justifyContent: "center", padding: space.xl, backfaceVisibility: "hidden" } as const;
  const big = word.hanzi.length > 2 ? 64 : word.hanzi.length > 1 ? 84 : 120;

  return (
    <>
      <GestureDetector gesture={Gesture.Exclusive(pan, tap)}>
        <Animated.View style={[{ width, height: width * 1.25 }, card]}>
          <Animated.View style={[face, { backgroundColor: c.card, borderWidth: 1, borderColor: c.line }, shadow("#000", 14, 30, 0.12), front]}>
            <Txt style={{ position: "absolute", top: space.lg, left: space.lg }} v="label" color={c.seal}>
              HSK 1
            </Txt>
            <Txt style={{ fontSize: big, lineHeight: big * 1.2, fontWeight: "900" }}>{word.hanzi}</Txt>
            <View style={{ position: "absolute", bottom: space.lg, flexDirection: "row", alignItems: "center", gap: 6 }}>
              <Icon ios="hand.tap" md="touch_app" size={14} color={c.muted} />
              <Txt v="caption" muted>
                {t("c_tap")}
              </Txt>
            </View>
          </Animated.View>
          <Animated.View style={[face, { backgroundColor: c.seal }, shadow(c.seal, 14, 30, 0.3), rear]}>
            <Txt style={{ position: "absolute", right: -10, bottom: -30, fontSize: 200, lineHeight: 230, fontWeight: "900", color: "rgba(255,255,255,0.12)" }}>{word.hanzi.slice(0, 1)}</Txt>
            <Txt style={{ fontSize: big * 0.6, lineHeight: big * 0.75, fontWeight: "900", color: "#fff" }}>{word.hanzi}</Txt>
            <Txt v="title" color="#fff" style={{ fontStyle: "italic", marginTop: space.sm }}>
              {word.pinyin}
            </Txt>
            <View style={{ height: 2, width: 40, backgroundColor: "rgba(255,255,255,0.5)", marginVertical: space.lg, borderRadius: 1 }} />
            <Txt v="h2" color="#fff" style={{ textAlign: "center" }}>
              {lang === "mn" ? word.mn : word.en}
            </Txt>
          </Animated.View>
          {/* Swipe stamps */}
          <Animated.View style={[{ position: "absolute", top: 28, left: 22, paddingHorizontal: 14, paddingVertical: 6, borderRadius: 10, borderWidth: 3, borderColor: c.success, transform: [{ rotate: "-12deg" }] }, yes]}>
            <Txt v="h2" color={c.success}>
              {t("c_knew")}
            </Txt>
          </Animated.View>
          <Animated.View style={[{ position: "absolute", top: 28, right: 22, paddingHorizontal: 14, paddingVertical: 6, borderRadius: 10, borderWidth: 3, borderColor: c.seal, transform: [{ rotate: "12deg" }] }, no]}>
            <Txt v="h2" color={c.seal}>
              {t("c_forgot")}
            </Txt>
          </Animated.View>
        </Animated.View>
      </GestureDetector>

      {/* Buttons do the same as swiping */}
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: space.xl, marginTop: space.xl }}>
        <Tap onPress={() => fling(false)} style={[{ width: 64, height: 64, borderRadius: 32, backgroundColor: c.card, alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: c.seal }, shadow("#000", 6, 14, 0.08)]}>
          <Icon ios="xmark" md="close" size={26} color={c.seal} weight="bold" />
        </Tap>
        <Tap onPress={turn} style={{ width: 50, height: 50, borderRadius: 25, backgroundColor: c.cardAlt, alignItems: "center", justifyContent: "center" }}>
          <Icon ios="arrow.triangle.2.circlepath" md="sync" size={20} color={c.inkSoft} />
        </Tap>
        <Tap onPress={() => fling(true)} style={[{ width: 64, height: 64, borderRadius: 32, backgroundColor: c.success, alignItems: "center", justifyContent: "center" }, shadow(c.success, 8, 16, 0.3)]}>
          <Icon ios="checkmark" md="check" size={26} color="#fff" weight="bold" />
        </Tap>
      </View>
    </>
  );
}

/** Daily review: today's due words plus a few new ones; forgotten ones come back at the end. */
export default function Flashcards() {
  const c = useTheme();
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const cards = useCards();
  const game = useGame();
  const [queue, setQueue] = useState<Word[]>(() => cards.today());
  const [startCount] = useState(() => queue.length);
  const [known, setKnown] = useState(0);
  const [missed, setMissed] = useState(0);
  const [xp, setXp] = useState<number | null>(null);

  const cardW = Math.min(width - space.xl * 2, 330);
  const close = () => router.dismissTo("/play");
  const current = queue[0];

  const grade = (ok: boolean) => {
    if (!current) return;
    cards.grade(current.id, ok);
    if (ok) {
      haptic.success();
      setKnown(known + 1);
    } else {
      haptic.error();
      setMissed(missed + 1);
    }
    // A forgotten word goes to the back of today's pile.
    const rest = queue.slice(1);
    const next = ok ? rest : [...rest, current];
    setQueue(next);
    if (next.length === 0) {
      const earned = (known + (ok ? 1 : 0)) * 3 + 10;
      game.addXp(earned);
      setXp(earned);
    }
  };

  const done = queue.length === 0;

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top + space.sm, paddingBottom: insets.bottom + space.lg }}>
      {done && xp ? <Confetti count={50} /> : null}
      {done && xp ? <StampBurst fire={1} glyph="棒" size={140} hold={1000} caption={`+${xp} XP`} /> : <StampBurst fire={known} glyph="记" size={88} hold={120} />}
      <GameTopBar onClose={close}>
        <View style={{ flex: 1, gap: 6 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <Icon ios="rectangle.stack.fill" md="style" size={15} color="#0EA5A4" />
            <Txt v="h3">{t("c_title")}</Txt>
          </View>
          <View style={{ height: 8, borderRadius: 4, backgroundColor: c.cardAlt, overflow: "hidden" }}>
            <View style={{ height: "100%", borderRadius: 4, backgroundColor: "#0EA5A4", width: `${startCount ? (known / startCount) * 100 : 100}%` }} />
          </View>
        </View>
        <View style={{ flexDirection: "row", gap: 10 }}>
          <Txt v="small" color={c.success} style={{ fontWeight: "800" }}>
            ✓ {known}
          </Txt>
          <Txt v="small" color={c.seal} style={{ fontWeight: "800" }}>
            ✕ {missed}
          </Txt>
        </View>
      </GameTopBar>

      {done ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: space.lg, paddingHorizontal: space.xl }}>
          <Animated.View entering={ZoomIn.springify().damping(9)} style={{ width: 120, height: 120, borderRadius: 34, backgroundColor: "#0EA5A4", alignItems: "center", justifyContent: "center", transform: [{ rotate: "-6deg" }] }}>
            <Icon ios="checkmark" md="check" size={56} color="#fff" weight="bold" />
          </Animated.View>
          <Animated.View entering={FadeIn.delay(150)} style={{ alignItems: "center", gap: 6 }}>
            <Txt v="title" style={{ textAlign: "center" }}>
              {startCount ? t("c_done") : t("c_empty")}
            </Txt>
            <Txt v="body" muted style={{ textAlign: "center" }}>
              {t("c_tomorrow").replace("{n}", String(cards.tomorrowCount()))}
            </Txt>
          </Animated.View>
          {xp ? (
            <Animated.View entering={FadeInDown.delay(400)}>
              <Txt v="h2" color="#F08C00">
                +{xp} XP
              </Txt>
            </Animated.View>
          ) : null}
          <Button title={t("g_to_map")} onPress={close} style={{ alignSelf: "stretch", marginTop: space.lg }} />
        </View>
      ) : (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <View style={{ width: cardW, height: cardW * 1.25 }}>
            {/* Next card peeks from behind */}
            {queue[1] ? (
              <View style={{ position: "absolute", inset: 0, transform: [{ scale: 0.94 }, { translateY: 18 }], borderRadius: radius.xl, backgroundColor: c.cardAlt, borderWidth: 1, borderColor: c.line }} />
            ) : null}
            <SwipeCard key={`${current.id}-${queue.length}`} word={current} width={cardW} onGrade={grade} />
          </View>
          <Txt v="caption" muted style={{ marginTop: space.xxl + 64 }}>
            {t("c_left").replace("{n}", String(queue.length))}
          </Txt>
        </View>
      )}
    </View>
  );
}
