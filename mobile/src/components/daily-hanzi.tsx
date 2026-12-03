import * as Speech from "expo-speech";
import { LinearGradient } from "expo-linear-gradient";
import { useState } from "react";
import { View } from "react-native";
import Animated, { interpolate, useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";

import { useI18n } from "@/lib/i18n";
import { quizQuestions } from "@/shared";
import { radius, shadow, space, useTheme } from "@/theme";
import { haptic, Icon, Tap, Txt } from "./ui";

/** Words with a meaning to show: the "what does it mean" questions of the HSK quiz. */
const WORDS = quizQuestions.filter((q) => q.kind === "meaning");

/** Same word for everyone on the same day; a new one at midnight. */
function todaysWord() {
  const now = new Date();
  const day = Math.floor((now.getTime() - now.getTimezoneOffset() * 60_000) / 86_400_000);
  return WORDS[day % WORDS.length];
}

export function speakChinese(text: string) {
  Speech.stop();
  Speech.speak(text, { language: "zh-CN", rate: 0.8 });
}

/**
 * «Өдрийн ханз»: the character on the front, tap to flip for pinyin and meaning,
 * the speaker plays it in Mandarin.
 */
export function DailyHanzi() {
  const c = useTheme();
  const { t, lang } = useI18n();
  const [word] = useState(todaysWord);
  const flip = useSharedValue(0);
  const [back, setBack] = useState(false);

  const turn = () => {
    const next = !back;
    setBack(next);
    flip.set(withSpring(next ? 1 : 0, { damping: 16, stiffness: 120, mass: 0.9 }));
    haptic.soft();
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
  const meaning = word.options[word.correct]?.[lang] ?? "";
  const face = { position: "absolute", inset: 0, borderRadius: radius.xl, overflow: "hidden", backfaceVisibility: "hidden" } as const;

  return (
    <View style={{ paddingHorizontal: space.xl }}>
      <Tap onPress={turn} hapticOff scaleTo={0.98} style={[{ height: 188 }, shadow(c.seal, 14, 30, 0.22)]}>
        {/* Front: the character */}
        <Animated.View style={[face, front]}>
          <LinearGradient colors={[c.seal, c.sealDeep]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1, padding: space.xl, flexDirection: "row", alignItems: "center" }}>
            <View style={{ flex: 1, gap: 6 }}>
              <Txt v="label" color="rgba(255,255,255,0.8)">
                {t("a_daily")}
              </Txt>
              <Txt v="h3" color="#fff">
                {t("a_daily_q")}
              </Txt>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 6 }}>
                <Icon ios="hand.tap.fill" md="touch_app" size={14} color="rgba(255,255,255,0.85)" />
                <Txt v="caption" color="rgba(255,255,255,0.85)">
                  {t("a_daily_tap")}
                </Txt>
              </View>
            </View>
            <Txt style={{ fontSize: word.hanzi.length > 1 ? 64 : 96, lineHeight: word.hanzi.length > 1 ? 76 : 110, fontWeight: "900", color: "#fff" }}>{word.hanzi}</Txt>
          </LinearGradient>
        </Animated.View>

        {/* Back: pinyin, meaning, sound */}
        <Animated.View style={[face, { backgroundColor: c.card, borderWidth: 1, borderColor: c.line, padding: space.xl, justifyContent: "center" }, rear]} pointerEvents={back ? "auto" : "none"}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: space.lg }}>
            <Txt style={{ fontSize: 56, lineHeight: 66, fontWeight: "900" }} color={c.seal}>
              {word.hanzi}
            </Txt>
            <View style={{ flex: 1, gap: 4 }}>
              <Txt v="h2" style={{ fontStyle: "italic" }}>
                {word.pinyin}
              </Txt>
              <Txt v="body" color={c.inkSoft}>
                {meaning}
              </Txt>
            </View>
            <Tap
              onPress={() => speakChinese(word.hanzi)}
              style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: c.seal, alignItems: "center", justifyContent: "center" }}
            >
              <Icon ios="speaker.wave.2.fill" md="volume_up" size={22} color="#fff" />
            </Tap>
          </View>
        </Animated.View>
      </Tap>
    </View>
  );
}
