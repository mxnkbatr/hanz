import * as Crypto from "expo-crypto";
import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, TextInput, useColorScheme, View } from "react-native";
import Animated, { FadeIn, FadeInDown, LinearTransition, ZoomIn } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { LEVEL_GLYPH, LEVEL_TINT, useCourseText } from "@/components/course";
import { Confetti } from "@/components/game-ui";
import { useNextStage } from "@/components/progress";
import { haptic, Icon, Tap, Txt } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { useContent } from "@/lib/content";
import { useI18n } from "@/lib/i18n";
import { registerPush } from "@/lib/push";
import { ensurePermission } from "@/lib/reminders";
import { supabase } from "@/lib/supabase";
import { displayIdentity, formatPrice, loc, normalizePhone, plansForLevel, programs } from "@/shared";
import { hanziSerif, night, shadow, useTheme } from "@/theme";

const MASCOT = require("@/assets/images/mascot-hero.png");
const LEVELS = ["hsk1", "hsk2", "hsk3", "hsk4", "hsk5", "hsk6"];
const intensive = programs.find((p) => p.id === "intensive");
const EDGE = 16;

/** Small numbered step title: ① ТӨЛБӨРИЙН БАГЦ. */
function Step({ n, title }: { n: number; title: string }) {
  const dark = useColorScheme() === "dark";
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginTop: 8 }}>
      <View style={{ width: 24, height: 24, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: dark ? "#fff" : night.bg }}>
        <Txt style={{ fontSize: 12, lineHeight: 15, fontWeight: "900" }} color={dark ? night.bg : "#fff"}>
          {n}
        </Txt>
      </View>
      <Txt v="caption" muted style={{ fontWeight: "900", letterSpacing: 2, textTransform: "uppercase" }}>
        {title}
      </Txt>
    </View>
  );
}

/** Input with the label inside the box; ink border on focus, green when valid. */
function Box({
  label,
  value,
  onText,
  prefix,
  ok,
  error,
  ...rest
}: { label: string; value: string; onText: (v: string) => void; prefix?: string; ok?: boolean; error?: string } & Omit<React.ComponentProps<typeof TextInput>, "value" | "onChangeText" | "onChange">) {
  const c = useTheme();
  const [focus, setFocus] = useState(false);
  const border = error ? c.seal : ok ? "#16A34A" : focus ? c.ink : c.line;
  return (
    <View style={{ gap: 4 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12, minHeight: 64, paddingHorizontal: 16, borderRadius: 18, borderWidth: focus || ok || error ? 2 : 1, borderColor: border, backgroundColor: c.card }}>
        {prefix ? (
          <>
            <Txt v="h3" muted>
              {prefix}
            </Txt>
            <View style={{ width: 1, height: 28, backgroundColor: c.line }} />
          </>
        ) : null}
        <View style={{ flex: 1, paddingVertical: 10 }}>
          <Txt v="caption" muted style={{ fontWeight: "700" }}>
            {label}
          </Txt>
          <TextInput
            value={value}
            onChangeText={onText}
            onFocus={() => setFocus(true)}
            onBlur={() => setFocus(false)}
            placeholderTextColor={c.muted}
            style={{ fontSize: 18, fontWeight: "700", color: c.ink, padding: 0, marginTop: 2 }}
            {...rest}
          />
        </View>
        {ok ? (
          <Animated.View entering={ZoomIn} style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: "#16A34A", alignItems: "center", justifyContent: "center" }}>
            <Icon ios="checkmark" md="check" size={14} color="#fff" weight="bold" />
          </Animated.View>
        ) : null}
      </View>
      {error ? (
        <Txt v="caption" color={c.seal} style={{ marginLeft: 6 }}>
          {error}
        </Txt>
      ) : null}
    </View>
  );
}

function Chip({ label, on, pin, onPress }: { label: string; on: boolean; pin?: boolean; onPress: () => void }) {
  const c = useTheme();
  const dark = useColorScheme() === "dark";
  return (
    <Tap
      onPress={onPress}
      scaleTo={0.96}
      accessibilityRole="radio"
      accessibilityState={{ checked: on }}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
        height: 46,
        paddingHorizontal: 16,
        borderRadius: 999,
        borderWidth: 2,
        borderColor: on ? c.seal : "transparent",
        backgroundColor: on ? (dark ? "#3A1416" : "#FDE7E7") : c.card,
      }}
    >
      {pin ? <Icon ios="mappin.and.ellipse" md="location_on" size={15} color={on ? c.seal : c.ink} /> : null}
      <Txt v="small" color={on ? c.seal : c.ink} style={{ fontWeight: "800" }}>
        {label}
      </Txt>
    </Tap>
  );
}

