import { useMemo, useState } from "react";
import { RefreshControl, ScrollView, TextInput, View } from "react-native";
import Animated, { useAnimatedScrollHandler, useSharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { EmptyState } from "@/components/empty";
import { BrandRow } from "@/components/header";
import { NewsHero, NewsRow } from "@/components/news";
import { GlassBar } from "@/components/screen";
import { Appear, Icon, Tap, Txt } from "@/components/ui";
import { useContent } from "@/lib/content";
import { useI18n } from "@/lib/i18n";
import { loc, type NewsLive } from "@/shared";
import { radius, shadow, space, useTheme } from "@/theme";

const MN_DAY = ["Ням", "Даваа", "Мягмар", "Лхагва", "Пүрэв", "Баасан", "Бямба"];
const EN_DAY = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const EN_MONTH = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** "12-р сарын 8, Даваа" / "Monday, December 8" — written out, so no locale data is needed. */
function todayLabel(lang: "mn" | "en") {
  const d = new Date();
  if (lang === "mn") return `${d.getMonth() + 1}-р сарын ${d.getDate()}, ${MN_DAY[d.getDay()]}`;
  return `${EN_DAY[d.getDay()]}, ${EN_MONTH[d.getMonth()]} ${d.getDate()}`;
}

/** News as a magazine: brand header, date line, search, categories, lead story, the rest. */
export default function News() {
  const c = useTheme();
  const { t, lang } = useI18n();
  const insets = useSafeAreaInsets();
  const { news, refresh, refreshing } = useContent();
  const [tag, setTag] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const y = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    y.value = e.contentOffset.y;
  });

  const tagOf = (n: NewsLive) => loc(lang, t, n.tag, n.tagKey);
  const textOf = (n: NewsLive) => [loc(lang, t, n.title, n.titleKey), loc(lang, t, n.excerpt, n.excerptKey), tagOf(n)].join(" ").toLowerCase();
  // Categories come from the stories themselves.
  const tags = useMemo(() => [...new Set(news.map(tagOf).filter(Boolean))], [news, lang]); // eslint-disable-line react-hooks/exhaustive-deps
  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return news.filter((n) => (!tag || tagOf(n) === tag) && (!needle || textOf(n).includes(needle)));
  }, [news, tag, q, lang]); // eslint-disable-line react-hooks/exhaustive-deps
  // While searching, every hit is a plain row; otherwise the newest leads.
  const searching = q.trim().length > 0;
  const [lead, ...rest] = searching ? [undefined, ...list] : list;

  const header = (
    <View style={{ gap: space.lg, marginBottom: space.lg }}>
      <BrandRow />

      <View style={{ paddingHorizontal: space.xl, marginTop: space.sm }}>
        <Txt style={{ position: "absolute", right: 10, top: -36, fontSize: 150, lineHeight: 170, fontWeight: "900", color: c.sealSoft }}>闻</Txt>
        <Txt v="label" color={c.seal}>
          {todayLabel(lang)}
        </Txt>
        <Txt v="title" style={{ fontSize: 40, lineHeight: 46, marginTop: 4 }}>
          {t("nav_news")}
        </Txt>
        <Txt v="body" muted style={{ marginTop: 2 }}>
          {t("n_lead")}
        </Txt>
      </View>

      <View style={[{ marginHorizontal: space.xl, flexDirection: "row", alignItems: "center", gap: space.sm, height: 52, paddingHorizontal: space.lg, borderRadius: radius.pill, backgroundColor: c.card }, shadow("#000", 6, 18, 0.07)]}>
        <Icon ios="magnifyingglass" md="search" size={19} color={c.inkSoft} />
        <TextInput
          value={q}
          onChangeText={setQ}
          placeholder={t("n_search")}
          placeholderTextColor={c.muted}
          selectionColor={c.seal}
          returnKeyType="search"
          style={{ flex: 1, fontSize: 15, color: c.ink, outlineWidth: 0 }}
        />
        {q ? (
          <Tap onPress={() => setQ("")} hitSlop={10}>
            <Icon ios="xmark.circle.fill" md="cancel" size={18} color={c.muted} />
          </Tap>
        ) : null}
      </View>

      {tags.length ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: space.xl, gap: space.sm }}>
          {[null, ...tags].map((k) => {
            const on = k === tag;
            return (
              <Tap
                key={k ?? "all"}
                onPress={() => setTag(k)}
                style={[
                  { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 16, height: 44, borderRadius: radius.pill, backgroundColor: on ? c.seal : c.card },
                  on ? shadow(c.seal, 8, 16, 0.3) : shadow("#000", 4, 12, 0.05),
                ]}
              >
                <Icon ios={k ? "tag.fill" : "square.grid.2x2.fill"} md={k ? "sell" : "grid_view"} size={16} color={on ? "#fff" : c.ink} />
                <Txt v="small" color={on ? "#fff" : c.ink} style={{ fontWeight: "800" }}>
                  {k ?? t("a_all")}
                </Txt>
              </Tap>
            );
          })}
        </ScrollView>
      ) : null}

      {lead ? (
        <Appear style={{ paddingHorizontal: space.xl }}>
          <NewsHero item={lead} />
        </Appear>
      ) : null}

      {rest.length ? (
        <View style={{ flexDirection: "row", alignItems: "center", gap: space.sm, paddingHorizontal: space.xl, marginTop: space.sm }}>
          <Txt v="h2">{searching ? t("k_found").replace("{n}", String(list.length)) : t("a_latest")}</Txt>
          <View style={{ flex: 1, height: 1, backgroundColor: c.line }} />
        </View>
      ) : null}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Animated.FlatList
        data={rest as NewsLive[]}
        keyExtractor={(n) => n.id}
        onScroll={onScroll}
        scrollEventThrottle={16}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: insets.top + space.md, paddingBottom: 140 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={c.seal} />}
        ListHeaderComponent={header}
        ListEmptyComponent={
          !lead ? (
            <EmptyState
              title={t("e_t_search")}
              body={t("e_d_search")}
              action={t("e_clear")}
              onAction={() => {
                setQ("");
                setTag(null);
              }}
            />
          ) : undefined
        }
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
