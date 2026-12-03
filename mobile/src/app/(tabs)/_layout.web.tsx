import { BlurView } from "expo-blur";
import { TabList, Tabs, TabSlot, TabTrigger, type TabListProps, type TabTriggerSlotProps } from "expo-router/ui";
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

/**
 * The glass bar. TabList reads the triggers from its direct children, so they are
 * passed straight through here and only wrapped when rendered.
 */
function GlassTabList({ children, style: _style, ...props }: TabListProps) {
  const c = useTheme();
  return (
    <View {...props} style={{ position: "absolute", left: 14, right: 14, bottom: 14 }}>
      <View style={[{ borderRadius: radius.xl, overflow: "hidden", borderWidth: 0.5, borderColor: c.line }, shadow("#000", 10, 30, 0.18)]}>
        <BlurView tint={c.blurTint} intensity={90} style={{ flexDirection: "row", paddingVertical: 4, backgroundColor: `${c.bg}D9` }}>
          {children}
        </BlurView>
      </View>
    </View>
  );
}

/** Web has no system tab bar, so the preview gets a floating glass one. */
export default function TabsLayoutWeb() {
  const { t } = useI18n();
  return (
    <Tabs>
      <TabSlot style={{ height: "100%" }} />
      <TabList asChild>
        <GlassTabList>
          <TabTrigger name="index" href="/" asChild>
            <TabButton label={t("nav_home")} md="home" />
          </TabTrigger>
          <TabTrigger name="courses" href="/courses" asChild>
            <TabButton label={t("nav_courses")} md="menu_book" />
          </TabTrigger>
          <TabTrigger name="play" href="/play" asChild>
            <TabButton label={t("g_tab")} md="sports_esports" />
          </TabTrigger>
          <TabTrigger name="news" href="/news" asChild>
            <TabButton label={t("nav_news")} md="newspaper" />
          </TabTrigger>
          <TabTrigger name="profile" href="/profile" asChild>
            <TabButton label={t("a_menu")} md="menu" />
          </TabTrigger>
        </GlassTabList>
      </TabList>
    </Tabs>
  );
}
