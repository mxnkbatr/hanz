import { BlurView } from "expo-blur";
import { TabList, Tabs, TabSlot, TabTrigger, type TabTriggerSlotProps } from "expo-router/ui";
import type { ComponentProps } from "react";
import { Pressable, View } from "react-native";

import { Icon, Txt } from "@/components/ui";
import { useI18n } from "@/lib/i18n";
import { radius, shadow, useTheme } from "@/theme";

type IconProps = ComponentProps<typeof Icon>;

function TabButton({ isFocused, label, md, ref: _ref, ...props }: TabTriggerSlotProps & { label: string; md: IconProps["md"] }) {
  const c = useTheme();
  return (
    <Pressable {...props} style={{ flex: 1, alignItems: "center", gap: 2, paddingVertical: 6 }}>
      <View style={{ paddingHorizontal: 16, paddingVertical: 3, borderRadius: radius.pill, backgroundColor: isFocused ? c.sealSoft : "transparent" }}>
        <Icon ios="circle" md={md} size={22} color={isFocused ? c.seal : c.muted} />
      </View>
      <Txt v="caption" color={isFocused ? c.seal : c.muted} style={{ fontSize: 11 }}>
        {label}
      </Txt>
    </Pressable>
  );
}

/** Web has no system tab bar, so the preview gets a floating glass one. */
export default function TabsLayoutWeb() {
  const c = useTheme();
  const { t } = useI18n();
  return (
    <Tabs>
      <TabSlot style={{ height: "100%" }} />
      <TabList asChild>
        <View style={{ position: "absolute", left: 14, right: 14, bottom: 14, flexDirection: "row" }}>
          <View style={[{ width: "100%", borderRadius: radius.xl, overflow: "hidden", borderWidth: 0.5, borderColor: c.line }, shadow("#000", 10, 30, 0.18)]}>
            <BlurView tint={c.blurTint} intensity={90} style={{ flexDirection: "row", paddingVertical: 4 }}>
              <TabTrigger name="index" href="/" asChild>
                <TabButton label={t("nav_home")} md="home" />
              </TabTrigger>
              <TabTrigger name="courses" href="/courses" asChild>
                <TabButton label={t("nav_courses")} md="menu_book" />
              </TabTrigger>
              <TabTrigger name="abroad" href="/abroad" asChild>
                <TabButton label={t("a_abroad")} md="school" />
              </TabTrigger>
              <TabTrigger name="news" href="/news" asChild>
                <TabButton label={t("nav_news")} md="newspaper" />
              </TabTrigger>
              <TabTrigger name="profile" href="/profile" asChild>
                <TabButton label={t("a_menu")} md="menu" />
              </TabTrigger>
            </BlurView>
          </View>
        </View>
      </TabList>
    </Tabs>
  );
}
