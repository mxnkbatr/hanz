import { router } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, View } from "react-native";
import Animated, { FadeIn, FadeOut, LinearTransition } from "react-native-reanimated";

import { Field } from "@/components/field";
import { SheetHeader } from "@/components/screen";
import { Button, haptic, Tap, Txt } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { space, useTheme } from "@/theme";

/** Same accounts as khanz.mn: a phone number and a password, no SMS. */
export default function SignIn() {
  const c = useTheme();
  const { t } = useI18n();
  const { signIn, signUp } = useAuth();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [identity, setIdentity] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function go() {
    setBusy(true);
    setError("");
    const res = mode === "in" ? await signIn(identity, password) : await signUp(identity, password);
    setBusy(false);
    if (res.error) {
      haptic.error();
      setError(t(res.error));
      return;
    }
    haptic.success();
    router.back();
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: space.xl, paddingTop: space.xxl, gap: space.xl }}>
        <Animated.View key={mode} entering={FadeIn} exiting={FadeOut}>
          <SheetHeader
            title={mode === "in" ? t("a_sign_in") : t("a_sign_up")}
            left={
              <View style={{ width: 48, height: 48, borderRadius: 14, backgroundColor: c.seal, alignItems: "center", justifyContent: "center", transform: [{ rotate: "-6deg" }] }}>
                <Txt style={{ color: "#fff", fontSize: 28, lineHeight: 34, fontWeight: "900" }}>汉</Txt>
              </View>
            }
          />
        </Animated.View>

        <Field label={t("a_your_phone")} value={identity} onChangeText={setIdentity} keyboardType="phone-pad" autoComplete="tel" textContentType="username" placeholder="9911 2233" />
        <Field
          label={t("a_password")}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoComplete={mode === "in" ? "current-password" : "new-password"}
          textContentType={mode === "in" ? "password" : "newPassword"}
          onSubmitEditing={go}
        />
        {error ? (
          <Txt v="small" color={c.seal}>
            {error}
          </Txt>
        ) : null}

        <Animated.View layout={LinearTransition} style={{ gap: space.lg }}>
          <Button title={mode === "in" ? t("a_sign_in") : t("a_sign_up")} onPress={go} disabled={busy || !identity || !password} />
          <Tap onPress={() => setMode(mode === "in" ? "up" : "in")} style={{ alignItems: "center", padding: space.sm }}>
            <Txt v="small" color={c.seal} style={{ fontWeight: "700" }}>
              {mode === "in" ? t("a_no_account") : t("a_have_account")}
            </Txt>
          </Tap>
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
