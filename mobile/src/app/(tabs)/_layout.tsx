import { NativeTabs } from "expo-router/native-tabs";

import { useI18n } from "@/lib/i18n";
import { useTheme } from "@/theme";

/** The system tab bar: Liquid Glass on iOS, Material 3 on Android. */
export default function TabsLayout() {
  const c = useTheme();
  const { t } = useI18n();
  return (
    <NativeTabs
      tintColor={c.seal}
      backgroundColor={c.bg}
      indicatorColor={c.sealSoft}
      labelStyle={{ selected: { color: c.seal } }}
      minimizeBehavior="onScrollDown"
    >
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>{t("nav_home")}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: "house", selected: "house.fill" }} md="home" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="courses">
        <NativeTabs.Trigger.Label>{t("nav_courses")}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: "book", selected: "book.fill" }} md="menu_book" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="play">
        <NativeTabs.Trigger.Label>{t("g_tab")}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: "gamecontroller", selected: "gamecontroller.fill" }} md="sports_esports" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="news">
        <NativeTabs.Trigger.Label>{t("nav_news")}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: "newspaper", selected: "newspaper.fill" }} md="newspaper" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="profile">
        <NativeTabs.Trigger.Label>{t("a_menu")}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf={{ default: "line.3.horizontal", selected: "line.3.horizontal" }} md="menu" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
