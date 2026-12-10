import * as Crypto from "expo-crypto";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import Animated, { FadeIn, FadeInDown, ZoomIn } from "react-native-reanimated";

import { Field } from "@/components/field";
import { SheetHeader } from "@/components/screen";
import { Button, haptic, Icon, Tap, Txt } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { registerPush } from "@/lib/push";
import { ensurePermission } from "@/lib/reminders";
import { supabase } from "@/lib/supabase";
import { displayIdentity, formatPrice, normalizePhone, plansForLevel, programs } from "@/shared";
import { radius, space, useTheme } from "@/theme";

const LEVELS = ["hsk1", "hsk2", "hsk3", "hsk4", "hsk5", "hsk6"];
const intensive = programs.find((p) => p.id === "intensive");

export default function Enroll() {
  const c = useTheme();
  const { t } = useI18n();
  const { session } = useAuth();
  const params = useLocalSearchParams<{ course?: string; plan?: string }>();

  const [level, setLevel] = useState(LEVELS.includes(params.course ?? "") ? params.course! : "hsk1");
  const plans = plansForLevel(intensive, level);
  const [planId, setPlanId] = useState(plans.find((p) => p.id === params.plan)?.id ?? plans[0]?.id);
  const plan = plans.find((p) => p.id === planId) ?? plans[0];

  const accountPhone = session?.user?.email?.endsWith("@phone.khanz.mn") ? displayIdentity(session.user.email) : "";
  const [name, setName] = useState("");
  const [phone, setPhone] = useState(accountPhone);
  const [errors, setErrors] = useState<{ name?: string; phone?: string; form?: string }>({});
  const [phase, setPhase] = useState<"form" | "sending" | "done">("form");

  async function submit() {
    const ph = normalizePhone(phone);
    const next = { name: name.trim() ? undefined : t("a_need_name"), phone: ph ? undefined : t("a_need_phone") };
    setErrors(next);
    if (next.name || next.phone) {
      haptic.error();
      return;
    }
    setPhase("sending");
    const message = [
      "Mobile app",
      `${t("enroll_program")}: ${t(intensive?.labelKey ?? "program_intensive")}`,
      `${t("enroll_level")}: ${level.toUpperCase()}`,
      plan ? `${t("enroll_plan")}: ${t(plan.labelKey)} · ${formatPrice(plan.amount)}` : "",
    ]
      .filter(Boolean)
      .join("\n");
    // Our own id, so the payment step can find this row (guests can't read it back).
    const id = Crypto.randomUUID();
    const base = { id, name: name.trim(), phone: ph, kind: "course", interest: "intensive", child_age: null, message };
    let { error } = await supabase
      .from("enrollments")
      .insert({ ...base, hsk_level: level, plan: plan?.id ?? null, plan_price: plan?.amount ?? null });
    // Older databases lack the v2 columns; the message still carries level and plan.
    if (error && /hsk_level|plan/.test(error.message)) ({ error } = await supabase.from("enrollments").insert(base));
    if (error) {
      haptic.error();
      setErrors({ form: t("form_err") });
      setPhase("form");
      return;
    }
    haptic.success();
    // Ask once, at the moment it obviously helps: "we'll tell you when it's confirmed".
    if (session) void ensurePermission().then((ok) => ok && registerPush());
    // A paid plan goes straight on to QPay; otherwise the thank-you screen.
    if (plan?.amount) {
      router.replace({ pathname: "/pay", params: { id } });
      return;
    }
    setPhase("done");
  }

  if (phase === "done") {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: space.xxl, gap: space.lg }}>
        <Animated.View
          entering={ZoomIn.springify().damping(10).stiffness(160)}
          style={{ width: 108, height: 108, borderRadius: 30, backgroundColor: c.seal, alignItems: "center", justifyContent: "center", transform: [{ rotate: "-8deg" }] }}
        >
          <Icon ios="checkmark" md="check" size={54} color="#fff" weight="bold" />
        </Animated.View>
        <Animated.View entering={FadeInDown.delay(200)} style={{ alignItems: "center", gap: 8 }}>
          <Txt v="title" style={{ textAlign: "center" }}>
            {t("a_sent_t")}
          </Txt>
          <Txt v="body" muted style={{ textAlign: "center" }}>
            {t("a_sent_d")}
          </Txt>
        </Animated.View>
        <Animated.View entering={FadeIn.delay(400)} style={{ alignSelf: "stretch", marginTop: space.lg }}>
          <Button tone="ink" title={t("a_done")} onPress={() => router.back()} />
        </Animated.View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: space.xl, paddingTop: space.xxl, gap: space.xl }}>
        <SheetHeader title={t("a_enroll")} />

        <View style={{ gap: space.sm }}>
          <Txt v="label" muted>
            {t("enroll_level")}
          </Txt>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: space.sm }}>
            {LEVELS.map((l) => {
              const on = l === level;
              return (
                <Tap
                  key={l}
                  onPress={() => {
                    setLevel(l);
                    const nextPlans = plansForLevel(intensive, l);
                    if (!nextPlans.some((p) => p.id === planId)) setPlanId(nextPlans[0]?.id);
                  }}
                  style={{ width: 64, height: 48, borderRadius: radius.md, alignItems: "center", justifyContent: "center", backgroundColor: on ? c.seal : c.card, borderWidth: on ? 0 : 1, borderColor: c.line }}
                >
                  <Txt v="h3" color={on ? c.onSeal : c.ink}>
                    {l.slice(3)}
                  </Txt>
                  <Txt v="caption" color={on ? "rgba(255,255,255,0.8)" : c.muted} style={{ fontSize: 9, lineHeight: 11 }}>
                    HSK
                  </Txt>
                </Tap>
              );
            })}
          </View>
        </View>

        {plans.length ? (
          <View style={{ gap: space.sm }}>
            <Txt v="label" muted>
              {t("a_choose_plan")}
            </Txt>
            {plans.map((p) => {
              const on = p.id === plan?.id;
              return (
                <Tap
                  key={p.id}
                  onPress={() => setPlanId(p.id)}
                  style={{ flexDirection: "row", alignItems: "center", gap: space.md, padding: space.lg, borderRadius: radius.lg, backgroundColor: c.card, borderWidth: 2, borderColor: on ? c.seal : c.line }}
                >
                  <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: on ? c.seal : c.muted, alignItems: "center", justifyContent: "center" }}>
                    {on ? <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: c.seal }} /> : null}
                  </View>
                  <Txt v="h3" style={{ flex: 1 }}>
                    {t(p.labelKey)}
                  </Txt>
                  <Txt v="h3" color={c.seal}>
                    {formatPrice(p.amount)}
                  </Txt>
                </Tap>
              );
            })}
          </View>
        ) : null}

        <Field label={t("a_your_name")} value={name} onChangeText={setName} autoComplete="name" textContentType="name" returnKeyType="next" error={errors.name} />
        <Field
          label={t("a_your_phone")}
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
          autoComplete="tel"
          textContentType="telephoneNumber"
          placeholder="9911 2233"
          maxLength={14}
          error={errors.phone}
        />

        {errors.form ? (
          <Txt v="small" color={c.seal}>
            {errors.form}
          </Txt>
        ) : null}
        <Button title={phase === "sending" ? t("a_sending") : t("a_send")} disabled={phase === "sending"} onPress={submit} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
