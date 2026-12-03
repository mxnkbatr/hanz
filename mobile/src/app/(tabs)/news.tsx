import { RefreshControl, View } from "react-native";
import Animated, { FadeInDown, useAnimatedScrollHandler, useSharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { NewsFeature, NewsRow } from "@/components/news";
import { GlassBar, LargeTitle } from "@/components/screen";
import { useContent } from "@/lib/content";
import { useI18n } from "@/lib/i18n";
import { space, useTheme } from "@/theme";

export default function News() {
  const c = useTheme();
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const { news, refresh, refreshing } = useContent();
  const y = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    y.value = e.contentOffset.y;
  });

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Animated.FlatList
        data={news}
        keyExtractor={(n) => n.id}
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: insets.top + 24, paddingBottom: 140 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={c.seal} />}
        ListHeaderComponent={<LargeTitle title={t("nav_news")} y={y} />}
        renderItem={({ item, index }) => (
          <Animated.View entering={FadeInDown.delay(index * 60).springify().damping(18)} style={{ paddingHorizontal: space.xl, marginBottom: space.md }}>
            {index === 0 ? <NewsFeature item={item} /> : <NewsRow item={item} />}
          </Animated.View>
        )}
      />
      <GlassBar title={t("nav_news")} y={y} />
    </View>
  );
}
