import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { useEffect, useState, type ReactNode } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Linking, Platform, ScrollView, TextInput, View, type TextInputProps } from "react-native";
import Animated, { FadeIn, FadeInDown, FadeOut, useAnimatedStyle, useSharedValue, withSpring, ZoomIn } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { haptic, Icon, Tap, Txt } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { useContent } from "@/lib/content";
import { useI18n } from "@/lib/i18n";
import { radius, shadow, space, useTheme } from "@/theme";

const MASCOT = require("@/assets/images/mascot-hero.png");

type Mode = "in" | "up";

/** "99112233" → "9911 2233" as it is typed; emails are left alone. */
function formatIdentity(v: string) {
  if (v.includes("@") || /[a-z]/i.test(v)) return v;
  const d = v.replace(/\D/g, "").replace(/^976/, "").slice(0, 8);
  return d.length > 4 ? `${d.slice(0, 4)} ${d.slice(4)}` : d;
}

/** 0–4: length, digits, letters, symbols. */
function strength(pw: string) {
  if (!pw) return 0;
  let s = pw.length >= 6 ? 1 : 0;
  if (pw.length >= 10) s++;
  if (/\d/.test(pw) && /[a-z]/i.test(pw)) s++;
  if (/[^a-z0-9]/i.test(pw)) s++;
  return s;
}

/** Labelled input with a leading icon, an optional trailing control and an error line. */
function Input({ icon, md, label, error, right, prefix, ...rest }: TextInputProps & { icon: string; md: string; label: string; error?: string; right?: ReactNode; prefix?: string }) {
  const c = useTheme();
  const [focus, setFocus] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      <Txt v="caption" muted style={{ marginLeft: 4 }}>
        {label}
      </Txt>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 10,
          height: 56,
          paddingHorizontal: space.lg,
          borderRadius: radius.lg,
          backgroundColor: c.card,
          borderWidth: 1.5,
          borderColor: error ? c.seal : focus ? c.ink : c.line,
        }}
      >
        <Icon ios={icon as never} md={md as never} size={18} color={focus ? c.seal : c.muted} />
        {prefix ? (
          <Txt v="body" style={{ fontWeight: "700" }}>
            {prefix}
          </Txt>
        ) : null}
        <TextInput
          placeholderTextColor={c.muted}
          selectionColor={c.seal}
          onFocus={() => setFocus(true)}
          onBlur={() => setFocus(false)}
          style={{ flex: 1, fontSize: 17, color: c.ink, outlineWidth: 0 }}
          {...rest}
        />
        {right}
      </View>
      {error ? (
        <Animated.View entering={FadeIn}>
          <Txt v="caption" color={c.seal} style={{ marginLeft: 4 }}>
            {error}
          </Txt>
        </Animated.View>
      ) : null}
    </View>
  );
}

