import { router } from "expo-router";
import { View } from "react-native";

import { useI18n } from "@/lib/i18n";
import { loc, type NewsLive } from "@/shared";
import { radius, shadow, space, useTheme } from "@/theme";
import { Img, Pill, Tap, Txt } from "./ui";

export function useNewsText(n: NewsLive) {
  const { lang, t } = useI18n();
  return {
    title: loc(lang, t, n.title, n.titleKey),
    excerpt: loc(lang, t, n.excerpt, n.excerptKey),
    body: loc(lang, t, n.body, n.bodyKey),
    tag: loc(lang, t, n.tag, n.tagKey),
  };
}

export const openNews = (id: string) => router.push({ pathname: "/news/[id]", params: { id } });

export function NewsRow({ item }: { item: NewsLive }) {
  const c = useTheme();
  const txt = useNewsText(item);
  return (
    <Tap
      onPress={() => openNews(item.id)}
      scaleTo={0.98}
      style={[{ flexDirection: "row", gap: space.md, backgroundColor: c.card, borderRadius: radius.lg, padding: 10 }, shadow("#000", 6, 18, 0.05)]}
    >
      <Img src={item.image} style={{ width: 96, height: 96, borderRadius: radius.md }} />
      <View style={{ flex: 1, justifyContent: "center", gap: 6, paddingRight: 6 }}>
        <Txt v="caption" color={c.seal}>
          {txt.tag} · {item.date}
        </Txt>
        <Txt v="h3" numberOfLines={2}>
          {txt.title}
        </Txt>
        <Txt v="small" muted numberOfLines={1}>
          {txt.excerpt}
        </Txt>
      </View>
    </Tap>
  );
}

export function NewsFeature({ item }: { item: NewsLive }) {
  const c = useTheme();
  const txt = useNewsText(item);
  return (
    <Tap
      onPress={() => openNews(item.id)}
      scaleTo={0.975}
      style={[{ backgroundColor: c.card, borderRadius: radius.xl, overflow: "hidden" }, shadow("#000", 10, 26, 0.08)]}
    >
      <Img src={item.image} style={{ width: "100%", aspectRatio: 16 / 10 }} />
      <View style={{ padding: space.lg, gap: 8 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Pill>{txt.tag}</Pill>
          <Txt v="caption" muted>
            {item.date}
          </Txt>
        </View>
        <Txt v="h2">{txt.title}</Txt>
        <Txt v="small" color={c.inkSoft} numberOfLines={3}>
          {txt.excerpt}
        </Txt>
      </View>
    </Tap>
  );
}
