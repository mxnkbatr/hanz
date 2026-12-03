import { useLocalSearchParams } from "expo-router";
import { Linking, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

import { ParallaxDetail } from "@/components/detail";
import { useNewsText } from "@/components/news";
import { Button, Pill, Txt } from "@/components/ui";
import { useContent } from "@/lib/content";
import { useI18n } from "@/lib/i18n";
import { space, useTheme } from "@/theme";

export default function NewsDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { news } = useContent();
  const item = news.find((n) => n.id === id) ?? news[0];
  const c = useTheme();
  const { t } = useI18n();
  const txt = useNewsText(item);

  return (
    <ParallaxDetail image={item.image} title={txt.title}>
      <Animated.View entering={FadeInDown.delay(120).springify().damping(18)} style={{ paddingHorizontal: space.xl, gap: space.lg }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Pill>{txt.tag}</Pill>
          <Txt v="caption" muted>
            {item.date}
          </Txt>
        </View>
        <Txt v="title">{txt.title}</Txt>
        {txt.excerpt ? (
          <Txt v="h3" color={c.inkSoft} style={{ fontWeight: "500" }}>
            {txt.excerpt}
          </Txt>
        ) : null}
        <Txt v="body" style={{ fontSize: 17, lineHeight: 27 }}>
          {txt.body}
        </Txt>
        {item.href ? <Button tone="ink" title={t("a_read_more")} onPress={() => Linking.openURL(item.href!)} /> : null}
      </Animated.View>
    </ParallaxDetail>
  );
}
