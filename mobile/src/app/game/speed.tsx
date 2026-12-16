import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { View } from "react-native";
import Animated, { FadeIn, FadeInDown, FadeInRight, ZoomIn } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AnswerButton, ComboBadge, Confetti, GameTopBar, leave, PromptCard, useCountUp, type AnswerState } from "@/components/game-ui";
import { StampBurst } from "@/components/stamp";
import { Button, haptic, Icon, Txt } from "@/components/ui";
import { speedQuestions, useGame, type GameQ } from "@/lib/game";
import { useI18n } from "@/lib/i18n";
import { radius, space, useTheme } from "@/theme";

const SECONDS = 60;
/** A wrong answer costs time, so guessing doesn't pay. */
const PENALTY = 3;

/** Speed round: one minute, as many right answers as you can; wrong ones cost 3 s. */
export default function SpeedRound() {
  const c = useTheme();
  const { t, lang } = useI18n();
  const insets = useSafeAreaInsets();
  const game = useGame();
  const [pool, setPool] = useState<GameQ[]>(() => speedQuestions(lang));
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [left, setLeft] = useState(SECONDS);
  const [over, setOver] = useState<{ best: boolean; xp: number } | null>(null);
  const [penalty, setPenalty] = useState(0);
  // Set when the round starts (on mount and on restart), not during render.
  const endAt = useRef(0);
  useEffect(() => {
    endAt.current = Date.now() + SECONDS * 1000;
  }, []);

  const close = () => router.dismissTo("/play");

  useEffect(() => {
    if (over) return;
    const id = setInterval(() => {
      if (!endAt.current) return;
      const s = Math.max(0, (endAt.current - Date.now()) / 1000);
      setLeft(s);
      if (s <= 0) {
        clearInterval(id);
        const xp = score * 5;
        const best = game.setBestSpeed(score);
        if (xp) game.addXp(xp);
        haptic.success();
        setOver({ best, xp });
      }
    }, 100);
    return () => clearInterval(id);
  }, [over, score, game]);

  const q = pool[index % pool.length];

  function answer(i: number) {
    if (picked !== null || over) return;
    setPicked(i);
    if (i === q.correct) {
      setScore(score + 1);
      setCombo(combo + 1);
      haptic.success();
    } else {
      endAt.current -= PENALTY * 1000;
      setPenalty(penalty + 1);
      setCombo(0);
      haptic.error();
    }
    setTimeout(() => {
      setIndex(index + 1);
      setPicked(null);
    }, i === q.correct ? 320 : 700);
  }

  function restart() {
    setPool(speedQuestions(lang));
    setIndex(0);
    setPicked(null);
    setScore(0);
    setCombo(0);
    setOver(null);
    endAt.current = Date.now() + SECONDS * 1000;
    setLeft(SECONDS);
  }

  if (over) return <SpeedResult score={score} best={over.best} xp={over.xp} onRetry={restart} onClose={close} />;

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top + space.sm, paddingBottom: insets.bottom + space.lg }}>
      <GameTopBar onClose={close}>
        <View style={{ flex: 1, gap: 6 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
              <Icon ios="bolt.fill" md="bolt" size={14} color="#F08C00" />
              <Txt v="caption" color="#F08C00" style={{ fontWeight: "900" }}>
                {t("g_speed")}
              </Txt>
            </View>
            <Txt v="h3" color={left < 10 ? c.seal : c.ink} style={{ fontVariant: ["tabular-nums"] }}>
              {Math.ceil(left)}s
            </Txt>
          </View>
          {/* One bar for the whole minute; a penalty takes a visible bite out of it. */}
          <View style={{ height: 8, borderRadius: 4, backgroundColor: c.cardAlt, overflow: "hidden" }}>
            <View style={{ height: "100%", borderRadius: 4, width: `${(left / SECONDS) * 100}%`, backgroundColor: left < 10 ? c.seal : left < 25 ? "#E08A1E" : "#F08C00" }} />
          </View>
        </View>
        <View style={{ minWidth: 54, height: 36, borderRadius: 18, paddingHorizontal: 10, backgroundColor: c.ink, alignItems: "center", justifyContent: "center" }}>
          <Txt v="h3" color={c.bg}>
            {score}
          </Txt>
        </View>
      </GameTopBar>

      <View style={{ marginTop: space.md }}>
        <ComboBadge combo={combo} mult={Math.min(3, 1 + Math.floor(combo / 3))} />
      </View>
      {penalty ? (
        <Animated.View key={penalty} entering={ZoomIn.springify()} style={{ position: "absolute", top: insets.top + 64, right: space.xl }}>
          <Txt v="h3" color={c.seal}>
            −{PENALTY}s
          </Txt>
        </Animated.View>
      ) : null}

      <Animated.View key={`${q.id}-${index}`} entering={FadeInRight.duration(180)} exiting={leave} style={{ flex: 1, paddingHorizontal: space.xl }}>
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <PromptCard q={q} />
        </View>
        <View style={{ gap: space.sm }}>
          {q.options.map((o, i) => {
            const state: AnswerState = picked === null ? "idle" : i === q.correct ? "right" : i === picked ? "wrong" : "dim";
            return <AnswerButton key={i} index={i} label={o} state={state} onPress={() => answer(i)} />;
          })}
        </View>
      </Animated.View>
    </View>
  );
}

function SpeedResult({ score, best, xp, onRetry, onClose }: { score: number; best: boolean; xp: number; onRetry: () => void; onClose: () => void }) {
  const c = useTheme();
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const { bestSpeed } = useGame();
  const shown = useCountUp(score, 1000);
  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top + space.xl, paddingBottom: insets.bottom + space.lg, paddingHorizontal: space.xl }}>
      {best && score > 0 ? <Confetti /> : null}
      {best && score > 0 ? <StampBurst fire={1} glyph="赢" size={140} hold={1000} /> : null}
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: space.lg }}>
        <Animated.View entering={FadeIn}>
          <Txt v="label" color="#F08C00">
            {t("g_timeup")}
          </Txt>
        </Animated.View>
        <Animated.View entering={ZoomIn.springify().damping(9)} style={{ width: 180, height: 180, borderRadius: 90, backgroundColor: "#F08C00", alignItems: "center", justifyContent: "center" }}>
          <Icon ios="bolt.fill" md="bolt" size={30} color="rgba(255,255,255,0.8)" />
          <Txt style={{ fontSize: 72, lineHeight: 80, fontWeight: "900", color: "#fff" }}>{shown}</Txt>
        </Animated.View>
        {best && score > 0 ? (
          <Animated.View entering={ZoomIn.delay(600).springify().damping(8)} style={{ paddingHorizontal: 16, paddingVertical: 8, borderRadius: radius.pill, backgroundColor: c.seal }}>
            <Txt v="h3" color="#fff">
              🏆 {t("g_new_best")}
            </Txt>
          </Animated.View>
        ) : (
          <Txt v="body" muted>
            {t("g_best").replace("{n}", String(bestSpeed))}
          </Txt>
        )}
        <Animated.View entering={FadeInDown.delay(400)}>
          <Txt v="h2" color="#F08C00">
            +{xp} XP
          </Txt>
        </Animated.View>
      </View>
      <Animated.View entering={FadeInDown.delay(600)} style={{ gap: space.sm }}>
        <Button title={t("g_retry")} onPress={onRetry} />
        <Button tone="ghost" title={t("g_to_map")} onPress={onClose} />
      </Animated.View>
    </View>
  );
}
