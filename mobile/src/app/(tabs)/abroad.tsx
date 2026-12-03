import { LinearGradient } from "expo-linear-gradient";
import { useMemo, useState } from "react";
import { Linking, TextInput, View } from "react-native";
import Animated, { FadeIn, FadeInDown, useAnimatedScrollHandler, useSharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { GlassBar, LargeTitle } from "@/components/screen";
import { Button, Icon, Img, Tap, Txt } from "@/components/ui";
import { useContent } from "@/lib/content";
import { useI18n } from "@/lib/i18n";
import { openSite } from "@/lib/site";
import { cityLabel, universities, type University } from "@/shared";
import { radius, shadow, space, useTheme } from "@/theme";

function UniCard({ u, index }: { u: University; index: number }) {
  const c = useTheme();
  const { t, lang } = useI18n();
  const city = cityLabel(u, lang);
  return (
    <Animated.View entering={FadeInDown.delay(Math.min(index, 8) * 40).springify().damping(18)}>
      <Tap
        onPress={() => openSite(`/university/${u.slug}`, c)}
        scaleTo={0.98}
        style={[{ flexDirection: "row", gap: space.md, padding: 10, borderRadius: radius.lg, backgroundColor: c.card }, shadow("#000", 6, 16, 0.05)]}
      >
        <Img src={u.photo?.src} style={{ width: 84, height: 84, borderRadius: radius.md }} />
        <View style={{ flex: 1, justifyContent: "center", gap: 3 }}>
          <Txt v="h3" numberOfLines={2}>
            {u.name}
          </Txt>
          {u.zh ? (
            <Txt v="small" color={c.seal} style={{ fontWeight: "700" }}>
              {u.zh}
            </Txt>
          ) : null}
          <Txt v="caption" muted numberOfLines={1}>
            {[city, u.founded ? t("a_founded").replace("{y}", String(u.founded)) : ""].filter(Boolean).join(" · ")}
          </Txt>
        </View>
        <View style={{ justifyContent: "center", paddingRight: 4 }}>
          <Icon ios="chevron.right" md="chevron_right" size={13} color={c.muted} />
        </View>
      </Tap>
    </Animated.View>
  );
}

/** Scholarships: study in China (university list) or Poland, with a way to ask. */
export default function Abroad() {
  const c = useTheme();
  const { t, lang } = useI18n();
  const insets = useSafeAreaInsets();
  const { academy } = useContent();
  const [country, setCountry] = useState<"cn" | "pl">("cn");
  const [q, setQ] = useState("");
  const y = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    y.value = e.contentOffset.y;
  });

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return universities;
    return universities.filter((u) => [u.name, u.zh ?? "", cityLabel(u, lang)].some((v) => v.toLowerCase().includes(s)));
  }, [q, lang]);

  const consult = () => (academy.messenger ? Linking.openURL(academy.messenger) : undefined);

  const header = (
    <View>
      <LargeTitle title={t("a_abroad")} y={y}>
        <Txt v="small" muted style={{ marginTop: 4 }}>
          {t("a_abroad_lead")}
        </Txt>
      </LargeTitle>

      {/* Hero */}
      <View style={[{ marginHorizontal: space.xl, height: 200, borderRadius: radius.xl, overflow: "hidden", backgroundColor: "#141110" }, shadow("#000", 14, 30, 0.2)]}>
        <Img src={country === "cn" ? "/images/hero-palace.webp" : "/images/hero-wall.webp"} style={{ position: "absolute", inset: 0 }} />
        <LinearGradient colors={["rgba(20,17,16,0.1)", "rgba(20,17,16,0.88)"]} style={{ position: "absolute", inset: 0 }} />
        <Txt style={{ position: "absolute", right: 14, top: 0, fontSize: 96, lineHeight: 112, fontWeight: "900", color: "rgba(255,255,255,0.85)" }}>{country === "cn" ? "奖" : "波"}</Txt>
        <View style={{ flex: 1, justifyContent: "flex-end", padding: space.xl, gap: space.sm }}>
          <Txt v="h2" color="#fff" style={{ fontWeight: "900" }}>
            {country === "cn" ? `${t("a_sch_t1")} ${t("a_sch_t2")}` : t("a_pl_hero")}
          </Txt>
          <View style={{ flexDirection: "row", gap: space.md }}>
            {["a_deg_ba", "a_deg_ma", "a_deg_phd"].map((k) => (
              <View key={k} style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                <Icon ios="checkmark.circle.fill" md="check_circle" size={14} color={c.seal} />
                <Txt v="caption" color="#fff">
                  {t(k)}
                </Txt>
              </View>
            ))}
          </View>
        </View>
      </View>

      <Button title={t("a_consult")} onPress={consult} icon={<Icon ios="bubble.left.and.bubble.right.fill" md="forum" size={18} color="#fff" />} style={{ marginHorizontal: space.xl, marginTop: space.lg }} />

      {/* Country switch */}
      <View style={{ flexDirection: "row", backgroundColor: c.cardAlt, borderRadius: radius.md, padding: 4, marginHorizontal: space.xl, marginTop: space.xl }}>
        {(["cn", "pl"] as const).map((k) => {
          const on = k === country;
          return (
            <Tap
              key={k}
              onPress={() => setCountry(k)}
              style={[{ flex: 1, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: on ? c.card : "transparent" }, on ? shadow("#000", 2, 8, 0.08) : undefined]}
            >
              <Txt v="small" style={{ fontWeight: on ? "800" : "500" }} color={on ? c.ink : c.muted}>
                {k === "cn" ? `🇨🇳  ${t("a_cn")}` : `🇵🇱  ${t("a_pl")}`}
              </Txt>
            </Tap>
          );
        })}
      </View>

      {country === "cn" ? (
        <View style={{ flexDirection: "row", alignItems: "center", gap: space.sm, marginHorizontal: space.xl, marginTop: space.md, marginBottom: space.md, height: 46, paddingHorizontal: space.md, borderRadius: radius.md, backgroundColor: c.card, borderWidth: 1, borderColor: c.line }}>
          <Icon ios="magnifyingglass" md="search" size={17} color={c.muted} />
          <TextInput
            value={q}
            onChangeText={setQ}
            placeholder={t("a_search_uni")}
            placeholderTextColor={c.muted}
            selectionColor={c.seal}
            style={{ flex: 1, fontSize: 16, color: c.ink }}
            returnKeyType="search"
            clearButtonMode="while-editing"
          />
        </View>
      ) : null}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Animated.FlatList
        data={country === "cn" ? list : []}
        keyExtractor={(u) => u.slug}
        onScroll={onScroll}
        scrollEventThrottle={16}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: insets.top + 24, paddingBottom: 140 }}
        ListHeaderComponent={header}
        renderItem={({ item, index }) => (
          <View style={{ paddingHorizontal: space.xl, marginBottom: space.sm }}>
            <UniCard u={item} index={index} />
          </View>
        )}
        ListEmptyComponent={
          country === "pl" ? (
            <Animated.View entering={FadeIn} style={{ marginHorizontal: space.xl, marginTop: space.md, padding: space.xl, gap: space.md, borderRadius: radius.xl, backgroundColor: c.card }}>
              <Txt style={{ fontSize: 40, lineHeight: 48 }}>🇵🇱</Txt>
              <Txt v="h2">{t("a_pl_t")}</Txt>
              <Txt v="body" color={c.inkSoft}>
                {t("a_pl_d")}
              </Txt>
              <Button tone="ink" title={t("a_pl_more")} onPress={() => openSite("/university", c)} />
            </Animated.View>
          ) : (
            <Txt v="body" muted style={{ textAlign: "center", marginTop: space.xl }}>
              {t("a_no_results")}
            </Txt>
          )
        }
      />
      <GlassBar title={t("a_abroad")} y={y} />
    </View>
  );
}
