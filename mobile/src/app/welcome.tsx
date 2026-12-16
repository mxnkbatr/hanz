import { router } from "expo-router";
import { useEffect, useState } from "react";
import { ScrollView, useColorScheme, View } from "react-native";
import Animated, {
  FadeIn,
  FadeOut,
  SlideInRight,
  SlideOutLeft,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { CountUp } from "@/components/count-up";
import { speakChinese } from "@/components/daily-hanzi";
import { Confetti } from "@/components/game-ui";
import { HanziCanvas } from "@/components/hanzi-canvas";
import { Mascot } from "@/components/mascot";
import { haptic, Icon, Tap, Txt } from "@/components/ui";
import { useGame } from "@/lib/game";
import { useI18n } from "@/lib/i18n";
import { usePrefs } from "@/lib/prefs";
import { ensurePermission } from "@/lib/reminders";
import { loadChar, type CharData } from "@/lib/strokes";
import { hanziSerif, night, shadow, useTheme } from "@/theme";

const RED = "#E5262B";
const GOLD = "#F59E0B";
const EDGE = 20;
const FIRST_XP = 10;

const LEVELS = [
  { id: "none", level: 1, t: "ob_lv_none", d: "ob_lv_none_d", glyph: "零" },
  { id: "few", level: 1, t: "ob_lv_few", d: "ob_lv_few_d", glyph: "一" },
  { id: "hsk12", level: 2, t: "ob_lv_12", d: "ob_lv_12_d", glyph: "二" },
  { id: "hsk3", level: 3, t: "ob_lv_3", d: "ob_lv_3_d", glyph: "三" },
] as const;
const GOALS = [5, 10, 15, 20];

/** Screens slide in from the right; with Reduce Motion they only fade. */
function useStepMotion() {
  const reduce = useReducedMotion();
  return {
    entering: reduce ? FadeIn.duration(200) : SlideInRight.springify().damping(18),
    exiting: reduce ? FadeOut.duration(150) : SlideOutLeft.duration(250),
  };
}

/** Text typed out letter by letter (all at once with Reduce Motion). */
function Typed({ text, style, color }: { text: string; style?: object; color?: string }) {
  const reduce = useReducedMotion();
  const [n, setN] = useState(0);
  useEffect(() => {
    if (reduce) return;
    let i = 0;
    const id = setInterval(() => {
      i += 1;
      setN(i);
      if (i >= text.length) clearInterval(id);
    }, 28);
    return () => clearInterval(id);
  }, [text, reduce]);
  const shown = reduce ? text.length : n;
  return (
    <Txt style={style} color={color} accessibilityLabel={text}>
      {text.slice(0, shown)}
      <Txt style={style} color="transparent">
        {text.slice(shown)}
      </Txt>
    </Txt>
  );
}

/** Mascot asking something in a chat bubble. */
function Ask({ text }: { text: string }) {
  const c = useTheme();
  const dark = useColorScheme() === "dark";
  return (
    <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 10 }}>
      <Mascot size={56} />
      <View style={[{ flex: 1, padding: 14, borderRadius: 20, borderBottomLeftRadius: 6, backgroundColor: c.card, borderWidth: dark ? 1 : 0, borderColor: c.line }, shadow("#000", 6, 16, dark ? 0 : 0.06)]}>
        <Typed text={text} style={{ fontSize: 17, lineHeight: 23, fontWeight: "800" }} />
      </View>
    </View>
  );
}

function Primary({ title, onPress, disabled, white }: { title: string; onPress: () => void; disabled?: boolean; white?: boolean }) {
  const c = useTheme();
  return (
    <Tap
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      style={[
        { height: 58, borderRadius: 20, alignItems: "center", justifyContent: "center", backgroundColor: white ? "#fff" : disabled ? c.cardAlt : RED },
        !white && !disabled ? shadow(RED, 10, 22, 0.32) : null,
      ]}
    >
      <Txt v="h3" color={white ? RED : disabled ? c.muted : "#fff"} style={{ fontSize: 17 }}>
        {title}
      </Txt>
    </Tap>
  );
}

/* ------------------------------------------------------------------ 1 welcome */

