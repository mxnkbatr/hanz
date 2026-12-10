import { Image } from "expo-image";
import { router } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { ScrollView, View } from "react-native";
import Animated, {
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ProgressRing, WeekChart } from "@/components/progress";
import { GlassBar, LargeTitle } from "@/components/screen";
import { Appear, haptic, Icon, Tap, Txt } from "@/components/ui";
import { useCards } from "@/lib/cards";
import { levelFromXp, STAGES, useGame, WORLDS, type Stage, type WorldId } from "@/lib/game";
import { useI18n } from "@/lib/i18n";
import { usePrefs } from "@/lib/prefs";
import { radius, shadow, space, useTheme } from "@/theme";

const MASCOT = require("@/assets/images/mascot-hero.png");

/** Zig-zag offsets for the path, like stepping stones. */
const ZIG = [0, 56, 84, 56, 0, -56, -84, -56];

function PlayerCard() {
  const c = useTheme();
  const { t } = useI18n();
  const { xp, streak, totalStars } = useGame();
  const { level, into, need } = levelFromXp(xp);
  const fill = useSharedValue(0);
  useEffect(() => {
    fill.set(withTiming(into / need, { duration: 900 }));
  }, [into, need, fill]);
  const bar = useAnimatedStyle(() => ({ width: `${fill.value * 100}%` }));
  return (
    <Appear style={[{ marginHorizontal: space.xl, borderRadius: radius.xl, backgroundColor: c.ink, padding: space.lg, overflow: "hidden" }, shadow("#000", 14, 30, 0.2)]}>
      <Txt style={{ position: "absolute", right: -18, top: -46, fontSize: 170, lineHeight: 200, fontWeight: "900", color: c.seal, opacity: 0.22 }}>玩</Txt>
      <View style={{ flexDirection: "row", alignItems: "center", gap: space.md }}>
        <ProgressRing value={into / need} size={72} stroke={4} color="#FFB020" track="rgba(127,127,127,0.35)">
          <View style={{ width: 60, height: 60, borderRadius: 30, overflow: "hidden", backgroundColor: "#FBFAF7" }}>
            <Image source={MASCOT} style={{ width: 60, height: 60 }} contentFit="cover" contentPosition={{ top: "-4%", left: "50%" }} />
          </View>
        </ProgressRing>
        <View style={{ flex: 1, gap: 6 }}>
          <Txt v="h2" color={c.bg}>
            {t("g_level").replace("{n}", String(level))}
          </Txt>
          <View style={{ height: 10, borderRadius: 5, backgroundColor: "rgba(127,127,127,0.35)", overflow: "hidden" }}>
            <Animated.View style={[{ height: "100%", borderRadius: 5, backgroundColor: "#FFB020" }, bar]} />
          </View>
          <Txt v="caption" color={c.muted}>
            {t("g_xp_next").replace("{n}", String(need - into))}
          </Txt>
        </View>
      </View>
      <View style={{ flexDirection: "row", gap: space.sm, marginTop: space.lg }}>
        {[
          { ios: "flame.fill", md: "local_fire_department", color: "#FF7A1A", n: t("g_streak").replace("{n}", String(streak)), d: t("g_streak_d") },
          { ios: "star.fill", md: "star", color: "#FFB020", n: String(totalStars), d: t("g_stars") },
          { ios: "bolt.fill", md: "bolt", color: "#5EC8FF", n: String(xp), d: "XP" },
        ].map((s) => (
          <View key={s.d} style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 6, padding: 10, borderRadius: radius.md, backgroundColor: "rgba(127,127,127,0.18)" }}>
            <Icon ios={s.ios as never} md={s.md as never} size={18} color={s.color} />
            <View>
              <Txt v="h3" color={c.bg} style={{ fontSize: 15, lineHeight: 18 }}>
                {s.n}
              </Txt>
              <Txt v="caption" color={c.muted} style={{ fontSize: 10, lineHeight: 12 }}>
                {s.d}
              </Txt>
            </View>
          </View>
        ))}
      </View>
    </Appear>
  );
}

