import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { View } from "react-native";
import Animated, { FadeIn, FadeInDown, FadeInRight, ZoomIn } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AnswerButton, ComboBadge, Confetti, FloatPoints, GameTopBar, Hearts, leave, PromptCard, StarRow, TimerBar, useCountUp, type AnswerState } from "@/components/game-ui";
import { ProgressRing } from "@/components/progress";
import { StampBurst } from "@/components/stamp";
import { Button, haptic, Icon, Txt } from "@/components/ui";
import {
  findStage,
  levelFromXp,
  MAX_HEARTS,
  pointsFor,
  QUESTION_SECONDS,
  shuffled,
  STAGES,
  starsFor,
  useGame,
  type GameQ,
} from "@/lib/game";
import { useI18n } from "@/lib/i18n";
import { radius, space, useTheme } from "@/theme";

const MASCOT = require("@/assets/images/mascot-hero.png");

type Phase = "intro" | "play" | "win" | "lose";

/** Seal characters for a right answer: 对 right, 好 good, 棒 great. */
const RIGHT_GLYPHS = ["对", "好", "棒"];

export default function StageGame() {
  const c = useTheme();
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const stage = findStage(id ?? "");
  const game = useGame();

  const [questions, setQuestions] = useState<GameQ[]>(() => (stage ? stage.questions.map(shuffled) : []));
  const [phase, setPhase] = useState<Phase>("intro");
  const [count, setCount] = useState(3);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [hearts, setHearts] = useState(MAX_HEARTS);
  const [combo, setCombo] = useState(0);
  const [score, setScore] = useState(0);
  const [right, setRight] = useState(0);
  const [float, setFloat] = useState<{ id: number; text: string } | null>(null);
  const [stamps, setStamps] = useState(0);
  const [result, setResult] = useState<{ stars: number; xp: number; levelUp: boolean } | null>(null);
  const shownAt = useRef(0);
  const timeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  const close = () => router.dismissTo("/play");
  const q = questions[index];
  const mult = Math.min(3, 1 + Math.floor(combo / 3));

  // 3 · 2 · 1 · go
  useEffect(() => {
    if (phase !== "intro") return;
    const id = setTimeout(
      () => {
        if (count === 0) {
          shownAt.current = Date.now();
          setPhase("play");
          return;
        }
        haptic.tap();
        setCount(count - 1);
      },
      count === 0 ? 450 : 650,
    );
    return () => clearTimeout(id);
  }, [phase, count]);

  // Running out of time counts as a wrong answer.
  useEffect(() => {
    if (phase !== "play" || picked !== null) return;
    timeout.current = setTimeout(() => answer(-1), QUESTION_SECONDS * 1000);
    return () => {
      if (timeout.current) clearTimeout(timeout.current);
    };
    // answer reads fresh state through its own closure on each render
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, index, picked]);

  function finish(heartsLeft: number, rightCount: number, finalScore: number) {
    const stars = heartsLeft > 0 ? starsFor(rightCount, questions.length) : 0;
    if (!stage || stars === 0) {
      haptic.error();
      setPhase("lose");
      return;
    }
    const xp = Math.round(finalScore / 4) + stars * 15;
    const levelUp = levelFromXp(game.xp + xp).level > levelFromXp(game.xp).level;
    game.finishStage(stage.id, stars);
    game.addXp(xp);
    setResult({ stars, xp, levelUp });
    haptic.success();
    setPhase("win");
  }

  function answer(i: number) {
    if (!q || picked !== null || phase !== "play") return;
    if (timeout.current) clearTimeout(timeout.current);
    setPicked(i);
    const ok = i === q.correct;
    let nextHearts = hearts;
    let nextRight = right;
    let nextScore = score;
    if (ok) {
      const secondsLeft = Math.max(0, QUESTION_SECONDS - (Date.now() - shownAt.current) / 1000);
      const { points } = pointsFor(combo + 1, secondsLeft);
      nextRight += 1;
      nextScore += points;
      setRight(nextRight);
      setScore(nextScore);
      setCombo(combo + 1);
      setFloat({ id: Date.now(), text: `+${points}` });
      setStamps((n) => n + 1);
      haptic.success();
    } else {
      nextHearts -= 1;
      setHearts(nextHearts);
      setCombo(0);
      haptic.error();
    }
    setTimeout(
      () => {
        if (nextHearts <= 0 || index + 1 >= questions.length) {
          finish(nextHearts, nextRight, nextScore);
          return;
        }
        setIndex(index + 1);
        setPicked(null);
        shownAt.current = Date.now();
      },
      ok ? 750 : 1300,
    );
  }

  function restart() {
    if (!stage) return;
    setQuestions(stage.questions.map(shuffled));
    setIndex(0);
    setPicked(null);
    setHearts(MAX_HEARTS);
    setCombo(0);
    setScore(0);
    setRight(0);
    setResult(null);
    setCount(3);
    setPhase("intro");
  }

  if (!stage || !q) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: c.bg }}>
        <Button title={t("g_to_map")} onPress={close} />
      </View>
    );
  }

  const label = `${stage.world.toUpperCase()} · ${t("g_stage").replace("{n}", String(stage.index + 1))}`;

  /* ------------------------------------------------------------ intro */
  if (phase === "intro") {
    return (
      <View style={{ flex: 1, backgroundColor: c.seal, alignItems: "center", justifyContent: "center", gap: space.xl }}>
        <Txt style={{ position: "absolute", fontSize: 420, lineHeight: 480, fontWeight: "900", color: "rgba(255,255,255,0.08)" }}>汉</Txt>
        <Animated.View entering={FadeInDown.springify()}>
          <Txt v="label" color="rgba(255,255,255,0.85)" style={{ textAlign: "center" }}>
            {label}
          </Txt>
          <Txt v="title" color="#fff" style={{ textAlign: "center", marginTop: 6 }}>
            {t("g_ready")}
          </Txt>
        </Animated.View>
        <Animated.View key={count} entering={ZoomIn.springify().damping(8)}>
          <Txt style={{ fontSize: 120, lineHeight: 140, fontWeight: "900", color: "#fff" }}>{count === 0 ? "GO" : count}</Txt>
        </Animated.View>
        <View style={{ flexDirection: "row", gap: 6 }}>
          {Array.from({ length: MAX_HEARTS }, (_, i) => (
            <Txt key={i} style={{ fontSize: 30, lineHeight: 34, color: "#fff" }}>
              ♥
            </Txt>
          ))}
        </View>
      </View>
    );
  }

  /* ------------------------------------------------------------ win / lose */
  if (phase === "win" || phase === "lose") {
    return <StageResult won={phase === "win"} label={label} result={result} score={score} right={right} total={questions.length} onRetry={restart} onClose={close} stageWorld={stage.world} stageIndex={stage.index} />;
  }

  /* ------------------------------------------------------------ play */
  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top + space.sm, paddingBottom: insets.bottom + space.lg }}>
      <GameTopBar onClose={close}>
        <View style={{ flex: 1, gap: 6 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Txt v="caption" muted>
              {index + 1}/{questions.length}
            </Txt>
            <Txt v="h3" style={{ fontVariant: ["tabular-nums"] }}>
              {score}
            </Txt>
          </View>
          <TimerBar seconds={QUESTION_SECONDS} runKey={index} paused={picked !== null} />
        </View>
        <Hearts left={hearts} max={MAX_HEARTS} />
      </GameTopBar>

      <View style={{ marginTop: space.md }}>
        <ComboBadge combo={combo} mult={mult} />
      </View>

      <Animated.View key={q.id + index} entering={FadeInRight.springify().damping(18)} exiting={leave} style={{ flex: 1, paddingHorizontal: space.xl }}>
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <Txt v="label" muted style={{ marginBottom: space.lg }}>
            {t("g_pick")}
          </Txt>
          <PromptCard q={q} />
        </View>
        <View style={{ gap: space.sm }}>
          {q.options.map((o, i) => {
            const state: AnswerState = picked === null ? "idle" : i === q.correct ? "right" : i === picked ? "wrong" : "dim";
            return <AnswerButton key={i} index={i} label={o} state={state} onPress={() => answer(i)} />;
          })}
        </View>
      </Animated.View>

      <StampBurst fire={stamps} glyph={RIGHT_GLYPHS[stamps % RIGHT_GLYPHS.length]} size={92} hold={200} />
      {float ? <FloatPoints id={float.id} text={float.text} /> : null}
    </View>
  );
}