function Floaty({ ch, x, y, size, delay }: { ch: string; x: number; y: number; size: number; delay: number }) {
  const reduce = useReducedMotion();
  const v = useSharedValue(0);
  useEffect(() => {
    if (reduce) return;
    v.set(withDelay(delay, withRepeat(withSequence(withTiming(1, { duration: 2200 }), withTiming(0, { duration: 2200 })), -1)));
  }, [reduce, v, delay]);
  const anim = useAnimatedStyle(() => ({ transform: [{ translateY: v.value * -14 }, { rotate: `${v.value * 8 - 4}deg` }] }));
  return (
    <Animated.View pointerEvents="none" style={[{ position: "absolute", left: x, top: y }, anim]}>
      <Txt style={{ fontSize: size, lineHeight: size * 1.2, fontWeight: "900", fontFamily: hanziSerif }} color="rgba(255,255,255,0.4)">
        {ch}
      </Txt>
    </Animated.View>
  );
}

function Welcome({ onStart, onSignIn }: { onStart: () => void; onSignIn: () => void }) {
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: RED, paddingHorizontal: EDGE, paddingTop: insets.top + 20, paddingBottom: insets.bottom + 16, overflow: "hidden" }}>
      <Txt style={{ position: "absolute", top: 40, left: -40, right: -40, textAlign: "center", fontSize: 420, lineHeight: 480, fontWeight: "900", fontFamily: hanziSerif }} color="rgba(255,255,255,0.08)">
        汉
      </Txt>
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
        <View style={{ width: 320, height: 320, alignItems: "center", justifyContent: "center" }}>
          <Floaty ch="你" x={6} y={20} size={34} delay={0} />
          <Floaty ch="好" x={262} y={40} size={30} delay={500} />
          <Floaty ch="学" x={18} y={240} size={28} delay={900} />
          <Floaty ch="字" x={270} y={250} size={34} delay={300} />
          <Animated.View entering={FadeIn.duration(400)}>
            <Mascot size={240} ring="rgba(255,255,255,0.25)" />
          </Animated.View>
          <View style={[{ position: "absolute", bottom: 18, paddingHorizontal: 16, paddingVertical: 8, borderRadius: 999, backgroundColor: "#fff", transform: [{ rotate: "-6deg" }] }, shadow("#000", 6, 14, 0.15)]}>
            <Txt style={{ fontSize: 16, lineHeight: 20, fontWeight: "900" }} color={RED}>
              <Txt style={{ fontSize: 16, lineHeight: 20, fontWeight: "900", fontFamily: hanziSerif }} color={RED}>
                你好!
              </Txt>{" "}
              {t("ob_hi")}
            </Txt>
          </View>
        </View>
        <Txt color="#fff" style={{ marginTop: 26, fontSize: 30, lineHeight: 37, fontWeight: "900", textAlign: "center", letterSpacing: -0.4 }}>
          {t("ob_title")}
        </Txt>
      </View>
      <View style={{ gap: 14 }}>
        <Primary white title={t("ob_start")} onPress={onStart} />
        <Tap onPress={onSignIn} accessibilityRole="link" style={{ alignSelf: "center", paddingVertical: 6 }}>
          <Txt v="small" color="rgba(255,255,255,0.85)" style={{ fontWeight: "700" }}>
            {t("ob_have")}{" "}
            <Txt v="small" color="#fff" style={{ fontWeight: "900", textDecorationLine: "underline" }}>
              {t("ob_sign_in")}
            </Txt>
          </Txt>
        </Tap>
      </View>
    </View>
  );
}

/* ------------------------------------------------------------------ 2 level */

function LevelStep({ value, onPick, onNext, onTest }: { value: string | null; onPick: (id: string) => void; onNext: () => void; onTest: () => void }) {
  const c = useTheme();
  const { t } = useI18n();
  const dark = useColorScheme() === "dark";
  return (
    <View style={{ flex: 1, gap: 18 }}>
      <Ask text={t("ob_lv_q")} />
      <View style={{ gap: 10 }}>
        {LEVELS.map((l) => {
          const on = value === l.id;
          return (
            <Tap
              key={l.id}
              onPress={() => onPick(l.id)}
              scaleTo={0.97}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 14,
                padding: 14,
                borderRadius: 20,
                borderWidth: 2,
                borderColor: on ? RED : dark ? c.line : "transparent",
                backgroundColor: on ? (dark ? "#3A1416" : "#FDECEC") : c.card,
              }}
            >
              <View style={{ width: 46, height: 46, borderRadius: 14, alignItems: "center", justifyContent: "center", backgroundColor: on ? RED : c.cardAlt }}>
                <Txt style={{ fontSize: 24, lineHeight: 30, fontWeight: "900", fontFamily: hanziSerif }} color={on ? "#fff" : c.ink}>
                  {l.glyph}
                </Txt>
              </View>
              <View style={{ flex: 1 }}>
                <Txt v="h3" style={{ fontSize: 16 }}>
                  {t(l.t)}
                </Txt>
                <Txt v="caption" muted>
                  {t(l.d)}
                </Txt>
              </View>
              <View style={{ width: 26, height: 26, borderRadius: 13, alignItems: "center", justifyContent: "center", backgroundColor: on ? RED : "transparent", borderWidth: on ? 0 : 2, borderColor: c.line }}>
                {on ? <Icon ios="checkmark" md="check" size={14} color="#fff" weight="bold" /> : null}
              </View>
            </Tap>
          );
        })}
      </View>
      <Tap onPress={onTest} accessibilityRole="link" style={{ alignSelf: "center", paddingVertical: 4 }}>
        <Txt v="small" muted style={{ fontWeight: "700" }}>
          {t("ob_unsure")}{" "}
          <Txt v="small" color={RED} style={{ fontWeight: "900" }}>
            → {t("ob_test")}
          </Txt>
        </Txt>
      </Tap>
      <View style={{ flex: 1 }} />
      <Primary title={t("ob_next")} onPress={onNext} disabled={!value} />
    </View>
  );
}