function ModeCard({ title, sub, ios, md, color, onPress, delay, badge }: { title: string; sub: string; ios: string; md: string; color: string; onPress: () => void; delay: number; badge?: string }) {
  const c = useTheme();
  return (
    <Appear index={delay / 60} style={{ width: 168 }}>
      <Tap onPress={onPress} style={[{ height: 150, borderRadius: radius.lg, padding: space.md, backgroundColor: color, overflow: "hidden", justifyContent: "space-between" }, shadow(color, 10, 22, 0.3)]}>
        <View style={{ position: "absolute", right: -18, bottom: -18, opacity: 0.25 }}>
          <Icon ios={ios as never} md={md as never} size={110} color="#fff" />
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: "rgba(255,255,255,0.25)", alignItems: "center", justifyContent: "center" }}>
            <Icon ios={ios as never} md={md as never} size={22} color="#fff" />
          </View>
          {badge ? (
            <View style={{ paddingHorizontal: 9, paddingVertical: 4, borderRadius: radius.pill, backgroundColor: "#fff" }}>
              <Txt v="caption" color={color} style={{ fontWeight: "900" }}>
                {badge}
              </Txt>
            </View>
          ) : null}
        </View>
        <View>
          <Txt v="h3" color="#fff">
            {title}
          </Txt>
          <Txt v="caption" color="rgba(255,255,255,0.85)" numberOfLines={2}>
            {sub}
          </Txt>
        </View>
      </Tap>
      <View style={{ height: 0, backgroundColor: c.bg }} />
    </Appear>
  );
}

/** One stepping stone: done (gold stars), current (pulsing, mascot alongside) or locked. */
function StageNode({ stage, state, stars, offset, onPress }: { stage: Stage; state: "done" | "current" | "locked"; stars: number; offset: number; onPress: () => void }) {
  const c = useTheme();
  const { t } = useI18n();
  const pulse = useSharedValue(1);
  useEffect(() => {
    if (state === "current") pulse.set(withRepeat(withSequence(withTiming(1.18, { duration: 700 }), withTiming(1, { duration: 700 })), -1));
  }, [state, pulse]);
  const ring = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }], opacity: 2 - pulse.value * 1.4 }));
  const fill = state === "locked" ? c.cardAlt : c.seal;
  return (
    <View style={{ alignItems: "center", transform: [{ translateX: offset }], marginBottom: 14 }}>
      {state === "current" ? (
        <Animated.View style={[{ position: "absolute", top: -8, width: 92, height: 92, borderRadius: 46, borderWidth: 4, borderColor: c.seal }, ring]} />
      ) : null}
      <Tap
        onPress={onPress}
        hapticOff
        scaleTo={0.9}
        style={[
          { width: 76, height: 76, borderRadius: 38, backgroundColor: fill, alignItems: "center", justifyContent: "center", borderBottomWidth: 6, borderBottomColor: state === "locked" ? c.line : c.sealDeep },
          state !== "locked" ? shadow(c.seal, 8, 18, 0.3) : undefined,
        ]}
      >
        {state === "locked" ? (
          <Icon ios="lock.fill" md="lock" size={24} color={c.muted} />
        ) : state === "done" && stars === 3 ? (
          <Icon ios="crown.fill" md="workspace_premium" size={30} color="#FFD35C" />
        ) : (
          <Txt style={{ fontSize: 28, lineHeight: 34, fontWeight: "900", color: "#fff" }}>{stage.index + 1}</Txt>
        )}
      </Tap>
      <View style={{ flexDirection: "row", gap: 2, marginTop: 6, height: 16 }}>
        {state !== "locked"
          ? [0, 1, 2].map((i) => (
              <Txt key={i} style={{ fontSize: 15, lineHeight: 17, color: i < stars ? "#FFB020" : c.cardAlt }}>
                ★
              </Txt>
            ))
          : null}
      </View>
      {state === "current" ? (
        <View style={{ position: "absolute", left: offset > 0 ? -112 : 92, top: -10, alignItems: "center" }}>
          <Image source={MASCOT} style={{ width: 96, height: 96 }} contentFit="contain" />
          <View style={{ marginTop: -6, paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill, backgroundColor: c.ink }}>
            <Txt v="caption" color={c.bg} style={{ fontWeight: "900" }}>
              {t("g_start")}!
            </Txt>
          </View>
        </View>
      ) : null}
    </View>
  );
}

