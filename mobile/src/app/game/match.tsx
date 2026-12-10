import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { useWindowDimensions, View } from "react-native";
import Animated, { FadeIn, FadeInDown, interpolate, useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming, ZoomIn } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { speakChinese } from "@/components/daily-hanzi";
import { Confetti, GameTopBar, StarRow } from "@/components/game-ui";
import { StampBurst } from "@/components/stamp";
import { Button, haptic, Icon, Tap, Txt } from "@/components/ui";
import { useGame, wordPairs } from "@/lib/game";
import { useI18n } from "@/lib/i18n";
import { radius, space, useTheme } from "@/theme";
import { shuffleIndices } from "@/shared";

const PAIRS = 6;

type Card = { key: string; pair: string; face: string; sub?: string; kind: "hanzi" | "meaning" };

function deal(lang: "mn" | "en"): Card[] {
  const all = wordPairs(lang);
  const pick = shuffleIndices(all.length).slice(0, PAIRS).map((i) => all[i]);
  const cards: Card[] = pick.flatMap((w) => [
    { key: `${w.id}-h`, pair: w.id, face: w.hanzi, sub: w.pinyin, kind: "hanzi" as const },
    { key: `${w.id}-m`, pair: w.id, face: w.meaning, kind: "meaning" as const },
  ]);
  return shuffleIndices(cards.length).map((i) => cards[i]);
}

function FlipCard({ card, open, matched, wrong, size, onPress }: { card: Card; open: boolean; matched: boolean; wrong: boolean; size: number; onPress: () => void }) {
  const c = useTheme();
  const flip = useSharedValue(0);
  const shake = useSharedValue(0);
  useEffect(() => {
    flip.set(withSpring(open || matched ? 1 : 0, { damping: 14, stiffness: 160 }));
  }, [open, matched, flip]);
  useEffect(() => {
    if (wrong) shake.set(withSequence(withTiming(-8, { duration: 50 }), withTiming(8, { duration: 50 }), withSpring(0)));
  }, [wrong, shake]);
  const back = useAnimatedStyle(() => ({
    transform: [{ perspective: 800 }, { rotateY: `${interpolate(flip.value, [0, 1], [0, 180])}deg` }],
    opacity: flip.value < 0.5 ? 1 : 0,
  }));
  const front = useAnimatedStyle(() => ({
    transform: [{ perspective: 800 }, { rotateY: `${interpolate(flip.value, [0, 1], [-180, 0])}deg` }, { translateX: shake.value }],
    opacity: flip.value >= 0.5 ? 1 : 0,
  }));
  const face = { position: "absolute", inset: 0, borderRadius: radius.md, alignItems: "center", justifyContent: "center", backfaceVisibility: "hidden", padding: 6 } as const;
  const isHanzi = card.kind === "hanzi";
  return (
    <Tap onPress={onPress} hapticOff disabled={open || matched} scaleTo={0.94} style={{ width: size, height: size * 1.18 }}>
      <Animated.View style={[face, { backgroundColor: c.seal, borderBottomWidth: 5, borderBottomColor: c.sealDeep }, back]}>
        <Txt style={{ fontSize: size * 0.42, lineHeight: size * 0.5, fontWeight: "900", color: "rgba(255,255,255,0.9)" }}>汉</Txt>
      </Animated.View>
      <Animated.View
        style={[
          face,
          { backgroundColor: matched ? c.success : c.card, borderWidth: matched ? 0 : 2, borderColor: wrong ? c.seal : isHanzi ? c.ink : c.line },
          front,
        ]}
      >
        <Txt
          numberOfLines={3}
          adjustsFontSizeToFit
          style={{ textAlign: "center", fontWeight: isHanzi ? "900" : "700", fontSize: isHanzi ? (card.face.length > 2 ? size * 0.26 : size * 0.36) : 14, lineHeight: isHanzi ? (card.face.length > 2 ? size * 0.32 : size * 0.44) : 17, color: matched ? "#fff" : c.ink }}
        >
          {card.face}
        </Txt>
        {isHanzi && card.sub ? (
          <Txt v="caption" color={matched ? "rgba(255,255,255,0.85)" : c.muted} numberOfLines={1} style={{ fontStyle: "italic" }}>
            {card.sub}
          </Txt>
        ) : null}
      </Animated.View>
    </Tap>
  );
}