/* ------------------------------------------------------------------ 3 first hanzi */

function WriteStep({ onDone, onSkip }: { onDone: () => void; onSkip: () => void }) {
  const c = useTheme();
  const { t } = useI18n();
  const reduce = useReducedMotion();
  const [data, setData] = useState<CharData | null>(null);
  const [failed, setFailed] = useState(false);
  const [done, setDone] = useState(0);
  const [round, setRound] = useState(0);
  const [finished, setFinished] = useState(false);
  const x = useSharedValue(0);
  const glow = useSharedValue(0);

  useEffect(() => {
    loadChar("好").then(setData, () => setFailed(true));
  }, []);

  const shakeIt = () => {
    if (reduce) return;
    x.set(withSequence(withTiming(-10, { duration: 50 }), withTiming(10, { duration: 50 }), withTiming(-6, { duration: 50 }), withSpring(0)));
  };
  const box = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  const halo = useAnimatedStyle(() => ({ opacity: glow.value * 0.55, transform: [{ scale: 0.9 + glow.value * 0.2 }] }));

  const finish = () => {
    setFinished(true);
    haptic.success();
    glow.set(withTiming(1, { duration: 500 }));
    setTimeout(onDone, 1900);
  };

  const n = data?.strokes.length ?? 6;
  return (
    <View style={{ flex: 1, gap: 16 }}>
      <Ask text={t("ob_write_q")} />
      <View style={{ alignItems: "center", gap: 12 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Txt v="small" muted style={{ fontWeight: "800" }}>
            hǎo · {t("ob_good")}
          </Txt>
          <View style={{ paddingHorizontal: 10, height: 26, borderRadius: 999, justifyContent: "center", backgroundColor: c.cardAlt }}>
            <Txt v="caption" style={{ fontWeight: "900" }}>
              {t("ob_strokes").replace("{n}", String(done)).replace("{t}", String(n))}
            </Txt>
          </View>
        </View>
        <View style={{ width: 260, height: 260, alignItems: "center", justifyContent: "center" }}>
          <Animated.View pointerEvents="none" style={[{ position: "absolute", width: 300, height: 300, borderRadius: 150, backgroundColor: GOLD }, halo]} />
          <Animated.View style={box}>
            {data ? (
              <HanziCanvas
                key={round}
                data={data}
                size={260}
                mode="write"
                ghost
                coach
                glow={finished}
                playKey={round}
                onStroke={(ok, i) => {
                  if (ok) {
                    haptic.soft();
                    setDone(i + 1);
                  } else {
                    haptic.error();
                    shakeIt();
                  }
                }}
                onDone={finish}
              />
            ) : (
              <View style={{ width: 260, height: 260, borderRadius: 24, alignItems: "center", justifyContent: "center", backgroundColor: c.card }}>
                <Txt style={{ fontSize: 150, lineHeight: 180, fontWeight: "900", fontFamily: hanziSerif }} color={c.cardAlt}>
                  好
                </Txt>
              </View>
            )}
          </Animated.View>
        </View>
        <View style={{ flexDirection: "row", gap: 10 }}>
          <Tap onPress={() => speakChinese("好")} accessibilityRole="button" style={{ flexDirection: "row", alignItems: "center", gap: 6, height: 44, paddingHorizontal: 16, borderRadius: 14, backgroundColor: c.card }}>
            <Icon ios="speaker.wave.2" md="volume_up" size={17} color={RED} />
            <Txt v="small" style={{ fontWeight: "800" }}>
              {t("h_listen")}
            </Txt>
          </Tap>
          <Tap
            onPress={() => {
              setDone(0);
              setFinished(false);
              glow.set(0);
              setRound((r) => r + 1);
            }}
            accessibilityRole="button"
            style={{ flexDirection: "row", alignItems: "center", gap: 6, height: 44, paddingHorizontal: 16, borderRadius: 14, backgroundColor: c.card }}
          >
            <Icon ios="arrow.counterclockwise" md="refresh" size={17} color={c.ink} />
            <Txt v="small" style={{ fontWeight: "800" }}>
              {t("ob_again")}
            </Txt>
          </Tap>
        </View>
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 14, padding: 16, borderRadius: 20, backgroundColor: night.bg, overflow: "hidden" }}>
        <Txt style={{ fontSize: 26, lineHeight: 32, fontWeight: "900", fontFamily: hanziSerif }} color="#fff">
          女 + 子
        </Txt>
        <Txt v="small" color={night.muted} style={{ flex: 1, fontWeight: "700" }}>
          {t("ob_woman_child")}
        </Txt>
      </View>
      {failed ? <Primary title={t("ob_next")} onPress={onSkip} /> : null}
      {finished ? <Confetti count={40} /> : null}
    </View>
  );
}

