import { router } from "expo-router";
import { useEffect, useState } from "react";
import { View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { SheetHeader } from "@/components/screen";
import { Icon, Tap, Txt } from "@/components/ui";
import { useI18n } from "@/lib/i18n";
import { useInbox, type InboxItem } from "@/lib/inbox";
import { usePrefs } from "@/lib/prefs";
import { ensurePermission, remindersSupported } from "@/lib/reminders";
import { radius, space, useTheme } from "@/theme";

const ICONS = {
  daily: { ios: "character.book.closed.fill", md: "translate" },
  news: { ios: "newspaper.fill", md: "newspaper" },
  start: { ios: "calendar.badge.clock", md: "event" },
  seats: { ios: "flame.fill", md: "local_fire_department" },
} as const;

function Row({ item, unread, index }: { item: InboxItem; unread: boolean; index: number }) {
  const c = useTheme();
  const ic = ICONS[item.kind];
  const hot = item.kind === "seats" || item.kind === "daily";
  return (
    <Animated.View entering={FadeInDown.delay(index * 45).springify().damping(18)}>
      <Tap
        scaleTo={0.98}
        onPress={() => {
          router.back();
          router.navigate(item.href);
        }}
        style={{ flexDirection: "row", gap: space.md, padding: space.lg, borderRadius: radius.lg, backgroundColor: unread ? c.card : "transparent" }}
      >
        <View style={{ width: 42, height: 42, borderRadius: 13, backgroundColor: hot ? c.seal : c.cardAlt, alignItems: "center", justifyContent: "center" }}>
          <Icon ios={ic.ios} md={ic.md} size={19} color={hot ? "#fff" : c.ink} />
        </View>
        <View style={{ flex: 1, gap: 3 }}>
          <Txt v="h3" numberOfLines={2} style={{ fontWeight: unread ? "800" : "600" }}>
            {item.title}
          </Txt>
          {item.body ? (
            <Txt v="small" muted numberOfLines={2}>
              {item.body}
            </Txt>
          ) : null}
        </View>
        {unread ? <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: c.seal, marginTop: 6 }} /> : null}
      </Tap>
    </Animated.View>
  );
}

/** The bell's list. Opening it marks everything as seen (the dots stay until you leave). */
export default function Notifications() {
  const c = useTheme();
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const { items } = useInbox();
  const { seen, markSeen, reminder, setReminder } = usePrefs();
  // Freeze which were unread when the sheet opened, so the dots don't vanish at once.
  const [unreadAtOpen] = useState(() => new Set(items.filter((i) => !seen.includes(i.id)).map((i) => i.id)));

  useEffect(() => {
    markSeen(items.map((i) => i.id));
    // Mark only once, on open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <Animated.ScrollView contentContainerStyle={{ padding: space.lg, paddingTop: space.xxl, paddingBottom: insets.bottom + space.xxl, gap: 4 }}>
      <View style={{ marginHorizontal: 4, marginBottom: space.md }}>
        <SheetHeader title={t("a_inbox")} />
      </View>

      {remindersSupported && !reminder ? (
        <Tap
          onPress={async () => {
            if (await ensurePermission()) setReminder(true);
          }}
          style={{ flexDirection: "row", alignItems: "center", gap: space.md, padding: space.lg, borderRadius: radius.lg, backgroundColor: c.sealSoft, marginBottom: space.md }}
        >
          <Icon ios="bell.badge.fill" md="notifications_active" size={22} color={c.seal} />
          <View style={{ flex: 1 }}>
            <Txt v="h3" color={c.seal}>
              {t("a_remind_cta")}
            </Txt>
            <Txt v="small" color={c.inkSoft}>
              {t("a_remind_d")}
            </Txt>
          </View>
        </Tap>
      ) : null}

      {items.map((it, i) => (
        <Row key={it.id} item={it} index={i} unread={unreadAtOpen.has(it.id)} />
      ))}
    </Animated.ScrollView>
  );
}
