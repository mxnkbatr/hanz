import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { View } from "react-native";

import { useI18n } from "@/lib/i18n";
import { loc, type NewsLive } from "@/shared";
import { radius, shadow, space, useTheme } from "@/theme";
import { Icon, Img, Pill, Tap, Txt } from "./ui";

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

/** Minutes to read, at ~180 words a minute; never less than one. */
export function readMinutes(text: string) {
  return Math.max(1, Math.round(text.split(/\s+/).filter(Boolean).length / 180));
}

export function NewsRow({ item }: { item: NewsLive }) {
  const c = useTheme();
  const { t } = useI18n();
  const txt = useNewsText(item);
  return (
    <Tap
      onPress={() => openNews(item.id)}
      scaleTo={0.98}
      style={[{ flexDirection: "row", gap: space.md, backgroundColor: c.card, borderRadius: radius.lg, padding: 10 }, shadow("#000", 6, 18, 0.05)]}
    >
      <Img src={item.image} style={{ width: 104, height: 104, borderRadius: radius.md }} />
      <View style={{ flex: 1, justifyContent: "center", gap: 6, paddingRight: 4 }}>
        <View style={{ alignSelf: "flex-start", paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.pill, backgroundColor: c.sealSoft }}>
          <Txt v="caption" color={c.seal} style={{ fontSize: 11 }}>
            {txt.tag}
          </Txt>
        </View>
        <Txt v="h3" numberOfLines={2}>
          {txt.title}
        </Txt>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
            <Icon ios="calendar" md="calendar_today" size={12} color={c.muted} />
            <Txt v="caption" muted>
              {item.date}
            </Txt>
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
            <Icon ios="clock" md="schedule" size={12} color={c.muted} />
            <Txt v="caption" muted>
              {t("n_read").replace("{n}", String(readMinutes(txt.body || txt.excerpt)))}
            </Txt>
          </View>
        </View>
      </View>
      <View style={{ justifyContent: "center" }}>
        <Icon ios="chevron.right" md="chevron_right" size={13} color={c.muted} />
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

/** Lead story: full-width photo with the headline laid over it, magazine style. */
export function NewsHero({ item }: { item: NewsLive }) {
  const c = useTheme();
  const txt = useNewsText(item);
  return (
    <Tap
      onPress={() => openNews(item.id)}
      scaleTo={0.98}
      style={[{ height: 340, borderRadius: radius.xl, overflow: "hidden", backgroundColor: "#141110" }, shadow("#000", 16, 34, 0.18)]}
    >
      <Img src={item.image} style={{ position: "absolute", inset: 0 }} />
      <LinearGradient colors={["rgba(0,0,0,0.25)", "transparent", "rgba(8,6,6,0.92)"]} locations={[0, 0.3, 1]} style={{ position: "absolute", inset: 0 }} />
      <View style={{ position: "absolute", top: space.lg, left: space.lg, flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 10, paddingVertical: 5, borderRadius: radius.pill, backgroundColor: c.seal }}>
        <Icon ios="sparkles" md="auto_awesome" size={12} color="#fff" />
        <Txt v="caption" color="#fff">
          {txt.tag}
        </Txt>
      </View>
      <View style={{ position: "absolute", left: space.lg, right: space.lg, bottom: space.lg, gap: 8 }}>
        <Txt v="caption" color="rgba(255,255,255,0.75)">
          {item.date}
        </Txt>
        <Txt v="h2" color="#fff" numberOfLines={3} style={{ fontSize: 24, lineHeight: 29 }}>
          {txt.title}
        </Txt>
        {txt.excerpt ? (
          <Txt v="small" color="rgba(255,255,255,0.82)" numberOfLines={2}>
            {txt.excerpt}
          </Txt>
        ) : null}
      </View>
    </Tap>
  );
}