/* ------------------------------------------------------------------ 4 goal */

function GoalStep({ wrote, goal, setGoal, time, setTime, onFinish, busy }: { wrote: boolean; goal: number; setGoal: (n: number) => void; time: string; setTime: (s: string) => void; onFinish: () => void; busy: boolean }) {
  const c = useTheme();
  const { t } = useI18n();
  const dark = useColorScheme() === "dark";
  const shift = (mins: number) => {
    const [h, m] = time.split(":").map(Number);
    const total = (((h * 60 + m + mins) % 1440) + 1440) % 1440;
    setTime(`${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`);
    haptic.tap();
  };
  return (
    <View style={{ flex: 1, gap: 18 }}>
      {wrote ? (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 14, padding: 16, borderRadius: 22, backgroundColor: night.bg }}>
          <View style={{ width: 52, height: 52, borderRadius: 16, alignItems: "center", justifyContent: "center", backgroundColor: GOLD }}>
            <Txt style={{ fontSize: 28, lineHeight: 34, fontWeight: "900", fontFamily: hanziSerif }} color="#141414">
              好
            </Txt>
          </View>
          <Txt v="h3" color="#fff" style={{ flex: 1, fontSize: 16 }}>
            {t("ob_wrote")}
          </Txt>
          <CountUp text={`+${FIRST_XP} XP`} color={GOLD} style={{ fontSize: 18, lineHeight: 22, fontWeight: "900" }} />
        </View>
      ) : null}

      <View style={{ gap: 10 }}>
        <Txt style={{ fontSize: 22, lineHeight: 28, fontWeight: "900" }}>{t("ob_goal_q")}</Txt>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
          {GOALS.map((g) => {
            const on = g === goal;
            return (
              <Tap
                key={g}
                onPress={() => setGoal(g)}
                scaleTo={0.96}
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
                style={{ width: "48%", flexGrow: 1, height: 84, borderRadius: 20, alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: on ? RED : dark ? c.line : "transparent", backgroundColor: on ? (dark ? "#3A1416" : "#FDECEC") : c.card }}
              >
                {g === 10 ? (
                  <View style={{ position: "absolute", top: -10, paddingHorizontal: 10, paddingVertical: 2, borderRadius: 999, backgroundColor: GOLD }}>
                    <Txt style={{ fontSize: 10, lineHeight: 14, fontWeight: "900", letterSpacing: 1 }} color="#141414">
                      {t("ob_rec")}
                    </Txt>
                  </View>
                ) : null}
                <Txt style={{ fontSize: 26, lineHeight: 30, fontWeight: "900" }} color={on ? RED : c.ink}>
                  {g}
                </Txt>
                <Txt v="caption" muted style={{ fontWeight: "700" }}>
                  {t("ob_min")}
                </Txt>
              </Tap>
            );
          })}
        </View>
      </View>

      <View style={[{ flexDirection: "row", alignItems: "center", gap: 12, padding: 14, borderRadius: 22, backgroundColor: c.card, borderWidth: dark ? 1 : 0, borderColor: c.line }, shadow("#000", 6, 16, dark ? 0 : 0.05)]}>
        <Mascot size={48} />
        <View style={{ flex: 1 }}>
          <Txt v="h3" style={{ fontSize: 15 }}>
            {t("ob_remind")}
          </Txt>
          <Txt v="caption" muted>
            {t("ob_remind_d")}
          </Txt>
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
          <Tap onPress={() => shift(-30)} accessibilityRole="button" accessibilityLabel="−30" hitSlop={6} style={{ width: 30, height: 30, borderRadius: 15, alignItems: "center", justifyContent: "center", backgroundColor: c.cardAlt }}>
            <Icon ios="minus" md="remove" size={14} color={c.ink} weight="bold" />
          </Tap>
          <Txt style={{ fontSize: 18, lineHeight: 22, fontWeight: "900", minWidth: 58, textAlign: "center" }}>{time}</Txt>
          <Tap onPress={() => shift(30)} accessibilityRole="button" accessibilityLabel="+30" hitSlop={6} style={{ width: 30, height: 30, borderRadius: 15, alignItems: "center", justifyContent: "center", backgroundColor: c.cardAlt }}>
            <Icon ios="plus" md="add" size={14} color={c.ink} weight="bold" />
          </Tap>
        </View>
      </View>

      <View style={{ flex: 1 }} />
      <Primary title={busy ? "…" : t("ob_go")} onPress={onFinish} disabled={busy} />
    </View>
  );
}