export default function Play() {
  const c = useTheme();
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const game = useGame();
  const cards = useCards();
  const { level: placement } = usePrefs();
  const y = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    y.value = e.contentOffset.y;
  });

  // Open on the furthest world the player has reached.
  const reached = useMemo(() => {
    let w: WorldId = "hsk1";
    for (const id of WORLDS) if (game.isUnlocked(STAGES[id][0], placement)) w = id;
    return w;
  }, [game, placement]);
  const [world, setWorld] = useState<WorldId | null>(null);
  const shown = world ?? reached;
  const stages = STAGES[shown];
  const currentIdx = stages.findIndex((s) => game.isUnlocked(s, placement) && !(game.stars[s.id] > 0));

  const open = (s: Stage) => {
    if (!game.isUnlocked(s, placement)) {
      haptic.error();
      return;
    }
    haptic.soft();
    router.push({ pathname: "/game/[id]", params: { id: s.id } });
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Animated.ScrollView onScroll={onScroll} scrollEventThrottle={16} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: insets.top + 24, paddingBottom: 150 }}>
        <LargeTitle title={t("g_tab")} y={y} />
        <PlayerCard />
        <View style={{ marginTop: space.lg }}>
          <WeekChart />
        </View>

        <Txt v="h2" style={{ marginHorizontal: space.xl, marginTop: space.xxl, marginBottom: space.md }}>
          {t("g_modes")}
        </Txt>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: space.xl, gap: space.md, paddingBottom: space.md }}>
          <ModeCard
            title={t("c_title")}
            sub={t("c_sub")}
            ios="rectangle.stack.fill"
            md="style"
            color="#0EA5A4"
            delay={0}
            badge={cards.dueCount ? t("c_due").replace("{n}", String(cards.dueCount)) : undefined}
            onPress={() => router.push("/game/cards")}
          />
          <ModeCard title={t("t_title")} sub={t("t_sub")} ios="waveform" md="graphic_eq" color="#E3262B" delay={30} badge="NEW" onPress={() => router.push("/game/tones")} />
          <ModeCard
            title={t("w_title")}
            sub={t("w_sub")}
            ios="pencil.and.scribble"
            md="draw"
            color={c.ink === "#121110" ? "#121110" : "#2A2522"}
            delay={20}
            onPress={() => router.push("/game/write")}
          />
          <ModeCard
            title={t("g_speed")}
            sub={game.bestSpeed ? t("g_best").replace("{n}", String(game.bestSpeed)) : t("g_speed_d")}
            ios="bolt.fill"
            md="bolt"
            color="#F08C00"
            delay={80}
            onPress={() => router.push("/game/speed")}
          />
          <ModeCard
            title={t("g_match")}
            sub={game.bestMatch ? t("g_best").replace("{n}", `${game.bestMatch}s`) : t("g_match_d")}
            ios="square.grid.2x2.fill"
            md="grid_view"
            color="#7C4DDB"
            delay={140}
            onPress={() => router.push("/game/match")}
          />
          <ModeCard title={t("g_place")} sub={t("g_place_d")} ios="chart.bar.fill" md="bar_chart" color={c.seal} delay={200} onPress={() => router.push("/quiz")} />
        </ScrollView>

        <Txt v="h2" style={{ marginHorizontal: space.xl, marginTop: space.xl, marginBottom: space.md }}>
          {t("g_map")}
        </Txt>
        {/* World picker */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: space.xl, gap: space.sm }}>
          {WORLDS.map((w) => {
            const open = game.isUnlocked(STAGES[w][0], placement);
            const on = w === shown;
            const got = STAGES[w].reduce((a, s) => a + (game.stars[s.id] ?? 0), 0);
            return (
              <Tap
                key={w}
                onPress={() => (open ? setWorld(w) : haptic.error())}
                style={{ flexDirection: "row", alignItems: "center", gap: 6, height: 40, paddingHorizontal: 14, borderRadius: radius.pill, backgroundColor: on ? c.ink : c.card, borderWidth: on ? 0 : 1, borderColor: c.line, opacity: open ? 1 : 0.55 }}
              >
                {!open ? <Icon ios="lock.fill" md="lock" size={12} color={on ? c.bg : c.muted} /> : null}
                <Txt v="small" color={on ? c.bg : c.ink} style={{ fontWeight: "800" }}>
                  {w.toUpperCase()}
                </Txt>
                {open ? (
                  <Txt v="caption" color={on ? "#FFB020" : c.muted}>
                    ★{got}
                  </Txt>
                ) : null}
              </Tap>
            );
          })}
        </ScrollView>

        {/* Stepping-stone path */}
        <View style={{ marginTop: space.xxl, alignItems: "center" }}>
          {stages.map((s, i) => {
            const stars = game.stars[s.id] ?? 0;
            const state = stars > 0 ? "done" : game.isUnlocked(s, placement) ? "current" : "locked";
            return (
              <Appear key={`${shown}-${s.id}`} index={i}>
                <StageNode stage={s} stars={stars} state={i === currentIdx ? "current" : state === "current" ? "done" : state} offset={ZIG[i % ZIG.length]} onPress={() => open(s)} />
              </Appear>
            );
          })}
        </View>
      </Animated.ScrollView>
      <GlassBar title={t("g_tab")} y={y} />
    </View>
  );
}