export default function Enroll() {
  const c = useTheme();
  const dark = useColorScheme() === "dark";
  const insets = useSafeAreaInsets();
  const { t, lang } = useI18n();
  const { session } = useAuth();
  const { courses, branches } = useContent();
  const params = useLocalSearchParams<{ course?: string; plan?: string }>();
  const fromCourse = LEVELS.includes(params.course ?? "");

  const [level, setLevel] = useState(fromCourse ? params.course! : "hsk1");
  const [pickLevel, setPickLevel] = useState(!fromCourse);
  const plans = plansForLevel(intensive, level);
  const [planId, setPlanId] = useState(plans.find((p) => p.id === params.plan)?.id ?? plans[0]?.id);
  const plan = plans.find((p) => p.id === planId) ?? plans[0];
  const best = plans.length > 1 ? plans.reduce((a, p) => (p.amount > a.amount ? p : a), plans[0]) : undefined;

  const places = [
    ...branches.map((b) => ({ id: b.id, label: loc(lang, t, b.title, b.titleKey), pin: true })),
    { id: "online", label: t("k_online"), pin: false },
  ];
  const [place, setPlace] = useState(places[0]?.id);
  const placeLabel = places.find((p) => p.id === place)?.label ?? "";

  const course = courses.find((x) => x.id === level) ?? courses[0];
  const txt = useCourseText(course);
  const n = Number(level.slice(3));
  const next = useNextStage();

  const accountPhone = session?.user?.email?.endsWith("@phone.khanz.mn") ? displayIdentity(session.user.email) : "";
  const [name, setName] = useState("");
  const [phone, setPhone] = useState(accountPhone);
  const [errors, setErrors] = useState<{ name?: string; phone?: string; form?: string }>({});
  const [phase, setPhase] = useState<"form" | "sending" | "done">("form");
  const [sentId, setSentId] = useState("");
  const phoneOk = !!normalizePhone(phone);

  const choose = (l: string) => {
    haptic.tap();
    setLevel(l);
    const nextPlans = plansForLevel(intensive, l);
    if (!nextPlans.some((p) => p.id === planId)) setPlanId(nextPlans[0]?.id);
    if (fromCourse) setPickLevel(false);
  };

  async function submit() {
    const ph = normalizePhone(phone);
    const errs = { name: name.trim() ? undefined : t("a_need_name"), phone: ph ? undefined : t("a_need_phone") };
    setErrors(errs);
    if (errs.name || errs.phone) {
      haptic.error();
      return;
    }
    setPhase("sending");
    const message = [
      "Mobile app",
      `${t("enroll_program")}: ${t(intensive?.labelKey ?? "program_intensive")}`,
      `${t("enroll_level")}: ${level.toUpperCase()}`,
      plan ? `${t("enroll_plan")}: ${t(plan.labelKey)} · ${formatPrice(plan.amount)}` : "",
      placeLabel ? `${t("e_branch")}: ${placeLabel}` : "",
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
    setSentId(id);
    setPhase("done");
  }

  /* ------------------------------------------------------------ welcome */
  if (phase === "done") {
    const first = name.trim().split(/\s+/)[0];
    const [a, b] = t("e_done_d").replace("{l}", `HSK ${n}`).split("{p}");
    return (
      <View style={{ flex: 1, backgroundColor: c.seal, paddingHorizontal: 24, paddingBottom: insets.bottom + 20, justifyContent: "flex-end", overflow: "hidden" }}>
        <Txt style={{ position: "absolute", top: 40, left: -10, right: -10, textAlign: "center", fontSize: 220, lineHeight: 260, fontWeight: "900", fontFamily: hanziSerif, color: "rgba(255,255,255,0.1)" }}>欢迎</Txt>
        <Confetti count={50} />
        <Animated.View entering={ZoomIn.springify().damping(12)} style={{ alignSelf: "center", width: 250, height: 250, borderRadius: 125, borderWidth: 14, borderColor: "rgba(255,255,255,0.18)", overflow: "hidden", marginBottom: 26 }}>
          <Image source={MASCOT} style={{ width: "100%", height: "100%" }} contentFit="cover" contentPosition="top" />
        </Animated.View>
        <Animated.View entering={FadeInDown.delay(200)} style={{ alignItems: "center", gap: 12 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 16, height: 32, borderRadius: 999, backgroundColor: "#fff" }}>
            <Icon ios="checkmark" md="check" size={13} color={c.seal} weight="bold" />
            <Txt v="caption" color={c.seal} style={{ fontWeight: "900", letterSpacing: 1.5, textTransform: "uppercase" }}>
              {t("e_sent_tag")}
            </Txt>
          </View>
          <Txt color="#fff" style={{ fontSize: 30, lineHeight: 38, fontWeight: "900", textAlign: "center" }}>
            <Txt color="#fff" style={{ fontSize: 30, lineHeight: 38, fontWeight: "900", fontFamily: hanziSerif }}>
              欢迎
            </Txt>
            {first ? `, ${first}!` : "!"}
          </Txt>
          <Txt v="body" color="rgba(255,255,255,0.92)" style={{ textAlign: "center", lineHeight: 23 }}>
            {a}
            <Txt v="body" color="#fff" style={{ fontWeight: "900" }}>
              {normalizePhone(phone)?.replace(/^\+?976/, "").replace(/(\d{4})(\d{4})/, "$1 $2")}
            </Txt>
            {b}
          </Txt>
        </Animated.View>
        <Animated.View entering={FadeIn.delay(450)} style={{ gap: 12, marginTop: 24 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 14, padding: 14, borderRadius: 20, backgroundColor: "rgba(0,0,0,0.16)" }}>
            <View style={{ width: 52, height: 52, borderRadius: 16, backgroundColor: "#F59E0B", alignItems: "center", justifyContent: "center" }}>
              <Txt style={{ fontSize: 16, fontWeight: "900" }} color="#141414">
                +50
              </Txt>
            </View>
            <Txt v="small" color="#fff" style={{ flex: 1, fontWeight: "800" }}>
              {t("e_try_xp")}
            </Txt>
          </View>
          <Tap
            onPress={() => (next ? router.replace({ pathname: "/game/[id]", params: { id: next.id } }) : router.replace("/play"))}
            scaleTo={0.97}
            accessibilityRole="button"
            style={{ height: 58, borderRadius: 20, backgroundColor: "#fff", alignItems: "center", justifyContent: "center" }}
          >
            <Txt v="h3" color={c.seal}>
              {t("e_first_lesson")}
            </Txt>
          </Tap>
          {plan?.amount ? (
            <Tap onPress={() => router.replace({ pathname: "/pay", params: { id: sentId } })} accessibilityRole="button" style={{ height: 50, borderRadius: 18, borderWidth: 1.5, borderColor: "rgba(255,255,255,0.6)", alignItems: "center", justifyContent: "center" }}>
              <Txt v="small" color="#fff" style={{ fontWeight: "800" }}>
                {t("e_pay_now").replace("{p}", formatPrice(plan.amount))}
              </Txt>
            </Tap>
          ) : null}
          <Tap onPress={() => router.dismissTo("/")} accessibilityRole="button" style={{ height: 44, alignItems: "center", justifyContent: "center" }}>
            <Txt v="small" color="#fff" style={{ fontWeight: "800" }}>
              {t("e_home")}
            </Txt>
          </Tap>
        </Animated.View>
      </View>
    );
  }

  /* ---------------------------------------------------------------- form */
  // Step numbers: the level step only shows when the level is being picked.
  const s0 = pickLevel ? 1 : 0;
  const sPlan = plans.length ? s0 + 1 : s0;
  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1, backgroundColor: c.bg }}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: EDGE, paddingTop: 28, paddingBottom: insets.bottom + 28, gap: 14 }}>
        {/* Title */}
        <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 12 }}>
          <View style={{ flex: 1 }}>
            <Txt style={{ fontSize: 30, lineHeight: 36, fontWeight: "900", letterSpacing: -0.5 }}>{t("a_enroll")}</Txt>
            <Txt v="body" muted style={{ fontWeight: "700" }}>
              {t("e_sub")}
            </Txt>
          </View>
          <Tap
            onPress={() => (router.canGoBack() ? router.back() : router.dismissTo("/"))}
            accessibilityRole="button"
            accessibilityLabel={t("i_back")}
            style={{ width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center", backgroundColor: c.card }}
          >
            <Icon ios="xmark" md="close" size={17} color={c.ink} weight="bold" />
          </Tap>
        </View>

        {/* Course card (came from a course) */}
        {fromCourse && !pickLevel ? (
          <Animated.View entering={FadeIn} style={{ flexDirection: "row", alignItems: "center", gap: 14, padding: 14, borderRadius: 24, backgroundColor: LEVEL_TINT[n] ?? c.seal }}>
            <View style={{ width: 56, height: 56, borderRadius: 16, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(255,255,255,0.18)" }}>
              <Txt color="#fff" style={{ fontSize: 30, lineHeight: 36, fontWeight: "900", fontFamily: hanziSerif }}>
                {LEVEL_GLYPH[n]}
              </Txt>
            </View>
            <View style={{ flex: 1 }}>
              <Txt v="caption" color="rgba(255,255,255,0.85)" style={{ fontWeight: "900", letterSpacing: 1.5, textTransform: "uppercase" }} numberOfLines={1}>
                {txt.tag} · {course.format === "online" ? t("k_online") : t("k_classroom")}
              </Txt>
              <Txt color="#fff" style={{ fontSize: 20, lineHeight: 26, fontWeight: "900" }}>
                HSK {n}
              </Txt>
              {txt.head ? (
                <Txt v="caption" color="rgba(255,255,255,0.9)" numberOfLines={1}>
                  {txt.head}
                </Txt>
              ) : null}
            </View>
            <Tap onPress={() => setPickLevel(true)} accessibilityRole="button" hitSlop={10} style={{ alignSelf: "flex-start" }}>
              <Txt v="small" color="#fff" style={{ fontWeight: "900", textDecorationLine: "underline" }}>
                {t("e_change")}
              </Txt>
            </Tap>
          </Animated.View>
        ) : null}

        {/* Level grid */}
        {pickLevel ? (
          <Animated.View entering={FadeIn} layout={LinearTransition} style={{ gap: 12 }}>
            <Step n={1} title={t("enroll_level")} />
            <View style={{ flexDirection: "row", gap: 8 }}>
              {LEVELS.map((l) => {
                const on = l === level;
                return (
                  <Tap
                    key={l}
                    onPress={() => choose(l)}
                    scaleTo={0.94}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: on }}
                    style={{ flex: 1, height: 62, borderRadius: 16, alignItems: "center", justifyContent: "center", backgroundColor: on ? c.seal : c.card, borderWidth: dark && !on ? 1 : 0, borderColor: c.line }}
                  >
                    <Txt style={{ fontSize: 20, lineHeight: 24, fontWeight: "900" }} color={on ? "#fff" : c.ink}>
                      {l.slice(3)}
                    </Txt>
                    <Txt style={{ fontSize: 9, lineHeight: 11, fontWeight: "800" }} color={on ? "rgba(255,255,255,0.85)" : c.muted}>
                      HSK
                    </Txt>
                  </Tap>
                );
              })}
            </View>
            <Tap onPress={() => router.push("/quiz")} accessibilityRole="link" style={{ alignSelf: "flex-start" }}>
              <Txt v="small" muted style={{ fontWeight: "700" }}>
                {t("e_unsure")}{" "}
                <Txt v="small" color={c.seal} style={{ fontWeight: "900" }}>
                  {t("e_take_test")} →
                </Txt>
              </Txt>
            </Tap>
          </Animated.View>
        ) : null}

        {/* Plans */}
        {plans.length ? (
          <View style={{ gap: 12 }}>
            <Step n={sPlan} title={t("e_plan")} />
            {plans.map((p) => {
              const on = p.id === plan?.id;
              const sub = p.id === "m6" ? t("cd_plan_m6") : t("cd_plan_m1").replace("{n}", String(n));
              return (
                <Tap
                  key={p.id}
                  onPress={() => {
                    haptic.tap();
                    setPlanId(p.id);
                  }}
                  scaleTo={0.98}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: on }}
                  style={{ flexDirection: "row", alignItems: "center", gap: 14, padding: 18, marginTop: best?.id === p.id ? 6 : 0, borderRadius: 22, backgroundColor: c.card, borderWidth: 2, borderColor: on ? c.seal : dark ? c.line : "transparent" }}
                >
                  {best?.id === p.id ? (
                    <View style={{ position: "absolute", top: -12, right: 16, paddingHorizontal: 10, paddingVertical: 3, borderRadius: 999, backgroundColor: "#F59E0B" }}>
                      <Txt style={{ fontSize: 11, lineHeight: 14, fontWeight: "900" }} color="#141414">
                        {t("cd_best")}
                      </Txt>
                    </View>
                  ) : null}
                  <View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: on ? 7 : 2, borderColor: on ? c.seal : c.muted, backgroundColor: on ? "#fff" : "transparent" }} />
                  <View style={{ flex: 1 }}>
                    <Txt v="h3" style={{ fontSize: 16 }}>
                      {t(p.labelKey)}
                    </Txt>
                    <Txt v="caption" muted>
                      {sub}
                    </Txt>
                  </View>
                  <Txt v="h3" color={on ? c.ink : c.seal} style={{ fontWeight: "900" }}>
                    {formatPrice(p.amount)}
                  </Txt>
                </Tap>
              );
            })}
          </View>
        ) : null}

        {/* Branch */}
        <View style={{ gap: 12 }}>
          <Step n={sPlan + 1} title={t("e_branch")} />
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {places.map((p) => (
              <Chip key={p.id} label={p.label} pin={p.pin} on={p.id === place} onPress={() => setPlace(p.id)} />
            ))}
          </View>
        </View>

        {/* Contact */}
        <View style={{ gap: 12 }}>
          <Step n={sPlan + 2} title={t("e_contact")} />
          <Box label={t("a_your_name")} value={name} onText={setName} autoComplete="name" textContentType="name" returnKeyType="next" error={errors.name} />
          <Box
            label={t("a_your_phone")}
            prefix="+976"
            value={phone}
            onText={setPhone}
            ok={phoneOk}
            keyboardType="phone-pad"
            autoComplete="tel"
            textContentType="telephoneNumber"
            placeholder="9911 2233"
            maxLength={14}
            error={errors.phone}
          />
        </View>

        {/* Summary */}
        <View style={{ marginTop: 8, borderRadius: 24, padding: 18, gap: 14, overflow: "hidden", backgroundColor: dark ? night.raised : night.bg, borderWidth: dark ? 1 : 0, borderColor: night.line }}>
          <Txt style={{ position: "absolute", right: -6, top: -18, fontSize: 120, lineHeight: 140, fontWeight: "900", fontFamily: hanziSerif, color: "rgba(229,38,43,0.32)" }}>好</Txt>
          <Txt v="caption" color={night.redHi} style={{ fontWeight: "900", letterSpacing: 2, textTransform: "uppercase" }}>
            {t("e_your_pick")}
          </Txt>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {[`HSK ${n}`, plan ? t(plan.labelKey) : "", placeLabel].filter(Boolean).map((x) => (
              <View key={x} style={{ paddingHorizontal: 12, height: 32, justifyContent: "center", borderRadius: 999, backgroundColor: "rgba(255,255,255,0.1)" }}>
                <Txt v="small" color="#fff" style={{ fontWeight: "800" }}>
                  {x}
                </Txt>
              </View>
            ))}
          </View>
          <View style={{ height: 1, backgroundColor: "rgba(255,255,255,0.12)" }} />
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <Txt v="small" color={night.muted} style={{ fontWeight: "700" }}>
              {t("e_total")}
            </Txt>
            <Txt color="#fff" style={{ fontSize: 26, lineHeight: 32, fontWeight: "900" }}>
              {plan ? formatPrice(plan.amount) : "—"}
            </Txt>
          </View>
        </View>

        {errors.form ? (
          <Txt v="small" color={c.seal}>
            {errors.form}
          </Txt>
        ) : null}
        <Tap
          onPress={submit}
          disabled={phase === "sending"}
          scaleTo={0.97}
          accessibilityRole="button"
          style={[{ flexDirection: "row", gap: 10, height: 60, borderRadius: 22, alignItems: "center", justifyContent: "center", backgroundColor: c.seal, opacity: phase === "sending" ? 0.7 : 1 }, shadow(c.seal, 10, 24, 0.35)]}
        >
          <Txt v="h3" color="#fff">
            {phase === "sending" ? t("a_sending") : t("e_send")}
          </Txt>
          <Icon ios="arrow.right" md="arrow_forward" size={18} color="#fff" weight="bold" />
        </Tap>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6 }}>
          <Icon ios="checkmark.shield" md="verified_user" size={15} color="#16A34A" />
          <Txt v="caption" muted style={{ fontWeight: "700" }}>
            {t("e_trust")}
          </Txt>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
