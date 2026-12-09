import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { ScrollView, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { SheetHeader } from "@/components/screen";
import { Appear, haptic, Icon, Tap, Txt } from "@/components/ui";
import { useI18n } from "@/lib/i18n";
import { useInbox, type InboxItem } from "@/lib/inbox";
import { usePrefs } from "@/lib/prefs";
import { ensurePermission, remindersSupported } from "@/lib/reminders";
import { radius, shadow, space, useTheme } from "@/theme";

const MASCOT = require("@/assets/images/mascot-hero.png");

const KIND = {
  daily: { ios: "character.book.closed.fill", md: "translate", color: "#E3262B" },
  news: { ios: "newspaper.fill", md: "newspaper", color: "#2F6FEB" },
  start: { ios: "calendar.badge.clock", md: "event", color: "#8B5CF6" },
  seats: { ios: "flame.fill", md: "local_fire_department", color: "#E08A1E" },
} as const;

const FILTERS = [
  { id: "all", kinds: ["daily", "news", "start", "seats"] },
  { id: "news", kinds: ["news"] },
  { id: "course", kinds: ["start", "seats"] },
  { id: "daily", kinds: ["daily"] },
] as const;
type FilterId = (typeof FILTERS)[number]["id"];

/** "Өнөөдөр", "Өчигдөр", "3 өдрийн өмнө", "2 өдрийн дараа" or the date. */
function useWhen() {
  const { t } = useI18n();
  return (at: number) => {
    if (!at) return "";
    const day = (ms: number) => Math.floor((ms - new Date(ms).getTimezoneOffset() * 60_000) / 86_400_000);
    const d = day(at) - day(Date.now());
    if (d === 0) return t("i_today");
    if (d === -1) return t("i_yesterday");
    if (d < 0 && d > -30) return t("i_ago").replace("{n}", String(-d));
    if (d > 0 && d < 30) return t("i_in").replace("{n}", String(d));
    return new Date(at).toISOString().slice(0, 10).replace(/-/g, ".");
  };
}

function Row({ item, unread }: { item: InboxItem; unread: boolean }) {
  const c = useTheme();
  const when = useWhen();
  const k = KIND[item.kind];
  return (
    <Tap
      scaleTo={0.98}
      onPress={() => {
        router.back();
        router.navigate(item.href);
      }}
      style={[
        { flexDirection: "row", gap: space.md, padding: space.md, borderRadius: radius.lg, backgroundColor: c.card, borderWidth: 1, borderColor: unread ? `${k.color}55` : c.line },
        unread ? shadow(k.color, 6, 16, 0.12) : undefined,
      ]}
    >
      <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: k.color, alignItems: "center", justifyContent: "center" }}>
        <Icon ios={k.ios} md={k.md} size={20} color="#fff" />
      </View>
      <View style={{ flex: 1, gap: 3 }}>
        <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 8 }}>
          <Txt v="h3" numberOfLines={2} style={{ flex: 1, fontWeight: unread ? "800" : "600", fontSize: 15, lineHeight: 20 }}>
            {item.title}
          </Txt>
          <Txt v="caption" muted style={{ fontSize: 11, marginTop: 2 }}>
            {when(item.at)}
          </Txt>
        </View>
        {item.body ? (
          <Txt v="small" muted numberOfLines={2}>
            {item.body}
          </Txt>
        ) : null}
      </View>
      {unread ? <View style={{ position: "absolute", top: 10, left: 10, width: 10, height: 10, borderRadius: 5, backgroundColor: c.seal, borderWidth: 2, borderColor: c.card }} /> : null}
    </Tap>
  );
}

function SectionLabel({ text, count }: { text: string; count: number }) {
  const c = useTheme();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: space.md, marginBottom: 2, marginHorizontal: 4 }}>
      <Txt v="label" muted>
        {text}
      </Txt>
      <View style={{ paddingHorizontal: 7, paddingVertical: 1, borderRadius: radius.pill, backgroundColor: c.cardAlt }}>
        <Txt v="caption" muted style={{ fontSize: 11 }}>
          {count}
        </Txt>
      </View>
      <View style={{ flex: 1, height: 1, backgroundColor: c.line }} />
    </View>
  );
}

