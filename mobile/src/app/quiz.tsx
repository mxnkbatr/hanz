import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { View } from "react-native";
import Animated, {
  FadeIn,
  FadeInDown,
  FadeInRight,
  FadeOutLeft,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
  ZoomIn,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { courseHref } from "@/components/course";
import { speakChinese } from "@/components/daily-hanzi";
import { Button, haptic, Icon, Tap, Txt } from "@/components/ui";
import { useI18n } from "@/lib/i18n";
import { usePrefs } from "@/lib/prefs";
import { ensurePermission, remindersSupported } from "@/lib/reminders";
import { quizQuestions, shuffleIndices, type QuizQuestion } from "@/shared";
import { radius, space, useTheme } from "@/theme";

const PER_LEVEL = 2;
const LEVELS = ["hsk1", "hsk2", "hsk3"] as const;

/** Two random questions per level, easiest first; answers in random order. */
function pickQuestions() {
  return LEVELS.flatMap((lvl) => {
    const pool = quizQuestions.filter((q) => q.level === lvl);
    return shuffleIndices(pool.length)
      .slice(0, PER_LEVEL)
      .map((i) => ({ q: pool[i], order: shuffleIndices(pool[i].options.length) }));
  });
}

/**
 * Climb while the answers hold: all of HSK1 right → 2, then any HSK2 right → 3,
 * all of HSK2 and HSK3 right → 4. Matches how the academy places beginners.
 */
function levelFrom(right: Record<string, number>) {
  let level = 1;
  if (right.hsk1 === PER_LEVEL) level = 2;
  if (level === 2 && right.hsk2 >= 1) level = 3;
  if (level === 3 && right.hsk2 === PER_LEVEL && right.hsk3 === PER_LEVEL) level = 4;
  return level;
}

function Progress({ value }: { value: number }) {
  const c = useTheme();
  const w = useSharedValue(0);
  useEffect(() => {
    w.set(withSpring(value, { damping: 20, stiffness: 140 }));
  }, [value, w]);
  const style = useAnimatedStyle(() => ({ width: `${w.value * 100}%` }));
  return (
    <View style={{ flex: 1, height: 8, borderRadius: 4, backgroundColor: c.cardAlt, overflow: "hidden" }}>
      <Animated.View style={[{ height: "100%", borderRadius: 4, backgroundColor: c.seal }, style]} />
    </View>
  );
}

function Option({ label, state, onPress }: { label: string; state: "idle" | "right" | "wrong" | "dim"; onPress: () => void }) {
  const c = useTheme();
  const shake = useSharedValue(0);
  useEffect(() => {
    if (state === "wrong") {
      shake.set(withTiming(1, { duration: 60 }, () => shake.set(withSpring(0, { damping: 4, stiffness: 400 }))));
    }
  }, [state, shake]);
  const anim = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value * 10 }] }));
  const bg = { idle: c.card, right: c.success, wrong: c.seal, dim: c.card }[state];
  const fg = state === "right" || state === "wrong" ? "#fff" : c.ink;
  return (
    <Animated.View style={anim}>
      <Tap
        onPress={onPress}
        disabled={state !== "idle"}
        hapticOff
        style={{
          minHeight: 60,
          borderRadius: radius.lg,
          paddingHorizontal: space.lg,
          flexDirection: "row",
          alignItems: "center",
          gap: space.md,
          backgroundColor: bg,
          borderWidth: state === "idle" || state === "dim" ? 1 : 0,
          borderColor: c.line,
          opacity: state === "dim" ? 0.45 : 1,
        }}
      >
        <Txt v="h3" color={fg} style={{ flex: 1 }}>
          {label}
        </Txt>
        {state === "right" ? <Icon ios="checkmark.circle.fill" md="check_circle" size={22} color="#fff" /> : null}
        {state === "wrong" ? <Icon ios="xmark.circle.fill" md="cancel" size={22} color="#fff" /> : null}
      </Tap>
    </Animated.View>
  );
}