/** Sign in / create an account: same accounts as khanz.mn (phone + password, or staff email). */
export default function SignIn() {
  const c = useTheme();
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const { signIn, signUp } = useAuth();
  const { academy } = useContent();
  const [mode, setMode] = useState<Mode>("in");
  const [name, setName] = useState("");
  const [identity, setIdentity] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [forgot, setForgot] = useState(false);

  // Sliding pill under the Sign in / Create account switch.
  const [w, setW] = useState(0);
  const pill = useSharedValue(0);
  useEffect(() => {
    pill.set(withSpring(mode === "in" ? 0 : 1, { damping: 18, stiffness: 200 }));
  }, [mode, pill]);
  const pillStyle = useAnimatedStyle(() => ({ transform: [{ translateX: pill.value * (w / 2) }] }));

  const close = () => (router.canGoBack() ? router.back() : router.replace("/"));
  const level = strength(password);
  const levelColor = ["#C9C4BC", c.seal, "#E08A1E", "#C8A400", c.success][level];

  async function submit() {
    const e: Record<string, string> = {};
    if (mode === "up" && !name.trim()) e.name = t("a_need_name");
    if (!identity.trim()) e.identity = t("a_need_phone");
    if (password.length < 6) e.password = t("a_pw_short");
    if (mode === "up" && confirm !== password) e.confirm = t("au_mismatch");
    setErrors(e);
    if (Object.keys(e).length) {
      haptic.error();
      return;
    }
    setBusy(true);
    const res = mode === "in" ? await signIn(identity, password) : await signUp(identity, password, name);
    setBusy(false);
    if (res.error) {
      haptic.error();
      setErrors({ form: t(res.error) });
      return;
    }
    haptic.success();
    setDone(true);
    setTimeout(close, 1100);
  }

  if (done) {
    return (
      <View style={{ flex: 1, backgroundColor: c.bg, alignItems: "center", justifyContent: "center", gap: space.lg }}>
        <Animated.View entering={ZoomIn.springify().damping(9)} style={{ width: 110, height: 110, borderRadius: 32, backgroundColor: c.seal, alignItems: "center", justifyContent: "center", transform: [{ rotate: "-8deg" }] }}>
          <Icon ios="checkmark" md="check" size={54} color="#fff" weight="bold" />
        </Animated.View>
        <Animated.View entering={FadeInDown.delay(150)}>
          <Txt v="title">{mode === "in" ? t("au_welcome_back") : t("au_welcome_new")}</Txt>
        </Animated.View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1, backgroundColor: c.bg }}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: insets.bottom + space.xxl }}>
        {/* Hero */}
        <View style={{ height: 250 + insets.top, overflow: "hidden" }}>
          <LinearGradient colors={[c.seal, c.sealDeep]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ position: "absolute", inset: 0 }} />
          <Txt style={{ position: "absolute", left: -20, bottom: -60, fontSize: 260, lineHeight: 300, fontWeight: "900", color: "rgba(255,255,255,0.08)" }}>汉</Txt>
          <Animated.View entering={FadeInDown.springify().damping(16)} style={{ position: "absolute", right: -18, bottom: 0, width: 210, height: 220 }}>
            <Image source={MASCOT} style={{ width: "100%", height: "100%" }} contentFit="cover" contentPosition="top center" />
          </Animated.View>
          <View style={{ position: "absolute", left: space.xl, bottom: space.xxl + 10, right: 190, gap: 6 }}>
            <View style={{ width: 44, height: 44, borderRadius: 13, backgroundColor: "#fff", alignItems: "center", justifyContent: "center", transform: [{ rotate: "-6deg" }] }}>
              <Txt style={{ color: c.seal, fontSize: 26, lineHeight: 32, fontWeight: "900" }}>汉</Txt>
            </View>
            <Txt v="title" color="#fff">
              {mode === "in" ? t("au_hi") : t("au_join")}
            </Txt>
            <Txt v="small" color="rgba(255,255,255,0.85)">
              {mode === "in" ? t("au_hi_d") : t("au_join_d")}
            </Txt>
          </View>
          <Tap
            onPress={close}
            hitSlop={10}
            style={{ position: "absolute", top: insets.top + 10, right: space.lg, width: 38, height: 38, borderRadius: 19, backgroundColor: "rgba(255,255,255,0.22)", alignItems: "center", justifyContent: "center" }}
          >
            <Icon ios="xmark" md="close" size={16} color="#fff" weight="bold" />
          </Tap>
        </View>

        {/* Form card */}
        <View style={[{ marginTop: -26, marginHorizontal: space.lg, padding: space.lg, gap: space.lg, borderRadius: radius.xl, backgroundColor: c.bg }, shadow("#000", 12, 30, 0.12)]}>
          {/* Mode switch */}
          <View onLayout={(e) => setW(e.nativeEvent.layout.width - 8)} style={{ flexDirection: "row", padding: 4, borderRadius: radius.pill, backgroundColor: c.cardAlt }}>
            {w ? <Animated.View style={[{ position: "absolute", top: 4, left: 4, width: w / 2, height: 42, borderRadius: radius.pill, backgroundColor: c.card }, shadow("#000", 3, 8, 0.1), pillStyle]} /> : null}
            {(["in", "up"] as const).map((m) => (
              <Tap
                key={m}
                onPress={() => {
                  setMode(m);
                  setErrors({});
                }}
                style={{ flex: 1, height: 42, alignItems: "center", justifyContent: "center" }}
              >
                <Txt v="h3" color={mode === m ? c.ink : c.muted}>
                  {m === "in" ? t("a_sign_in") : t("a_sign_up")}
                </Txt>
              </Tap>
            ))}
          </View>

          {mode === "up" ? (
            <Animated.View entering={FadeInDown.duration(200)} exiting={FadeOut.duration(120)}>
              <Input icon="person.fill" md="person" label={t("a_your_name")} value={name} onChangeText={setName} placeholder={t("au_name_ph")} autoComplete="name" textContentType="name" error={errors.name} />
            </Animated.View>
          ) : null}

          <Input
            icon={identity.includes("@") ? "envelope.fill" : "phone.fill"}
            md={identity.includes("@") ? "mail" : "call"}
            label={t("au_identity")}
            prefix={identity.includes("@") || /[a-z]/i.test(identity) ? undefined : "+976"}
            value={identity}
            onChangeText={(v) => setIdentity(formatIdentity(v))}
            placeholder="9911 2233"
            keyboardType="phone-pad"
            autoComplete="tel"
            textContentType="username"
            autoCapitalize="none"
            error={errors.identity}
          />

          <View style={{ gap: 8 }}>
            <Input
              icon="lock.fill"
              md="lock"
              label={t("a_password")}
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!show}
              autoComplete={mode === "in" ? "current-password" : "new-password"}
              textContentType={mode === "in" ? "password" : "newPassword"}
              placeholder="••••••"
              error={errors.password}
              onSubmitEditing={mode === "in" ? submit : undefined}
              right={
                <Tap onPress={() => setShow(!show)} hitSlop={10}>
                  <Icon ios={show ? "eye.slash" : "eye"} md={show ? "visibility_off" : "visibility"} size={19} color={c.muted} />
                </Tap>
              }
            />
            {mode === "up" && password ? (
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginHorizontal: 4 }}>
                {[1, 2, 3, 4].map((i) => (
                  <View key={i} style={{ flex: 1, height: 5, borderRadius: 3, backgroundColor: i <= level ? levelColor : c.cardAlt }} />
                ))}
                <Txt v="caption" color={levelColor} style={{ width: 70, textAlign: "right" }}>
                  {t(`au_pw_${level}`)}
                </Txt>
              </View>
            ) : null}
          </View>

          {mode === "up" ? (
            <Animated.View entering={FadeInDown.duration(200)} exiting={FadeOut.duration(120)}>
              <Input icon="lock.rotation" md="lock_reset" label={t("au_confirm")} value={confirm} onChangeText={setConfirm} secureTextEntry={!show} placeholder="••••••" error={errors.confirm} onSubmitEditing={submit} />
            </Animated.View>
          ) : (
            <Tap onPress={() => setForgot(!forgot)} style={{ alignSelf: "flex-end" }}>
              <Txt v="small" color={c.seal} style={{ fontWeight: "700" }}>
                {t("au_forgot")}
              </Txt>
            </Tap>
          )}

          {forgot && mode === "in" ? (
            <Animated.View entering={FadeInDown.duration(200)} style={{ padding: space.md, borderRadius: radius.lg, backgroundColor: c.sealSoft, gap: space.sm }}>
              <Txt v="small" color={c.inkSoft}>
                {t("au_forgot_d")}
              </Txt>
              <View style={{ flexDirection: "row", gap: space.sm }}>
                {academy.phoneRaw?.[0] ? (
                  <Tap onPress={() => Linking.openURL(`tel:${academy.phoneRaw[0]}`)} style={{ flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12, height: 36, borderRadius: radius.pill, backgroundColor: c.seal }}>
                    <Icon ios="phone.fill" md="call" size={14} color="#fff" />
                    <Txt v="small" color="#fff" style={{ fontWeight: "700" }}>
                      {academy.phone?.[0] ?? academy.phoneRaw[0]}
                    </Txt>
                  </Tap>
                ) : null}
                <Tap onPress={() => Linking.openURL(academy.messenger)} style={{ flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12, height: 36, borderRadius: radius.pill, backgroundColor: c.card }}>
                  <Icon ios="bubble.left.fill" md="chat" size={14} color="#0084FF" />
                  <Txt v="small" style={{ fontWeight: "700" }}>
                    Messenger
                  </Txt>
                </Tap>
              </View>
            </Animated.View>
          ) : null}

          {errors.form ? (
            <Animated.View entering={FadeIn} style={{ flexDirection: "row", gap: 8, alignItems: "center", padding: space.md, borderRadius: radius.md, backgroundColor: c.sealSoft }}>
              <Icon ios="exclamationmark.circle.fill" md="error" size={16} color={c.seal} />
              <Txt v="small" color={c.seal} style={{ flex: 1 }}>
                {errors.form}
              </Txt>
            </Animated.View>
          ) : null}

          <Tap disabled={busy} onPress={submit} style={[{ height: 56, borderRadius: radius.pill, backgroundColor: c.seal, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, opacity: busy ? 0.75 : 1 }, shadow(c.seal, 10, 22, 0.35)]}>
            {busy ? <ActivityIndicator color="#fff" /> : null}
            <Txt v="h3" color="#fff">
              {mode === "in" ? t("a_sign_in") : t("a_sign_up")}
            </Txt>
            {!busy ? <Icon ios="arrow.right" md="arrow_forward" size={16} color="#fff" weight="bold" /> : null}
          </Tap>

          {mode === "up" ? (
            <View style={{ gap: 8 }}>
              {["au_perk_1", "au_perk_2", "au_perk_3"].map((k) => (
                <View key={k} style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <Icon ios="checkmark.circle.fill" md="check_circle" size={16} color={c.success} />
                  <Txt v="small" color={c.inkSoft}>
                    {t(k)}
                  </Txt>
                </View>
              ))}
            </View>
          ) : null}
        </View>

        <Tap onPress={close} style={{ alignSelf: "center", marginTop: space.xl, padding: space.sm }}>
          <Txt v="small" muted style={{ fontWeight: "600" }}>
            {t("au_guest")}
          </Txt>
        </Tap>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