/* ------------------------------------------------------------------ screen */

export default function Onboarding() {
  const c = useTheme();
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const motion = useStepMotion();
  const { setLevel, finishOnboarding, setPlan, setReminder } = usePrefs();
  const game = useGame();
  const [step, setStep] = useState(0);
  const [lv, setLv] = useState<string | null>(null);
  const [wrote, setWrote] = useState(false);
  const [goal, setGoal] = useState(10);
  const [time, setTime] = useState("20:00");
  const [busy, setBusy] = useState(false);

  const close = (to?: "/sign-in" | "/quiz") => {
    if (to) router.replace(to);
    else if (router.canGoBack()) router.back();
    else router.replace("/");
  };
  const saveLevel = () => {
    const l = LEVELS.find((x) => x.id === lv);
    if (l) setLevel(l.level);
    else finishOnboarding();
  };
  const skip = () => {
    saveLevel();
    close();
  };
  const go = (n: number) => {
    haptic.tap();
    setStep(n);
  };

  const finish = async () => {
    setBusy(true);
    saveLevel();
    setPlan({ goal, remindAt: time });
    // Only now, when it obviously helps, ask to send reminders.
    const ok = await ensurePermission();
    if (ok) setReminder(true);
    close();
  };

  if (step === 0) {
    return (
      <Animated.View key="s0" exiting={motion.exiting} style={{ flex: 1 }}>
        <Welcome
          onStart={() => go(1)}
          onSignIn={() => {
            finishOnboarding();
            close("/sign-in");
          }}
        />
      </Animated.View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top + 8 }}>
      {/* Back · progress · skip */}
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: EDGE, height: 48 }}>
        <Tap onPress={() => go(step - 1)} accessibilityRole="button" accessibilityLabel={t("i_back")} style={{ width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center", backgroundColor: c.card }}>
          <Icon ios="chevron.left" md="arrow_back" size={17} color={c.ink} weight="bold" />
        </Tap>
        <View style={{ flex: 1, flexDirection: "row", gap: 6 }}>
          {[1, 2, 3].map((i) => (
            <View key={i} style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: i <= step ? RED : c.cardAlt }} />
          ))}
        </View>
        <Tap onPress={skip} accessibilityRole="button" hapticOff style={{ paddingHorizontal: 6, height: 40, justifyContent: "center" }}>
          <Txt v="small" muted style={{ fontWeight: "800" }}>
            {t("ob_skip")}
          </Txt>
        </Tap>
      </View>

      <ScrollView contentContainerStyle={{ flexGrow: 1, paddingHorizontal: EDGE, paddingTop: 16, paddingBottom: insets.bottom + 16 }} keyboardShouldPersistTaps="handled" scrollEnabled={step !== 2}>
        <Animated.View key={`s${step}`} entering={motion.entering} exiting={motion.exiting} style={{ flex: 1 }}>
          {step === 1 ? <LevelStep value={lv} onPick={setLv} onNext={() => go(2)} onTest={() => {
            finishOnboarding();
            close("/quiz");
          }} /> : null}
          {step === 2 ? (
            <WriteStep
              onDone={() => {
                if (!wrote) game.addXp(FIRST_XP);
                setWrote(true);
                setStep(3);
              }}
              onSkip={() => go(3)}
            />
          ) : null}
          {step === 3 ? <GoalStep wrote={wrote} goal={goal} setGoal={setGoal} time={time} setTime={setTime} onFinish={() => void finish()} busy={busy} /> : null}
        </Animated.View>
      </ScrollView>
    </View>
  );
}
