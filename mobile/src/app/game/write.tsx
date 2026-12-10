import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState, type ComponentRef } from "react";
import { ActivityIndicator, ScrollView, useWindowDimensions, View } from "react-native";
import Animated, { FadeIn, FadeInDown, ZoomIn } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { speakChinese } from "@/components/daily-hanzi";
import { Confetti, GameTopBar, StarRow } from "@/components/game-ui";
import { HanziCanvas, type CanvasMode } from "@/components/hanzi-canvas";
import { StampBurst } from "@/components/stamp";
import { Button, haptic, Icon, Tap, Txt } from "@/components/ui";
import { useGame } from "@/lib/game";
import { useI18n } from "@/lib/i18n";
import { loadChar, prefetch, WRITE_CHARS, type CharData } from "@/lib/strokes";
import { radius, space, useTheme } from "@/theme";

const starsFor = (mistakes: number) => (mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1);
const sid = (ch: string) => `write-${ch}`;

/** Write hanzi: watch the stroke order, then trace it; each stroke is checked as you go. */
export default function WritePractice() {
  const c = useTheme();
  const { t, lang } = useI18n();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const game = useGame();

  // Open on the first character without stars.
  // Opened from «Өдрийн ханз»: that word's characters come first.
  const params = useLocalSearchParams<{ chars?: string; pinyin?: string; meaning?: string }>();
  const [list] = useState(() => {
    const extra = [...(params.chars ?? "")]
      .filter((ch, i, all) => all.indexOf(ch) === i && !WRITE_CHARS.some((w) => w.ch === ch))
      .map((ch) => ({ ch, pinyin: params.pinyin ?? "", mn: params.meaning ?? "", en: params.meaning ?? "" }));
    return [...extra, ...WRITE_CHARS];
  });
  const [index, setIndex] = useState(() => {
    const first = params.chars ? list.findIndex((w) => w.ch === [...params.chars!][0]) : -1;
    return first >= 0 ? first : Math.max(0, list.findIndex((w) => !(game.stars[sid(w.ch)] > 0)));
  });
  const item = list[index];
  const [data, setData] = useState<CharData | null>(null);
  const [failed, setFailed] = useState(false);
  const [mode, setMode] = useState<CanvasMode>("watch");
  const [ghost, setGhost] = useState(true);
  const [play, setPlay] = useState(0);
  const [written, setWritten] = useState(0);
  const [feedback, setFeedback] = useState<{ ok: boolean; id: number } | null>(null);
  const [done, setDone] = useState<{ stars: number; xp: number; mistakes: number } | null>(null);
  const chips = useRef<ComponentRef<typeof ScrollView>>(null);

  const size = Math.min(width - space.xl * 2, 340);

  useEffect(() => {
    let alive = true;
    loadChar(item.ch).then(
      (d) => alive && setData(d),
      () => alive && setFailed(true),
    );
    prefetch(list.slice(index + 1, index + 4).map((w) => w.ch));
    return () => {
      alive = false;
    };
  }, [item.ch, index, list]);

  const go = (i: number) => {
    haptic.tap();
    // Fresh card: nothing loaded, nothing written, start by watching.
    setData(null);
    setFailed(false);
    setDone(null);
    setWritten(0);
    setMode("watch");
    setIndex(i);
    chips.current?.scrollTo({ x: Math.max(0, i * 58 - 120), animated: true });
  };

  const onStroke = (ok: boolean, i: number) => {
    setFeedback({ ok, id: Date.now() });
    if (ok) {
      haptic.soft();
      setWritten(i + 1);
    } else haptic.error();
  };

  const onDone = (mistakes: number) => {
    const stars = starsFor(mistakes);
    const xp = 10 + stars * 10;
    game.finishStage(sid(item.ch), stars);
    game.addXp(xp);
    haptic.success();
    speakChinese(item.ch);
    setTimeout(() => setDone({ stars, xp, mistakes }), 450);
  };

  const n = data?.strokes.length ?? 0;
  const meaning = lang === "mn" ? item.mn : item.en;

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top + space.sm, paddingBottom: insets.bottom + space.md }}>
      {done ? <Confetti count={45} /> : null}
      {done ? <StampBurst fire={1} glyph={item.ch} size={140} hold={1000} caption={`+${done.xp} XP`} /> : null}
      <GameTopBar onClose={() => router.dismissTo("/play")}>
        <View style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 6 }}>
          <Icon ios="pencil.and.scribble" md="draw" size={16} color={c.seal} />
          <Txt v="h3">{t("w_title")}</Txt>
        </View>
        <Txt v="caption" muted>
          {index + 1}/{list.length}
        </Txt>
      </GameTopBar>

      {/* Character picker */}
      <ScrollView ref={chips} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: space.xl, gap: 8, paddingVertical: space.sm }} style={{ flexGrow: 0 }}>
        {list.map((w, i) => {
          const on = i === index;
          const st = game.stars[sid(w.ch)] ?? 0;
          return (
            <Tap key={w.ch} onPress={() => go(i)} hapticOff style={{ width: 50, height: 58, borderRadius: 14, alignItems: "center", justifyContent: "center", backgroundColor: on ? c.seal : c.card, borderWidth: on ? 0 : 1, borderColor: c.line }}>
              <Txt style={{ fontSize: 22, lineHeight: 26, fontWeight: "800" }} color={on ? "#fff" : c.ink}>
                {w.ch}
              </Txt>
              <Txt style={{ fontSize: 9, lineHeight: 11 }} color={on ? "#FFE08A" : st ? "#FFB020" : c.cardAlt}>
                {"★".repeat(Math.max(st, 0)) || "·"}
              </Txt>
            </Tap>
          );
        })}
      </ScrollView>

      {/* Word card */}
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: space.md, marginTop: space.sm }}>
        <Txt v="h2" style={{ fontStyle: "italic" }}>
          {item.pinyin}
        </Txt>
        <Txt v="body" muted>
          {meaning}
        </Txt>
        <Tap onPress={() => speakChinese(item.ch)} style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: c.sealSoft, alignItems: "center", justifyContent: "center" }}>
          <Icon ios="speaker.wave.2.fill" md="volume_up" size={16} color={c.seal} />
        </Tap>
      </View>

      {/* Canvas */}
      <View style={{ alignItems: "center", marginTop: space.md }}>
        {data ? (
          <Animated.View key={item.ch} entering={ZoomIn.springify().damping(14)}>
            <HanziCanvas key={`${item.ch}-${mode}-${play}`} data={data} size={size} mode={mode} ghost={ghost} playKey={play} onStroke={onStroke} onDone={onDone} />
          </Animated.View>
        ) : (
          <View style={{ width: size, height: size, borderRadius: 24, backgroundColor: c.card, alignItems: "center", justifyContent: "center", padding: space.xl }}>
            {failed ? (
              <Txt v="small" muted style={{ textAlign: "center" }}>
                {t("w_offline")}
              </Txt>
            ) : (
              <ActivityIndicator color={c.seal} />
            )}
          </View>
        )}
        {feedback ? (
          <Animated.View key={feedback.id} entering={ZoomIn.springify().damping(9)} style={{ position: "absolute", top: -10, right: (width - size) / 2 - 6, paddingHorizontal: 12, paddingVertical: 5, borderRadius: radius.pill, backgroundColor: feedback.ok ? c.success : c.seal }}>
            <Txt v="caption" color="#fff" style={{ fontWeight: "900" }}>
              {feedback.ok ? t("w_good") : t("w_try")}
            </Txt>
          </Animated.View>
        ) : null}
      </View>

      {/* Status line */}
      <View style={{ alignItems: "center", marginTop: space.md, height: 22 }}>
        {data && !done ? (
          <Txt v="small" muted>
            {mode === "watch" ? t("w_watch_d") : t("w_stroke").replace("{i}", String(Math.min(written + 1, n))).replace("{n}", String(n))}
          </Txt>
        ) : null}
      </View>

      <View style={{ flex: 1 }} />

      {done ? (
        <Animated.View entering={FadeInDown.springify().damping(16)} style={{ marginHorizontal: space.xl, padding: space.lg, gap: space.md, borderRadius: radius.xl, backgroundColor: c.card, alignItems: "center" }}>
          <Txt v="h2">{t("w_done")}</Txt>
          <StarRow stars={done.stars} size={34} />
          <Animated.View entering={FadeIn.delay(600)}>
            <Txt v="h3" color="#F08C00">
              +{done.xp} XP · {t("w_mistakes")}: {done.mistakes}
            </Txt>
          </Animated.View>
          <View style={{ flexDirection: "row", gap: space.sm, alignSelf: "stretch" }}>
            <Button
              tone="ghost"
              title={t("g_retry")}
              style={{ flex: 1 }}
              onPress={() => {
                setDone(null);
                setWritten(0);
                setPlay(play + 1);
              }}
            />
            {index + 1 < list.length ? <Button title={t("w_next")} style={{ flex: 1.4 }} onPress={() => go(index + 1)} /> : null}
          </View>
        </Animated.View>
      ) : (
        <View style={{ paddingHorizontal: space.xl, gap: space.md }}>
          {/* Watch / Write */}
          <View style={{ flexDirection: "row", backgroundColor: c.cardAlt, borderRadius: radius.md, padding: 4 }}>
            {(["watch", "write"] as const).map((m) => {
              const on = m === mode;
              return (
                <Tap
                  key={m}
                  onPress={() => {
                    setMode(m);
                    setWritten(0);
                    setPlay(play + 1);
                  }}
                  style={{ flex: 1, height: 44, borderRadius: 12, flexDirection: "row", gap: 6, alignItems: "center", justifyContent: "center", backgroundColor: on ? c.card : "transparent" }}
                >
                  <Icon ios={m === "watch" ? "eye.fill" : "hand.draw.fill"} md={m === "watch" ? "visibility" : "gesture"} size={17} color={on ? c.seal : c.muted} />
                  <Txt v="h3" color={on ? c.ink : c.muted}>
                    {m === "watch" ? t("w_watch") : t("w_write")}
                  </Txt>
                </Tap>
              );
            })}
          </View>
          <View style={{ flexDirection: "row", gap: space.sm }}>
            <Button tone="ghost" title={t("w_replay")} style={{ flex: 1, height: 46 }} icon={<Icon ios="arrow.counterclockwise" md="replay" size={16} />} onPress={() => { setWritten(0); setPlay(play + 1); }} />
            <Button tone={ghost ? "ink" : "ghost"} title={t("w_ghost")} style={{ flex: 1, height: 46 }} icon={<Icon ios={ghost ? "eye" : "eye.slash"} md={ghost ? "visibility" : "visibility_off"} size={16} color={ghost ? c.bg : c.ink} />} onPress={() => setGhost(!ghost)} />
          </View>
          {mode === "watch" ? (
            <Button title={t("w_write")} icon={<Icon ios="hand.draw.fill" md="gesture" size={18} color="#fff" />} onPress={() => { setMode("write"); setWritten(0); setPlay(play + 1); }} />
          ) : null}
        </View>
      )}
    </View>
  );
}