function StageResult({
  won,
  label,
  result,
  score,
  right,
  total,
  onRetry,
  onClose,
  stageWorld,
  stageIndex,
}: {
  won: boolean;
  label: string;
  result: { stars: number; xp: number; levelUp: boolean } | null;
  score: number;
  right: number;
  total: number;
  onRetry: () => void;
  onClose: () => void;
  stageWorld: keyof typeof STAGES;
  stageIndex: number;
}) {
  const c = useTheme();
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const shownScore = useCountUp(score);
  const shownXp = useCountUp(result?.xp ?? 0, 1200);
  const next = STAGES[stageWorld][stageIndex + 1];
  const { xp } = useGame();
  const lv = levelFromXp(xp);
  const ring = result?.levelUp ? 1 : lv.into / lv.need;

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top + space.xl, paddingBottom: insets.bottom + space.lg, paddingHorizontal: space.xl }}>
      {won ? <Confetti /> : null}
      {won && result?.xp ? <FloatPoints text={`+${result.xp} XP`} id={1} color="#F59E0B" delay={500} /> : null}
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: space.lg }}>
        <Animated.View entering={ZoomIn.springify().damping(10)}>
          {/* The ring fills up to where the new XP leaves this level. */}
          <ProgressRing value={won ? ring : 0} size={170} stroke={7} color="#F59E0B" track={c.cardAlt}>
            <View style={{ width: 150, height: 150, borderRadius: 75, overflow: "hidden", backgroundColor: won ? c.sealSoft : c.cardAlt }}>
              <Image source={MASCOT} style={{ width: 150, height: 150, opacity: won ? 1 : 0.6 }} contentFit="cover" contentPosition={{ top: "0%", left: "50%" }} />
            </View>
          </ProgressRing>
        </Animated.View>
        <Animated.View entering={FadeIn.delay(150)} style={{ alignItems: "center", gap: 4 }}>
          <Txt v="label" muted>
            {label}
          </Txt>
          <Txt v="title" color={won ? c.ink : c.seal}>
            {won ? t("g_win") : t("g_lose")}
          </Txt>
          <Txt v="body" muted>
            {won ? t("g_win_d") : t("g_lose_d")}
          </Txt>
        </Animated.View>
        {won && result ? <StarRow stars={result.stars} /> : null}
        <Animated.View entering={FadeInDown.delay(500)} style={{ flexDirection: "row", gap: space.sm, alignSelf: "stretch" }}>
          {[
            { k: t("g_score"), v: String(shownScore), color: c.ink },
            { k: t("g_correct"), v: `${right}/${total}`, color: c.success },
            { k: "XP", v: `+${shownXp}`, color: "#F08C00" },
          ].map((s) => (
            <View key={s.k} style={{ flex: 1, alignItems: "center", paddingVertical: space.md, borderRadius: radius.lg, backgroundColor: c.card, borderWidth: 1, borderColor: c.line }}>
              <Txt v="num" color={s.color} style={{ fontSize: 22 }}>
                {s.v}
              </Txt>
              <Txt v="caption" muted>
                {s.k}
              </Txt>
            </View>
          ))}
        </Animated.View>
        {result?.levelUp ? (
          <Animated.View entering={ZoomIn.delay(1300).springify().damping(8)} style={{ flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 16, paddingVertical: 8, borderRadius: radius.pill, backgroundColor: "#FFB020" }}>
            <Icon ios="arrow.up.circle.fill" md="arrow_circle_up" size={18} color="#fff" />
            <Txt v="h3" color="#fff">
              {t("g_lvlup")}
            </Txt>
          </Animated.View>
        ) : null}
      </View>
      <Animated.View entering={FadeInDown.delay(700)} style={{ gap: space.sm }}>
        {won && next ? (
          <Button title={t("g_next")} onPress={() => router.replace({ pathname: "/game/[id]", params: { id: next.id } })} icon={<Icon ios="arrow.right" md="arrow_forward" size={18} color="#fff" />} />
        ) : null}
        <Button tone={won && next ? "ghost" : "seal"} title={t("g_retry")} onPress={onRetry} />
        <Button tone="ghost" title={t("g_to_map")} onPress={onClose} />
      </Animated.View>
      {won ? <StampBurst fire={1} glyph={result?.levelUp ? "升" : "过"} size={150} hold={1100} caption={result?.levelUp ? t("g_lvlup") : undefined} /> : null}
    </View>
  );
}