/** The bell's list: filters, new vs earlier, a reminder nudge, and a friendly empty state. */
export default function Notifications() {
  const c = useTheme();
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const { items } = useInbox();
  const { seen, markSeen, reminder, setReminder } = usePrefs();
  const [filter, setFilter] = useState<FilterId>("all");
  // What had been seen when the sheet opened: anything else is "new" for this visit,
  // including items that arrive while it is open (e.g. news still loading).
  const [seenAtOpen] = useState(() => new Set(seen));
  const [cleared, setCleared] = useState(false);
  const isNew = (id: string) => !cleared && !seenAtOpen.has(id);

  const ids = items.map((i) => i.id).join("|");
  useEffect(() => {
    markSeen(items.map((i) => i.id));
    // Re-run only when the set of items changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ids]);

  const shown = useMemo(() => {
    const kinds = FILTERS.find((f) => f.id === filter)!.kinds as readonly string[];
    return items.filter((i) => kinds.includes(i.kind));
  }, [items, filter]);
  const fresh = shown.filter((i) => isNew(i.id));
  const earlier = shown.filter((i) => !isNew(i.id));
  const newCount = items.filter((i) => isNew(i.id)).length;
  const countOf = (f: (typeof FILTERS)[number]) => items.filter((i) => (f.kinds as readonly string[]).includes(i.kind)).length;

  return (
    <ScrollView contentContainerStyle={{ padding: space.lg, paddingTop: space.xxl, paddingBottom: insets.bottom + space.xxl, gap: space.sm }}>
      <View style={{ marginHorizontal: 4 }}>
        <SheetHeader title={t("a_inbox")} />
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 4 }}>
          <Txt v="small" muted>
            {newCount ? t("i_new").replace("{n}", String(newCount)) : t("i_all_read")}
          </Txt>
          {newCount ? (
            <Tap
              onPress={() => {
                haptic.soft();
                setCleared(true);
              }}
              style={{ flexDirection: "row", alignItems: "center", gap: 4, paddingVertical: 4 }}
            >
              <Icon ios="checkmark.circle" md="done_all" size={15} color={c.seal} />
              <Txt v="small" color={c.seal} style={{ fontWeight: "800" }}>
                {t("i_mark")}
              </Txt>
            </Tap>
          ) : null}
        </View>
      </View>

      {/* Filters with counts */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm, paddingVertical: space.sm, paddingHorizontal: 4 }}>
        {FILTERS.map((f) => {
          const on = f.id === filter;
          const n = countOf(f);
          if (f.id !== "all" && !n) return null;
          return (
            <Tap key={f.id} onPress={() => setFilter(f.id)} style={{ flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 14, height: 38, borderRadius: radius.pill, backgroundColor: on ? c.ink : c.card, borderWidth: on ? 0 : 1, borderColor: c.line }}>
              <Txt v="small" color={on ? c.bg : c.ink} style={{ fontWeight: "800" }}>
                {t(`i_f_${f.id}`)}
              </Txt>
              <Txt v="caption" color={on ? c.bg : c.muted} style={{ opacity: 0.8 }}>
                {n}
              </Txt>
            </Tap>
          );
        })}
      </ScrollView>

      {/* Daily reminder nudge */}
      {remindersSupported && !reminder ? (
        <Tap
          onPress={async () => {
            if (await ensurePermission()) {
              setReminder(true);
              haptic.success();
            }
          }}
          style={[{ borderRadius: radius.lg, overflow: "hidden" }, shadow(c.seal, 10, 22, 0.25)]}
        >
          <LinearGradient colors={[c.seal, c.sealDeep]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flexDirection: "row", alignItems: "center", gap: space.md, padding: space.lg }}>
            <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: "rgba(255,255,255,0.2)", alignItems: "center", justifyContent: "center" }}>
              <Icon ios="bell.badge.fill" md="notifications_active" size={22} color="#fff" />
            </View>
            <View style={{ flex: 1 }}>
              <Txt v="h3" color="#fff">
                {t("a_remind_cta")}
              </Txt>
              <Txt v="small" color="rgba(255,255,255,0.85)">
                {t("a_remind_d")}
              </Txt>
            </View>
            <Icon ios="chevron.right" md="chevron_right" size={14} color="#fff" />
          </LinearGradient>
        </Tap>
      ) : null}

      {shown.length === 0 ? (
        <Animated.View entering={FadeIn} style={{ alignItems: "center", gap: space.md, paddingVertical: space.xxl }}>
          <View style={{ width: 120, height: 120, borderRadius: 60, overflow: "hidden", backgroundColor: c.sealSoft }}>
            <Image source={MASCOT} style={{ width: 120, height: 120 }} contentFit="cover" contentPosition={{ top: "0%", left: "50%" }} />
          </View>
          <Txt v="h3">{t("i_empty")}</Txt>
        </Animated.View>
      ) : null}

      {fresh.length ? <SectionLabel text={t("i_sec_new")} count={fresh.length} /> : null}
      {fresh.map((it, i) => (
        <Appear key={it.id} index={i}>
          <Row item={it} unread />
        </Appear>
      ))}

      {earlier.length ? <SectionLabel text={t("i_sec_earlier")} count={earlier.length} /> : null}
      {earlier.map((it, i) => (
        <Appear key={it.id} index={fresh.length + i}>
          <Row item={it} unread={false} />
        </Appear>
      ))}
    </ScrollView>
  );
}
