import { router } from "expo-router";
import type { ReactNode } from "react";
import { View } from "react-native";
import Animated, { ZoomIn } from "react-native-reanimated";

import { useGame } from "@/lib/game";
import { useI18n } from "@/lib/i18n";
import { useInbox } from "@/lib/inbox";
import { hanziSerif, shadow, space, useTheme } from "@/theme";
import { Icon, Tap, Txt } from "./ui";

export function RoundButton({ onPress, children, label }: { onPress: () => void; children: ReactNode; label?: string }) {
  const c = useTheme();
  return (
    <Tap onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={[{ width: 44, height: 44, borderRadius: 22, backgroundColor: c.card, alignItems: "center", justifyContent: "center" }, shadow("#000", 4, 12, 0.08)]}>
      {children}
    </Tap>
  );
}

/** Bell with the unread count; the badge pops in when something new arrives. */
export function Bell() {
  const c = useTheme();
  const { t } = useI18n();
  const { unread } = useInbox();
  return (
    <RoundButton onPress={() => router.push("/notifications")} label={t("a_inbox")}>
      <Icon ios={unread ? "bell.badge.fill" : "bell"} md="notifications" size={17} color={unread ? c.seal : c.ink} />
      {unread ? (
        <Animated.View
          key={unread}
          entering={ZoomIn.springify().damping(10)}
          style={{ position: "absolute", top: -4, right: -4, minWidth: 18, height: 18, paddingHorizontal: 4, borderRadius: 9, backgroundColor: c.seal, alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: c.bg }}
        >
          <Txt style={{ color: "#fff", fontSize: 10, lineHeight: 12, fontWeight: "800" }}>{unread > 9 ? "9+" : unread}</Txt>
        </Animated.View>
      ) : null}
    </RoundButton>
  );
}

/** 汉 seal + KHANZ wordmark, with the bell and profile on the right. */
export function BrandRow({ sub }: { sub?: string }) {
  const c = useTheme();
  const { t } = useI18n();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: space.xl }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
        <View style={[{ width: 40, height: 40, borderRadius: 12, backgroundColor: c.seal, alignItems: "center", justifyContent: "center" }, shadow(c.seal, 6, 14, 0.3)]}>
          <Txt style={{ color: "#fff", fontWeight: "900", fontSize: 23, lineHeight: 28 }}>汉</Txt>
        </View>
        <View>
          <Txt style={{ fontSize: 20, lineHeight: 22, fontWeight: "900", letterSpacing: 0.5 }}>{t("b_name")}</Txt>
          <Txt style={{ fontSize: 9, lineHeight: 12, fontWeight: "700", letterSpacing: 1.2, textTransform: "uppercase" }} color={c.inkSoft}>
            {sub ?? t("b_sub")}
          </Txt>
        </View>
      </View>
      <View style={{ flexDirection: "row", gap: 8 }}>
        <Bell />
        <RoundButton onPress={() => router.navigate("/profile")}>
          <Icon ios="person" md="person" size={18} />
        </RoundButton>
      </View>
    </View>
  );
}

/** Days in a row, from the game progress; opens the Play tab. */

export function StreakPill() {
  const c = useTheme();
  const { t } = useI18n();
  const { streak } = useGame();
  return (
    <Tap
      onPress={() => router.navigate("/play")}
      accessibilityLabel={t("h_streak").replace("{n}", String(streak))}
      style={[{ height: 44, minWidth: 64, paddingHorizontal: 14, borderRadius: 22, backgroundColor: c.card, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6 }, shadow("#000", 4, 12, 0.08)]}
    >
      <Icon ios="flame" md="local_fire_department" size={16} color="#F59E0B" weight="semibold" />
      <Txt v="h3" style={{ fontSize: 15, lineHeight: 18 }}>
        {streak}
      </Txt>
    </Tap>
  );
}

/** The Home header: 汉 seal + KHANZ / ACADEMY, the streak and the bell. Also on Courses. */
export function AppBrandRow() {
  const c = useTheme();
  const { t } = useI18n();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }} accessibilityRole="header" accessibilityLabel="KHANZ Academy">
        <View style={[{ width: 40, height: 40, borderRadius: 12, backgroundColor: c.seal, alignItems: "center", justifyContent: "center" }, shadow(c.seal, 6, 14, 0.3)]}>
          <Txt style={{ color: "#fff", fontWeight: "900", fontSize: 23, lineHeight: 28, fontFamily: hanziSerif }}>汉</Txt>
        </View>
        <View>
          <Txt style={{ fontSize: 19, lineHeight: 20, fontWeight: "900", letterSpacing: 0.5 }}>KHANZ</Txt>
          <Txt style={{ fontSize: 9, lineHeight: 11, fontWeight: "700", letterSpacing: 3.2 }} color={c.muted}>
            {t("a_brand_sub")}
          </Txt>
        </View>
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <StreakPill />
        <Bell />
      </View>
    </View>
  );
}
