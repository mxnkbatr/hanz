import { Image } from "expo-image";
import { router } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { ScrollView, useColorScheme, View } from "react-native";
import Swipeable from "react-native-gesture-handler/ReanimatedSwipeable";
import Animated, { FadeIn, FadeOut, LinearTransition, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { RoundButton } from "@/components/header";
import { useNextStage } from "@/components/progress";
import { haptic, Icon, Tap, Txt } from "@/components/ui";
import { useGame } from "@/lib/game";
import { useI18n } from "@/lib/i18n";
import { useHiddenInbox, useInbox, type InboxItem } from "@/lib/inbox";
import { usePrefs } from "@/lib/prefs";
import { dayNumber } from "@/lib/words";
import { hanziSerif, night, shadow, useTheme } from "@/theme";

const MASCOT = require("@/assets/images/mascot-hero.png");
const EDGE = 16;

const KIND: Record<InboxItem["kind"], { ios: string; md: string; color: string }> = {
  cards: { ios: "rectangle.on.rectangle", md: "style", color: "#0F8F82" },
  daily: { ios: "character.book.closed.fill", md: "translate", color: "#0F8F82" },
  news: { ios: "newspaper.fill", md: "newspaper", color: "#E5262B" },
  start: { ios: "calendar.badge.clock", md: "event", color: "#C2410C" },
  seats: { ios: "person.badge.plus", md: "person_add", color: "#C2410C" },
  game: { ios: "gamecontroller.fill", md: "sports_esports", color: "#141414" },
};

const FILTERS = [
  { id: "all", kinds: ["cards", "daily", "news", "start", "seats", "game"] },
  { id: "course", kinds: ["start", "seats"] },
  { id: "game", kinds: ["cards", "daily", "game"] },
  { id: "news", kinds: ["news"] },
] as const;
type FilterId = (typeof FILTERS)[number]["id"];

type Group = "soon" | "today" | "yesterday" | "week" | "older";
const GROUPS: Group[] = ["soon", "today", "yesterday", "week", "older"];
const MN_WEEKDAYS = ["Ням", "Даваа", "Мягмар", "Лхагва", "Пүрэв", "Баасан", "Бямба"];
const EN_WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** Local day number of a timestamp. */
const dayOf = (ms: number) => Math.floor((ms - new Date(ms).getTimezoneOffset() * 60_000) / 86_400_000);

function groupOf(at: number): Group {
  if (!at) return "older";
  const d = dayOf(at) - dayOf(Date.now());
  if (d > 0) return "soon";
  if (d === 0) return "today";
  if (d === -1) return "yesterday";
  if (d > -7) return "week";
  return "older";
}

/** 09:00, "2 h ago", "Yesterday", a weekday, or the date. */
function useWhen() {
  const { t, lang } = useI18n();
  return (at: number) => {
    if (!at) return "";
    const g = groupOf(at);
    const date = new Date(at);
    if (g === "soon") return t("i_in").replace("{n}", String(dayOf(at) - dayOf(Date.now())));
    if (g === "today") {
      if (date.getHours() === 0 && date.getMinutes() === 0) return t("i_today");
      const h = (Date.now() - at) / 3_600_000;
      if (h >= 1 && h < 6) return t("i_hours").replace("{n}", String(Math.floor(h)));
      return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
    }
    if (g === "yesterday") return t("i_yesterday");
    if (g === "week") return (lang === "mn" ? MN_WEEKDAYS : EN_WEEKDAYS)[date.getDay()];
    return date.toISOString().slice(0, 10).replace(/-/g, ".");
  };
}

/* ------------------------------------------------------------------ streak */

/** Shown only when nothing has been played today. */
function StreakCard() {
  const c = useTheme();
  const { t } = useI18n();
  const dark = useColorScheme() === "dark";
  const { lastDay, streak } = useGame();
  const next = useNextStage();
  const glow = useSharedValue(1);
  useEffect(() => {
    glow.set(withRepeat(withSequence(withTiming(1.12, { duration: 900 }), withTiming(1, { duration: 900 })), -1));
  }, [glow]);
  const ring = useAnimatedStyle(() => ({ transform: [{ scale: glow.value }], opacity: 1.5 - glow.value }));
  const today = dayNumber();
  if (lastDay === today) return null;
  const alive = streak > 0 && lastDay === today - 1;
  const n = alive ? streak + 1 : 1;
  return (
    <View style={[{ marginHorizontal: EDGE, borderRadius: 26, padding: 16, gap: 16, overflow: "hidden", backgroundColor: dark ? night.raised : night.bg, borderWidth: dark ? 1 : 0, borderColor: night.line }, shadow("#000", 12, 28, dark ? 0 : 0.18)]}>
      <Txt style={{ position: "absolute", right: -16, top: -30, fontSize: 170, lineHeight: 200, fontWeight: "900", fontFamily: hanziSerif, color: "rgba(245,158,11,0.13)" }}>汉</Txt>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
        <View style={{ width: 64, height: 64, alignItems: "center", justifyContent: "center" }}>
          <Animated.View style={[{ position: "absolute", width: 64, height: 64, borderRadius: 20, backgroundColor: "rgba(245,158,11,0.3)" }, ring]} />
          <View style={{ width: 56, height: 56, borderRadius: 18, backgroundColor: "#F59E0B", alignItems: "center", justifyContent: "center" }}>
            <Icon ios="flame.fill" md="local_fire_department" size={26} color="#fff" />
          </View>
        </View>
        <View style={{ flex: 1, gap: 3 }}>
          <Txt style={{ fontSize: 11, lineHeight: 14, fontWeight: "900", letterSpacing: 1.4, textTransform: "uppercase" }} color="#F59E0B">
            {t("i_streak_tag")}
          </Txt>
          <Txt color="#fff" style={{ fontSize: 17, lineHeight: 22, fontWeight: "900" }}>
            {alive ? t("i_streak_t") : t("i_streak_t0")}
          </Txt>
          <Txt v="small" color={night.muted}>
            {t("i_streak_d").replace("{n}", String(n))}
          </Txt>
        </View>
      </View>
      <Tap
        onPress={() => (next ? router.push({ pathname: "/game/[id]", params: { id: next.id } }) : router.navigate("/play"))}
        scaleTo={0.97}
        accessibilityRole="button"
        style={[{ height: 52, borderRadius: 18, backgroundColor: c.seal, alignItems: "center", justifyContent: "center" }, shadow(c.seal, 10, 22, 0.3)]}
      >
        <Txt v="h3" color="#fff">
          {t("i_streak_btn")}
        </Txt>
      </Tap>
    </View>
  );
}

/* ------------------------------------------------------------------ row */

function Row({ item, unread, onOpen, onDelete }: { item: InboxItem; unread: boolean; onOpen: () => void; onDelete: () => void }) {
  const c = useTheme();
  const { t } = useI18n();
  const dark = useColorScheme() === "dark";
  const when = useWhen();
  const k = KIND[item.kind];
  const iconBg = item.kind === "game" && dark ? "#2A2A2F" : k.color;
  return (
    <Swipeable
      friction={2}
      rightThreshold={60}
      overshootRight={false}
      onSwipeableOpen={(dir) => dir === "left" && onDelete()}
      renderRightActions={() => (
        <View style={{ width: 96, marginLeft: 8, borderRadius: 22, backgroundColor: c.seal, alignItems: "center", justifyContent: "center", gap: 4 }}>
          <Icon ios="trash.fill" md="delete" size={20} color="#fff" />
          <Txt v="caption" color="#fff" style={{ fontWeight: "800" }}>
            {t("i_delete")}
          </Txt>
        </View>
      )}
    >
      <View style={[{ borderRadius: 22, backgroundColor: unread ? (dark ? "#2A1B1B" : "#FFF6F4") : c.card, borderWidth: dark && !unread ? 1 : 0, borderColor: c.line }, unread ? null : shadow("#000", 6, 18, dark ? 0 : 0.05)]}>
        {unread ? <View style={{ position: "absolute", left: 8, top: 36, width: 8, height: 8, borderRadius: 4, backgroundColor: c.seal }} /> : null}
        <Tap onPress={onOpen} scaleTo={0.98} accessibilityRole="button" accessibilityLabel={item.title} style={{ flexDirection: "row", gap: 14, paddingVertical: 16, paddingLeft: 20, paddingRight: 16 }}>
          <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: iconBg, alignItems: "center", justifyContent: "center" }}>
            <Icon ios={k.ios as never} md={k.md as never} size={20} color="#fff" />
          </View>
          <View style={{ flex: 1, gap: 3 }}>
            <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 8 }}>
              <Txt numberOfLines={2} style={{ flex: 1, fontSize: 14, lineHeight: 19, fontWeight: "800" }}>
                {item.title}
              </Txt>
              <Txt v="caption" muted style={{ fontSize: 11, marginTop: 2, fontWeight: "600" }}>
                {when(item.at)}
              </Txt>
            </View>
            {item.body ? (
              <Txt v="small" muted numberOfLines={2}>
                {item.body}
              </Txt>
            ) : null}
          </View>
        </Tap>
        {item.action ? (
          <Tap
            onPress={onOpen}
            scaleTo={0.96}
            accessibilityRole="button"
            style={{ alignSelf: "flex-start", marginLeft: 78, marginTop: -6, marginBottom: 16, paddingHorizontal: 16, height: 36, borderRadius: 12, justifyContent: "center", backgroundColor: dark ? "#2A2A2F" : night.bg }}
          >
            <Txt v="small" color="#fff" style={{ fontWeight: "800" }}>
              {item.action}
            </Txt>
          </Tap>
        ) : null}
      </View>
    </Swipeable>
  );
}

