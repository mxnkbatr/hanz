import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Linking, ScrollView, View } from "react-native";
import Animated, { FadeIn, FadeInDown, ZoomIn } from "react-native-reanimated";

import { Confetti } from "@/components/game-ui";
import { SheetHeader } from "@/components/screen";
import { Button, haptic, Icon, Tap, Txt } from "@/components/ui";
import { useI18n } from "@/lib/i18n";
import { checkPaid, createInvoice, type QpayInvoice } from "@/lib/qpay";
import { formatPrice } from "@/shared";
import { radius, space, useTheme } from "@/theme";

type State = { kind: "loading" } | { kind: "invoice"; invoice: QpayInvoice } | { kind: "paid" } | { kind: "error" };

/** QPay for one enrolment: bank apps on this phone first, the QR for paying from another. */
export default function Pay() {
  const c = useTheme();
  const { t } = useI18n();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [state, setState] = useState<State>({ kind: "loading" });

  useEffect(() => {
    let alive = true;
    if (!id) return;
    void createInvoice(id).then((r) => {
      if (!alive) return;
      if (r.paid) setState({ kind: "paid" });
      else if (r.invoice) setState({ kind: "invoice", invoice: r.invoice });
      else setState({ kind: "error" });
    });
    return () => {
      alive = false;
    };
  }, [id]);

  // While the invoice is open, ask every 5 s whether it has been paid.
  useEffect(() => {
    if (state.kind !== "invoice" || !id) return;
    const timer = setInterval(() => {
      void checkPaid(id).then((paid) => {
        if (paid) {
          haptic.success();
          setState({ kind: "paid" });
        }
      });
    }, 5000);
    return () => clearInterval(timer);
  }, [state.kind, id]);

  return (
    <ScrollView contentContainerStyle={{ padding: space.xl, paddingTop: space.xxl, gap: space.lg }}>
      {state.kind === "paid" ? <Confetti count={50} /> : null}
      <SheetHeader title={t("p_title")} />

      {state.kind === "loading" ? (
        <View style={{ height: 260, alignItems: "center", justifyContent: "center", gap: space.md }}>
          <ActivityIndicator color={c.seal} />
          <Txt v="small" muted>
            {t("p_making")}
          </Txt>
        </View>
      ) : null}

      {state.kind === "error" ? (
        <Animated.View entering={FadeIn} style={{ gap: space.md, padding: space.xl, borderRadius: radius.xl, backgroundColor: c.card }}>
          <Icon ios="clock.badge.exclamationmark" md="schedule" size={30} color={c.seal} />
          <Txt v="h3">{t("p_err_t")}</Txt>
          <Txt v="body" muted>
            {t("p_err_d")}
          </Txt>
          <Button tone="ink" title={t("a_done")} onPress={() => router.back()} />
        </Animated.View>
      ) : null}

      {state.kind === "paid" ? (
        <View style={{ alignItems: "center", gap: space.lg, paddingVertical: space.xl }}>
          <Animated.View entering={ZoomIn.springify().damping(9)} style={{ width: 110, height: 110, borderRadius: 32, backgroundColor: c.success, alignItems: "center", justifyContent: "center", transform: [{ rotate: "-6deg" }] }}>
            <Icon ios="checkmark" md="check" size={54} color="#fff" weight="bold" />
          </Animated.View>
          <Txt v="title" style={{ textAlign: "center" }}>
            {t("p_paid_t")}
          </Txt>
          <Txt v="body" muted style={{ textAlign: "center" }}>
            {t("p_paid_d")}
          </Txt>
          <Button title={t("a_done")} onPress={() => router.back()} style={{ alignSelf: "stretch" }} />
        </View>
      ) : null}

      {state.kind === "invoice" ? (
        <Animated.View entering={FadeInDown.springify().damping(18)} style={{ gap: space.lg }}>
          <View style={{ alignItems: "center", padding: space.lg, borderRadius: radius.xl, backgroundColor: c.ink }}>
            <Txt v="label" color={c.muted}>
              {t("p_amount")}
            </Txt>
            <Txt v="num" color={c.bg} style={{ fontSize: 34, lineHeight: 40 }}>
              {formatPrice(state.invoice.amount)}
            </Txt>
          </View>

          <Txt v="label" muted>
            {t("p_banks")}
          </Txt>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: space.sm }}>
            {state.invoice.urls.map((u) => (
              <Tap
                key={u.name + u.link}
                onPress={() => Linking.openURL(u.link).catch(() => undefined)}
                style={{ width: 96, alignItems: "center", gap: 6, padding: space.sm, borderRadius: radius.md, backgroundColor: c.card, borderWidth: 1, borderColor: c.line }}
              >
                <Image source={u.logo} style={{ width: 44, height: 44, borderRadius: 12 }} contentFit="cover" />
                <Txt v="caption" numberOfLines={1}>
                  {u.description || u.name}
                </Txt>
              </Tap>
            ))}
          </View>

          <Txt v="label" muted>
            {t("p_qr")}
          </Txt>
          <View style={{ alignItems: "center", padding: space.lg, borderRadius: radius.xl, backgroundColor: "#fff" }}>
            <Image source={{ uri: `data:image/png;base64,${state.invoice.qr_image}` }} style={{ width: 220, height: 220 }} contentFit="contain" />
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 }}>
            <ActivityIndicator size="small" color={c.muted} />
            <Txt v="caption" muted>
              {t("p_waiting")}
            </Txt>
          </View>
        </Animated.View>
      ) : null}
    </ScrollView>
  );
}