export default function Quiz() {
  const c = useTheme();
  const { t, lang } = useI18n();
  const insets = useSafeAreaInsets();
  const { setLevel, reminder, setReminder } = usePrefs();
  const [questions] = useState(pickQuestions);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const right = useRef<Record<string, number>>({ hsk1: 0, hsk2: 0, hsk3: 0 });
  const [result, setResult] = useState<{ level: number; correct: number } | null>(null);

  // Straight back to Home, whatever led here (welcome slides, Home card, a link).
  const close = () => router.dismissTo("/");

  const current = questions[index] as { q: QuizQuestion; order: number[] } | undefined;

  function answer(optIndex: number) {
    if (!current || picked !== null) return;
    setPicked(optIndex);
    const ok = optIndex === current.q.correct;
    if (ok) {
      right.current[current.q.level] += 1;
      haptic.success();
    } else {
      haptic.error();
    }
    setTimeout(() => {
      if (index + 1 < questions.length) {
        setIndex(index + 1);
        setPicked(null);
      } else {
        const level = levelFrom(right.current);
        const correct = Object.values(right.current).reduce((a, b) => a + b, 0);
        setLevel(level);
        setResult({ level, correct });
      }
    }, ok ? 650 : 1000);
  }

  if (result) {
    return (
      <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top + space.xxxl, paddingBottom: insets.bottom + space.lg, paddingHorizontal: space.xl }}>
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: space.xl }}>
          <Animated.View entering={FadeIn.delay(100)}>
            <Txt v="label" color={c.seal}>
              {t("a_result_t")}
            </Txt>
          </Animated.View>
          {/* The seal is stamped down onto the page. */}
          <Animated.View
            entering={ZoomIn.springify().damping(9).stiffness(140).withInitialValues({ transform: [{ scale: 2.4 }] })}
            style={{ width: 200, height: 200, borderRadius: 48, backgroundColor: c.seal, alignItems: "center", justifyContent: "center", transform: [{ rotate: "-7deg" }] }}
          >
            <Txt style={{ color: "rgba(255,255,255,0.85)", fontSize: 22, fontWeight: "800", letterSpacing: 4 }}>HSK</Txt>
            <Txt style={{ color: "#fff", fontSize: 110, lineHeight: 118, fontWeight: "900" }}>{result.level}</Txt>
          </Animated.View>
          <Animated.View entering={FadeInDown.delay(350)}>
            <Txt v="body" muted style={{ textAlign: "center" }}>
              {t("a_result_d").replace("{c}", String(result.correct)).replace("{n}", String(questions.length))}
            </Txt>
          </Animated.View>
        </View>
        <Animated.View entering={FadeInDown.delay(500)} style={{ gap: space.md }}>
          <Button
            title={t("a_result_go")}
            onPress={() => router.replace(courseHref(`hsk${result.level}`))}
          />
          {remindersSupported && !reminder ? (
            <Button
              tone="ghost"
              title={t("a_remind_cta")}
              icon={<Icon ios="bell.badge.fill" md="notifications_active" size={18} color={c.seal} />}
              onPress={async () => {
                if (await ensurePermission()) {
                  setReminder(true);
                  haptic.success();
                }
              }}
            />
          ) : null}
          <Button tone="ghost" title={t("a_result_home")} onPress={close} />
        </Animated.View>
      </View>
    );
  }

  if (!current) return null;
  const { q, order } = current;

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top + space.md, paddingBottom: insets.bottom + space.lg }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: space.lg, paddingHorizontal: space.xl, height: 48 }}>
        <Tap onPress={close} style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: c.cardAlt, alignItems: "center", justifyContent: "center" }}>
          <Icon ios="xmark" md="close" size={16} weight="bold" />
        </Tap>
        <Progress value={(index + (picked !== null ? 1 : 0)) / questions.length} />
        <Txt v="caption" muted>
          {t("a_quiz_of").replace("{i}", String(index + 1)).replace("{n}", String(questions.length))}
        </Txt>
      </View>

      <Animated.View key={q.id} entering={FadeInRight.springify().damping(18)} exiting={FadeOutLeft.duration(160)} style={{ flex: 1, paddingHorizontal: space.xl }}>
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: space.md }}>
          <Txt v="label" muted>
            {q.level.toUpperCase()} · {q.kind === "meaning" ? t("a_quiz_meaning") : t("a_quiz_pinyin")}
          </Txt>
          <Txt style={{ fontSize: q.hanzi.length > 2 ? 64 : 92, lineHeight: q.hanzi.length > 2 ? 76 : 106, fontWeight: "900" }}>{q.hanzi}</Txt>
          {q.kind === "meaning" ? (
            <Txt v="h3" muted style={{ fontStyle: "italic", fontWeight: "500" }}>
              {q.pinyin}
            </Txt>
          ) : null}
          <Tap onPress={() => speakChinese(q.hanzi)} style={{ flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.pill, backgroundColor: c.sealSoft }}>
            <Icon ios="speaker.wave.2.fill" md="volume_up" size={16} color={c.seal} />
            <Txt v="caption" color={c.seal}>
              zh
            </Txt>
          </Tap>
        </View>

        <View style={{ gap: space.sm }}>
          {order.map((oi) => {
            const state =
              picked === null ? "idle" : oi === q.correct ? "right" : oi === picked ? "wrong" : "dim";
            return <Option key={oi} label={q.options[oi][lang]} state={state} onPress={() => answer(oi)} />;
          })}
          <Tap onPress={() => answer(-1)} style={{ alignItems: "center", paddingVertical: space.md }}>
            <Txt v="small" muted style={{ fontWeight: "600" }}>
              {t("a_quiz_dunno")}
            </Txt>
          </Tap>
        </View>
      </Animated.View>
    </View>
  );
}