/* ------------------------------------------------------------------ screen */

/** The bell's list: back and settings, tabs with unread counts, a streak warning, and grouped cards. */
export default function Notifications() {
  const c = useTheme();
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const { items } = useInbox();
  const { hide } = useHiddenInbox();
  const { seen, markSeen } = usePrefs();
  const next = useNextStage();
  const [filter, setFilter] = useState<FilterId>("all");

  const isUnread = (id: string) => !seen.includes(id);
  const inFilter = (f: (typeof FILTERS)[number], i: InboxItem) => (f.kinds as readonly string[]).includes(i.kind);
  const active = FILTERS.find((f) => f.id === filter)!;
  const shown = useMemo(() => items.filter((i) => inFilter(active, i)), [items, active]);
  const unread = items.filter((i) => isUnread(i.id)).length;
  const groups = GROUPS.map((g) => ({ g, list: shown.filter((i) => groupOf(i.at) === g) })).filter((x) => x.list.length);

  const open = (it: InboxItem) => {
    markSeen([it.id]);
    haptic.tap();
    router.push(it.href);
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: c.bg }} contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + 32, gap: 14 }} showsVerticalScrollIndicator={false}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", paddingHorizontal: EDGE }}>
        <RoundButton onPress={() => (router.canGoBack() ? router.back() : router.navigate("/"))} label={t("i_back")}>
          <Icon ios="chevron.left" md="arrow_back" size={18} color={c.ink} />
        </RoundButton>
        <RoundButton onPress={() => router.navigate("/profile")} label={t("i_settings")}>
          <Icon ios="gearshape" md="settings" size={19} color={c.ink} />
        </RoundButton>
      </View>

      <View style={{ paddingHorizontal: EDGE, flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", gap: 12 }}>
        <View style={{ flex: 1 }}>
          <Txt style={{ fontSize: 30, lineHeight: 36, fontWeight: "900", letterSpacing: -0.5 }}>{t("a_inbox")}</Txt>
          <Txt v="small" muted>
            {unread ? t("i_new_n").replace("{n}", String(unread)) : t("i_none_new")}
          </Txt>
        </View>
        {unread ? (
          <Tap
            onPress={() => {
              markSeen(items.map((i) => i.id));
              haptic.soft();
            }}
            accessibilityRole="button"
            style={{ paddingVertical: 4 }}
          >
            <Txt v="small" color={c.seal} style={{ fontWeight: "800" }}>
              {t("i_mark")}
            </Txt>
          </Tap>
        ) : null}
      </View>

      {/* Tabs with unread counts */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: EDGE, gap: 8 }}>
        {FILTERS.map((f) => {
          const on = f.id === filter;
          const n = items.filter((i) => inFilter(f, i) && isUnread(i.id)).length;
          return (
            <Tap
              key={f.id}
              onPress={() => setFilter(f.id)}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 18, height: 44, borderRadius: 999, backgroundColor: on ? c.seal : c.card, borderWidth: on ? 0 : 1, borderColor: c.line }}
            >
              <Txt v="small" color={on ? "#fff" : c.ink} style={{ fontWeight: "800" }}>
                {t(`i_f_${f.id}`)}
              </Txt>
              {n ? (
                <View style={{ minWidth: 20, height: 20, paddingHorizontal: 5, borderRadius: 10, alignItems: "center", justifyContent: "center", backgroundColor: on ? "#fff" : c.seal }}>
                  <Txt style={{ fontSize: 11, lineHeight: 13, fontWeight: "900" }} color={on ? c.seal : "#fff"}>
                    {n}
                  </Txt>
                </View>
              ) : null}
            </Tap>
          );
        })}
      </ScrollView>

      {filter === "all" || filter === "game" ? <StreakCard /> : null}

      {groups.length === 0 ? (
        <Animated.View entering={FadeIn} style={{ alignItems: "center", gap: 12, paddingVertical: 32, paddingHorizontal: 32 }}>
          <View style={{ width: 120, height: 120, borderRadius: 60, overflow: "hidden", backgroundColor: c.sealSoft }}>
            <Image source={MASCOT} style={{ width: 120, height: 120 }} contentFit="cover" contentPosition={{ top: "0%", left: "50%" }} />
          </View>
          <Txt v="h3" style={{ textAlign: "center" }}>
            {t("i_empty2")}
          </Txt>
          <Tap
            onPress={() => (next ? router.push({ pathname: "/game/[id]", params: { id: next.id } }) : router.navigate("/play"))}
            scaleTo={0.97}
            accessibilityRole="button"
            style={{ marginTop: 4, height: 46, paddingHorizontal: 22, borderRadius: 16, backgroundColor: c.seal, justifyContent: "center" }}
          >
            <Txt v="h3" color="#fff" style={{ fontSize: 15 }}>
              {t("i_start")}
            </Txt>
          </Tap>
        </Animated.View>
      ) : (
        groups.map(({ g, list }) => (
          <View key={g} style={{ gap: 10, paddingHorizontal: EDGE }}>
            <Txt style={{ marginTop: 6, marginLeft: 4, fontSize: 12, lineHeight: 15, fontWeight: "800", letterSpacing: 1.4, textTransform: "uppercase" }} color={c.muted}>
              {t(`i_g_${g}`)}
            </Txt>
            {list.map((it) => (
              <Animated.View key={it.id} layout={LinearTransition} exiting={FadeOut.duration(160)}>
                <Row
                  item={it}
                  unread={isUnread(it.id)}
                  onOpen={() => open(it)}
                  onDelete={() => {
                    haptic.soft();
                    markSeen([it.id]);
                    hide(it.id);
                  }}
                />
              </Animated.View>
            ))}
          </View>
        ))
      )}

      {groups.length ? (
        <Txt v="caption" muted style={{ textAlign: "center", marginTop: 10, paddingHorizontal: 32 }}>
          {t("i_purge")}
        </Txt>
      ) : null}
    </ScrollView>
  );
}
