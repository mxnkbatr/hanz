import { useRef, useState } from "react";
import { router } from "expo-router";
import { ScrollView, View } from "react-native";
import Animated, { FadeInDown, FadeOut, useAnimatedRef, useAnimatedScrollHandler, useSharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Adventure } from "@/components/adventure";
import { AppBrandRow } from "@/components/header";
import { PlayerCard, WeekXp } from "@/components/play-top";
import { GlassBar } from "@/components/screen";
import { Appear, Icon, Tap, Txt } from "@/components/ui";
import { useCards } from "@/lib/cards";
import { useGame } from "@/lib/game";
import { useI18n } from "@/lib/i18n";
import { night, radius, shadow, space, useTheme } from "@/theme";

const EDGE = 16;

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

/** Play: player card, daily quests, game modes, the adventure path, and the week's XP. */
export default function Play() {
  const c = useTheme();
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const game = useGame();
  const cards = useCards();
  const scroll = useAnimatedRef<Animated.ScrollView>();
  const y = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    y.value = e.contentOffset.y;
  });

  // Scroll once to the current stage when the path first lays out.
  const pathY = useRef(0);
  const scrolled = useRef(false);
  const toCurrent = (stageY: number) => {
    if (scrolled.current || !pathY.current) return;
    scrolled.current = true;
    setTimeout(() => scroll.current?.scrollTo({ y: Math.max(0, pathY.current + stageY - 260), animated: true }), 500);
  };

  const [toast, setToast] = useState<{ id: number; msg: string } | null>(null);
  const show = (msg: string) => {
    const id = Date.now();
    setToast({ id, msg });
    setTimeout(() => setToast((cur) => (cur?.id === id ? null : cur)), 1800);
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Animated.ScrollView
        ref={scroll}
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: 110 + insets.bottom, gap: 14 }}
      >
        <View style={{ paddingHorizontal: EDGE }}>
          <AppBrandRow />
        </View>
        <Txt style={{ paddingHorizontal: EDGE, marginTop: 6, fontSize: 30, lineHeight: 36, fontWeight: "900", letterSpacing: -0.5 }}>{t("g_tab")}</Txt>

        <PlayerCard />

        <Txt v="h2" style={{ paddingHorizontal: EDGE, marginTop: 10 }}>
          {t("g_modes")}
        </Txt>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: EDGE, gap: space.md, paddingBottom: space.md }}>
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

        <View style={{ marginTop: 14 }} onLayout={(e) => (pathY.current = e.nativeEvent.layout.y)}>
          <Adventure onCurrentY={toCurrent} onToast={show} />
        </View>

        <WeekXp />
      </Animated.ScrollView>
      <GlassBar title={t("g_tab")} y={y} />

      {toast ? (
        <Animated.View
          key={toast.id}
          entering={FadeInDown.duration(180)}
          exiting={FadeOut.duration(180)}
          pointerEvents="none"
          style={{ position: "absolute", left: 32, right: 32, bottom: 120 + insets.bottom, alignItems: "center" }}
        >
          <View style={{ paddingHorizontal: 16, paddingVertical: 10, borderRadius: 999, backgroundColor: night.bg }}>
            <Txt v="small" color="#fff" style={{ fontWeight: "800" }}>
              {toast.msg}
            </Txt>
          </View>
        </Animated.View>
      ) : null}
    </View>
  );
}
