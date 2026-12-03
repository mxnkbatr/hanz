import { router } from "expo-router";
import type { ReactNode } from "react";
import { Linking, View } from "react-native";
import Animated, { FadeInDown, useAnimatedScrollHandler, useSharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { GlassBar, LargeTitle } from "@/components/screen";
import { Button, Icon, Tap, Txt } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { useContent } from "@/lib/content";
import { appLangs, useI18n } from "@/lib/i18n";
import { displayIdentity } from "@/shared";
import { radius, shadow, space, useTheme } from "@/theme";

function Group({ title, children }: { title: string; children: ReactNode }) {
  const c = useTheme();
  return (
    <View style={{ gap: space.sm }}>
      <Txt v="label" muted style={{ marginLeft: 4 }}>
        {title}
      </Txt>
      <View style={{ backgroundColor: c.card, borderRadius: radius.lg, overflow: "hidden" }}>{children}</View>
    </View>
  );
}

function Row({ ios, md, label, detail, onPress, last }: { ios: string; md: string; label: string; detail?: string; onPress?: () => void; last?: boolean }) {
  const c = useTheme();
  return (
    <Tap onPress={onPress} scaleTo={0.985} style={{ flexDirection: "row", alignItems: "center", gap: space.md, paddingHorizontal: space.lg, minHeight: 56 }}>
      <View style={{ width: 32, height: 32, borderRadius: 9, backgroundColor: c.sealSoft, alignItems: "center", justifyContent: "center" }}>
        <Icon ios={ios as never} md={md as never} size={17} color={c.seal} />
      </View>
      <View style={{ flex: 1, alignSelf: "stretch", flexDirection: "row", alignItems: "center", borderBottomWidth: last ? 0 : 0.5, borderBottomColor: c.line }}>
        <Txt v="body" style={{ flex: 1, fontWeight: "500" }}>
          {label}
        </Txt>
        {detail ? (
          <Txt v="small" muted style={{ marginRight: 6 }}>
            {detail}
          </Txt>
        ) : null}
        <Icon ios="chevron.right" md="chevron_right" size={13} color={c.muted} />
      </View>
    </Tap>
  );
}

export default function Profile() {
  const c = useTheme();
  const { t, lang, setLang } = useI18n();
  const insets = useSafeAreaInsets();
  const { session, signOut } = useAuth();
  const { academy } = useContent();
  const y = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    y.value = e.contentOffset.y;
  });
  const who = session?.user?.email ? displayIdentity(session.user.email) : "";

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Animated.ScrollView onScroll={onScroll} scrollEventThrottle={16} contentContainerStyle={{ paddingTop: insets.top + 24, paddingBottom: 140 }}>
        <LargeTitle title={t("a_profile")} y={y} />
        <View style={{ paddingHorizontal: space.xl, gap: space.xxl }}>
          {/* Account card */}
          <Animated.View entering={FadeInDown.springify().damping(18)} style={[{ borderRadius: radius.xl, padding: space.xl, backgroundColor: c.ink, overflow: "hidden", gap: space.lg }, shadow("#000", 16, 34, 0.2)]}>
            <Txt style={{ position: "absolute", right: -10, top: -30, fontSize: 170, lineHeight: 200, fontWeight: "900", color: c.seal, opacity: 0.9 }}>汉</Txt>
            <View style={{ width: 60, height: 60, borderRadius: 30, backgroundColor: "rgba(255,255,255,0.12)", alignItems: "center", justifyContent: "center" }}>
              <Icon ios="person.fill" md="person" size={28} color={c.bg} />
            </View>
            <View style={{ gap: 4 }}>
              <Txt v="title" color={c.bg}>
                {who || t("a_guest_t")}
              </Txt>
              <Txt v="small" color={c.muted}>
                {who ? t("a_signed_in_as") : t("a_guest_d")}
              </Txt>
            </View>
            {session ? (
              <Button tone="ghost" title={t("a_sign_out")} onPress={() => void signOut()} style={{ alignSelf: "flex-start", height: 44 }} />
            ) : (
              <Button title={t("a_sign_in")} onPress={() => router.push("/sign-in")} style={{ alignSelf: "flex-start", height: 46 }} />
            )}
          </Animated.View>

          {/* Language */}
          <Animated.View entering={FadeInDown.delay(80).springify().damping(18)}>
            <Txt v="label" muted style={{ marginLeft: 4, marginBottom: space.sm }}>
              {t("a_language")}
            </Txt>
            <View style={{ flexDirection: "row", backgroundColor: c.cardAlt, borderRadius: radius.md, padding: 4 }}>
              {appLangs.map((l) => {
                const on = l.code === lang;
                return (
                  <Tap key={l.code} onPress={() => setLang(l.code)} style={[{ flex: 1, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: on ? c.card : "transparent" }, on ? shadow("#000", 2, 8, 0.08) : undefined]}>
                    <Txt v="small" style={{ fontWeight: on ? "700" : "500" }} color={on ? c.ink : c.muted}>
                      {l.label}
                    </Txt>
                  </Tap>
                );
              })}
            </View>
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(160).springify().damping(18)}>
            <Group title={t("a_contact")}>
              {academy.phoneRaw?.map((p, i) => (
                <Row key={p} ios="phone.fill" md="call" label={academy.phone?.[i] ?? p} onPress={() => Linking.openURL(`tel:${p}`)} />
              ))}
              <Row ios="bubble.left.fill" md="chat" label="Messenger" onPress={() => Linking.openURL(academy.messenger)} />
              <Row ios="camera.fill" md="photo_camera" label="Instagram" onPress={() => Linking.openURL(academy.instagram)} />
              <Row ios="envelope.fill" md="mail" label={academy.email} onPress={() => Linking.openURL(`mailto:${academy.email}`)} />
              <Row ios="globe" md="language" label={t("a_website")} detail="khanz.mn" onPress={() => Linking.openURL("https://www.khanz.mn")} last />
            </Group>
          </Animated.View>

          <Txt v="caption" muted style={{ textAlign: "center" }}>
            {academy.hours}
          </Txt>
        </View>
      </Animated.ScrollView>
      <GlassBar title={t("a_profile")} y={y} />
    </View>
  );
}