/** Memory: turn two cards; a hanzi and its meaning stay up, anything else turns back. */
export default function MatchGame() {
  const c = useTheme();
  const { t, lang } = useI18n();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const game = useGame();
  const [cards, setCards] = useState<Card[]>(() => deal(lang));
  const [open, setOpen] = useState<string[]>([]);
  const [matched, setMatched] = useState<Set<string>>(new Set());
  const [wrong, setWrong] = useState<string[]>([]);
  const [moves, setMoves] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [done, setDone] = useState<{ best: boolean; stars: number; xp: number } | null>(null);
  const started = useRef(0);
  useEffect(() => {
    started.current = Date.now();
  }, []);

  const close = () => router.dismissTo("/play");
  const size = Math.min(110, (width - space.xl * 2 - space.sm * 2) / 3);

  useEffect(() => {
    if (done) return;
    const id = setInterval(() => setSeconds(Math.floor((Date.now() - started.current) / 1000)), 250);
    return () => clearInterval(id);
  }, [done]);

  function tap(card: Card) {
    if (open.length >= 2 || done) return;
    haptic.tap();
    if (card.kind === "hanzi") speakChinese(card.face);
    const next = [...open, card.key];
    setOpen(next);
    if (next.length < 2) return;
    setMoves(moves + 1);
    const [a, b] = next.map((k) => cards.find((x) => x.key === k)!);
    if (a.pair === b.pair) {
      const m = new Set(matched).add(a.pair);
      setTimeout(() => {
        haptic.success();
        setMatched(m);
        setOpen([]);
        if (m.size === PAIRS) {
          const secs = Math.max(1, Math.floor((Date.now() - started.current) / 1000));
          // Fewer wasted moves and a quick clear earn more stars.
          const stars = moves + 1 <= PAIRS + 2 ? 3 : moves + 1 <= PAIRS + 6 ? 2 : 1;
          const xp = 30 + stars * 10;
          const best = game.setBestMatch(secs);
          game.addXp(xp);
          setDone({ best, stars, xp });
        }
      }, 350);
    } else {
      setTimeout(() => {
        haptic.error();
        setWrong(next);
      }, 450);
      setTimeout(() => {
        setWrong([]);
        setOpen([]);
      }, 1000);
    }
  }

  function restart() {
    setCards(deal(lang));
    setOpen([]);
    setMatched(new Set());
    setMoves(0);
    setSeconds(0);
    setDone(null);
    started.current = Date.now();
  }

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top + space.sm, paddingBottom: insets.bottom + space.lg }}>
      {done ? <Confetti /> : null}
      {done ? <StampBurst fire={1} glyph="配" size={140} hold={1000} caption={`+${done.xp} XP`} /> : null}
      <GameTopBar onClose={close}>
        <View style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 6 }}>
          <Icon ios="square.grid.2x2.fill" md="grid_view" size={15} color="#7C4DDB" />
          <Txt v="h3" color="#7C4DDB">
            {t("g_match")}
          </Txt>
        </View>
        <View style={{ flexDirection: "row", gap: space.md }}>
          <Txt v="small" muted style={{ fontVariant: ["tabular-nums"] }}>
            ⏱ {seconds}s
          </Txt>
          <Txt v="small" muted style={{ fontVariant: ["tabular-nums"] }}>
            ↻ {moves}
          </Txt>
        </View>
      </GameTopBar>

      {/* Progress: one pip per pair found */}
      <View style={{ flexDirection: "row", gap: 6, alignSelf: "center", marginVertical: space.lg }}>
        {Array.from({ length: PAIRS }, (_, i) => (
          <View key={i} style={{ width: 26, height: 8, borderRadius: 4, backgroundColor: i < matched.size ? c.success : c.cardAlt }} />
        ))}
      </View>

      {done ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: space.lg, paddingHorizontal: space.xl }}>
          <Animated.View entering={FadeIn}>
            <Txt v="title">{t("g_done")}</Txt>
          </Animated.View>
          <StarRow stars={done.stars} />
          <Animated.View entering={FadeInDown.delay(400)} style={{ flexDirection: "row", gap: space.sm, alignSelf: "stretch" }}>
            {[
              { k: t("g_time"), v: `${seconds}s` },
              { k: t("g_moves"), v: String(moves) },
              { k: "XP", v: `+${done.xp}` },
            ].map((s) => (
              <View key={s.k} style={{ flex: 1, alignItems: "center", paddingVertical: space.md, borderRadius: radius.lg, backgroundColor: c.card, borderWidth: 1, borderColor: c.line }}>
                <Txt v="num" style={{ fontSize: 22 }}>
                  {s.v}
                </Txt>
                <Txt v="caption" muted>
                  {s.k}
                </Txt>
              </View>
            ))}
          </Animated.View>
          {done.best ? (
            <Animated.View entering={ZoomIn.delay(900).springify().damping(8)} style={{ paddingHorizontal: 16, paddingVertical: 8, borderRadius: radius.pill, backgroundColor: c.seal }}>
              <Txt v="h3" color="#fff">
                🏆 {t("g_new_best")}
              </Txt>
            </Animated.View>
          ) : null}
          <View style={{ alignSelf: "stretch", gap: space.sm, marginTop: space.lg }}>
            <Button title={t("g_retry")} onPress={restart} />
            <Button tone="ghost" title={t("g_to_map")} onPress={close} />
          </View>
        </View>
      ) : (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: space.sm, justifyContent: "center", paddingHorizontal: space.xl }}>
          {cards.map((card, i) => (
            <Animated.View key={card.key} entering={ZoomIn.delay(i * 40).springify().damping(12)}>
              <FlipCard
                card={card}
                size={size}
                open={open.includes(card.key)}
                matched={matched.has(card.pair)}
                wrong={wrong.includes(card.key)}
                onPress={() => tap(card)}
              />
            </Animated.View>
          ))}
        </View>
      )}
    </View>
  );
}
