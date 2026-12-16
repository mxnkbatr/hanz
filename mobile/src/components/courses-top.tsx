import { Image } from "expo-image";
import { router } from "expo-router";
import { useState } from "react";
import { useColorScheme, View } from "react-native";

import { useI18n } from "@/lib/i18n";
import { usePrefs } from "@/lib/prefs";
import { night, shadow, useTheme } from "@/theme";
import { Icon, Tap, Txt } from "./ui";

const MASCOT = require("@/assets/images/mascot-hero.png");
const EDGE = 16;

/** A card surface: white on paper, graphite with a hairline at night. */
function useSurface() {
  const c = useTheme();
  const dark = useColorScheme() === "dark";
  return { dark, card: { backgroundColor: c.card, borderWidth: dark ? 1 : 0, borderColor: c.line, ...shadow("#000", 8, 24, dark ? 0 : 0.06) } };
}

/** Placement test banner: near-black in both themes, the mascot in a red circle, and the way to the test. */
export function TestBanner() {
  const c = useTheme();
  const { t } = useI18n();
  const dark = useColorScheme() === "dark";
  return (
    <Tap
      onPress={() => router.push("/quiz")}
      scaleTo={0.98}
      accessibilityRole="button"
      accessibilityLabel={t("k_test_cta")}
      style={[{ marginHorizontal: EDGE, height: 128, borderRadius: 28, overflow: "hidden", paddingHorizontal: 18, justifyContent: "center", backgroundColor: night.bg, borderWidth: dark ? 1 : 0, borderColor: night.line }, shadow("#000", 10, 24, dark ? 0 : 0.18)]}
    >
      <View style={{ position: "absolute", right: -36, top: -40, width: 200, height: 200, borderRadius: 100, backgroundColor: c.seal }} />
      <Image source={MASCOT} style={{ position: "absolute", right: 0, bottom: -16, width: 112, height: 144 }} contentFit="cover" contentPosition="top center" />
      <View style={{ maxWidth: "62%", gap: 6 }}>
        <Txt style={{ fontSize: 11, lineHeight: 14, fontWeight: "900", letterSpacing: 1.4, textTransform: "uppercase" }} color={night.redHi}>
          {t("k_test_tag")}
        </Txt>
        <Txt v="h3" color="#fff" style={{ fontSize: 16, lineHeight: 21 }}>
          {t("k_test_q")}
        </Txt>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <Txt v="small" color="#fff" style={{ fontWeight: "800" }}>
            {t("k_test_cta")}
          </Txt>
          <Icon ios="arrow.right" md="arrow_forward" size={14} color="#fff" weight="bold" />
        </View>
      </View>
    </Tap>
  );
}

/** HSK 1–6 as stepping stones: where the placement test put you, and the level after. */
export function HskPath() {
  const c = useTheme();
  const { t } = useI18n();
  const { level } = usePrefs();
  const { dark, card } = useSurface();
  const [w, setW] = useState(0);
  const cell = w / 6;
  const now = level ?? 0;
  return (
    <View style={[{ marginHorizontal: EDGE, borderRadius: 24, padding: 16, gap: 12 }, card]}>
      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <Txt v="h3">{t("k_path")}</Txt>
        <Txt v="caption" muted style={{ fontWeight: "700" }}>
          {now ? t("k_path_n").replace("{n}", String(now)) : t("k_path_none")}
        </Txt>
      </View>
      <View onLayout={(e) => setW(e.nativeEvent.layout.width)}>
        {cell ? (
          <>
            <View style={{ position: "absolute", top: 22, left: cell / 2, right: cell / 2, height: 2, borderRadius: 1, backgroundColor: c.cardAlt }} />
            {now > 1 ? <View style={{ position: "absolute", top: 22, left: cell / 2, width: cell * (now - 1), height: 2, borderRadius: 1, backgroundColor: c.seal }} /> : null}
          </>
        ) : null}
        <View style={{ flexDirection: "row" }}>
          {[1, 2, 3, 4, 5, 6].map((n) => {
            const isNow = n === now;
            const isNext = now > 0 && n === now + 1;
            const passed = now > 0 && n < now;
            const top = n === 6 && !isNow && !isNext;
            const label = isNow ? t("k_now") : isNext ? t("k_next") : top ? t("k_uni") : `HSK ${n}`;
            return (
              <View key={n} style={{ flex: 1, alignItems: "center", gap: 6 }}>
                <View style={{ width: 46, height: 46, borderRadius: 23, alignItems: "center", justifyContent: "center", backgroundColor: isNow ? c.sealSoft : "transparent" }}>
                  <View
                    style={[
                      {
                        width: 36,
                        height: 36,
                        borderRadius: 18,
                        alignItems: "center",
                        justifyContent: "center",
                        backgroundColor: isNow || passed ? c.seal : isNext ? c.card : top ? (dark ? c.cardAlt : "rgba(245,158,11,0.14)") : c.cardAlt,
                        borderWidth: isNext ? 2 : 0,
                        borderColor: c.seal,
                      },
                      isNow ? shadow(c.seal, 6, 14, 0.4) : null,
                    ]}
                  >
                    <Txt style={{ fontSize: 14, lineHeight: 17, fontWeight: "900" }} color={isNow || passed ? "#fff" : isNext ? c.seal : top ? c.gold : c.muted}>
                      {n}
                    </Txt>
                  </View>
                </View>
                <Txt v="caption" color={isNow ? c.seal : undefined} muted={!isNow} style={{ fontSize: 11, lineHeight: 13, fontWeight: isNow || isNext ? "800" : "600" }} numberOfLines={1}>
                  {label}
                </Txt>
              </View>
            );
          })}
        </View>
      </View>
      {now ? null : (
        <Tap onPress={() => router.push("/quiz")} scaleTo={0.97} accessibilityRole="button" style={{ height: 44, borderRadius: 14, backgroundColor: c.seal, alignItems: "center", justifyContent: "center" }}>
          <Txt v="h3" color="#fff" style={{ fontSize: 15 }}>
            {t("a_test2_btn")}
          </Txt>
        </Tap>
      )}
    </View>
  );
}
