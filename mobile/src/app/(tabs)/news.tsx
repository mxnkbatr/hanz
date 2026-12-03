import { useMemo, useState } from "react";
import { RefreshControl, ScrollView, View } from "react-native";
import Animated, { useAnimatedScrollHandler, useSharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { NewsHero, NewsRow } from "@/components/news";
import { GlassBar, LargeTitle } from "@/components/screen";
import { Appear, Tap, Txt } from "@/components/ui";
import { useContent } from "@/lib/content";
import { useI18n } from "@/lib/i18n";
import { loc } from "@/shared";
import { radius, space, useTheme } from "@/theme";

const MN_MONTH = (m: number) => `${m + 1}-р сарын`;
const MN_DAY = ["Ням", "Даваа", "Мягмар", "Лхагва", "Пүрэв", "Баасан", "Бямба"];

/** "12-р сарын 3, Лхагва" / "Wednesday, December 3" — written out, so no locale data is needed. */
function todayLabel(lang: "mn" | "en") {
  const d = new Date();
  if (lang === "mn") return `${MN_MONTH(d.getMonth())} ${d.getDate()}, ${MN_DAY[d.getDay()]}`;
  const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  return `${days[d.getDay()]}, ${months[d.getMonth()]} ${d.getDate()}`;
}

/** News as a magazine: date line, category chips, a lead story, then the rest. */
export default function News() {
  const c = useTheme();
  const { t, lang } = useI18n();
  const insets = useSafeAreaInsets();
  const { news, refresh, refreshing } = useContent();
  const [tag, setTag] = useState<string | null>(null);
  const y = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    y.value = e.contentOffset.y;
  });

  const tagOf = (n: (typeof news)[number]) => loc(lang, t, n.tag, n.tagKey);
  // Categories come from the stories themselves; a chip only shows when it has news.
  const tags = useMemo(() => [...new Set(news.map(tagOf).filter(Boolean))], [news, lang]); // eslint-disable-line react-hooks/exhaustive-deps
  const list = useMemo(() => (tag ? news.filter((n) => tagOf(n) === tag) : news), [news, tag, lang]); // eslint-disable-line react-hooks/exhaustive-deps
  const [lead, ...rest] = list;

  const header = (
    <View>
      <LargeTitle title={t("nav_news")} y={y}>
        <Txt v="label" color={c.seal} style={{ marginTop: 4 }}>
          {todayLabel(lang)}
        </Txt>
      </LargeTitle>

      {tags.length > 1 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: space.xl, gap: space.sm, paddingBottom: space.lg }}>
          {[null, ...tags].map((k) => {
            const on = k === tag;
            return (
              <Tap
                key={k ?? "all"}
                onPress={() => setTag(k)}
                style={{ paddingHorizontal: 16, height: 36, justifyContent: "center", borderRadius: radius.pill, backgroundColor: on ? c.ink : c.card, borderWidth: on ? 0 : 1, borderColor: c.line }}
              >
                <Txt v="small" color={on ? c.bg : c.ink} style={{ fontWeight: "700" }}>
                  {k ?? t("a_all")}
                </Txt>
              </Tap>
            );
          })}
        </ScrollView>
      ) : null}

      {lead ? (
        <Appear style={{ paddingHorizontal: space.xl, marginBottom: space.xl }}>
          <NewsHero item={lead} />
        </Appear>
      ) : null}

      {rest.length ? (
        <View style={{ flexDirection: "row", alignItems: "center", gap: space.sm, paddingHorizontal: space.xl, marginBottom: space.md }}>
          <Txt v="h2">{t("a_latest")}</Txt>
          <View style={{ flex: 1, height: 1, backgroundColor: c.line }} />
        </View>
      ) : null}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Animated.FlatList
        data={rest}
        keyExtractor={(n) => n.id}
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: insets.top + 24, paddingBottom: 140 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={c.seal} />}
        ListHeaderComponent={header}
        renderItem={({ item, index }) => (
          <Appear index={index + 1} style={{ paddingHorizontal: space.xl, marginBottom: space.md }}>
            <NewsRow item={item} />
          </Appear>
        )}
      />
      <GlassBar title={t("nav_news")} y={y} />
    </View>
  );
}
