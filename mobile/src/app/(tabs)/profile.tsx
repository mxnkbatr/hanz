import Constants from "expo-constants";
import { router } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import type { ReactNode } from "react";
import { Linking, Switch, View } from "react-native";
import Animated, { FadeInDown, useAnimatedScrollHandler, useSharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { GlassBar, LargeTitle } from "@/components/screen";
import { Button, haptic, Icon, Tap, Txt } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { useContent } from "@/lib/content";
import { appLangs, useI18n } from "@/lib/i18n";
import { themeOverrideSupported, usePrefs, type ThemeMode } from "@/lib/prefs";
import { cancelDailyHanzi, ensurePermission, remindersSupported } from "@/lib/reminders";
import { displayIdentity, loc } from "@/shared";
import { radius, shadow, space, useTheme, type Palette } from "@/theme";

const SITE = "https://www.khanz.mn";

/** Pages the app doesn't have yet open the website in an in-app browser sheet. */
function openSite(path: string, c: Palette) {
  void WebBrowser.openBrowserAsync(path.startsWith("http") ? path : `${SITE}${path}`, {
    controlsColor: c.seal,
    toolbarColor: c.bg,
    presentationStyle: WebBrowser.WebBrowserPresentationStyle.PAGE_SHEET,
  });
}

function Group({ title, children, delay = 0 }: { title: string; children: ReactNode; delay?: number }) {
  const c = useTheme();
  return (
    <Animated.View entering={FadeInDown.delay(delay).springify().damping(18)} style={{ gap: space.sm }}>
      <Txt v="label" muted style={{ marginLeft: 4 }}>
        {title}
      </Txt>
      <View style={{ backgroundColor: c.card, borderRadius: radius.lg, overflow: "hidden" }}>{children}</View>
    </Animated.View>
  );
}

function Row({
  ios,
  md,
  label,
  detail,
  onPress,
  last,
  right,
  tint,
}: {
  ios: string;
  md: string;
  label: string;
  detail?: string;
  onPress?: () => void;
  last?: boolean;
  right?: ReactNode;
  tint?: string;
}) {
  const c = useTheme();
  const body = (
    <>
      <View style={{ width: 32, height: 32, borderRadius: 9, backgroundColor: tint ?? c.sealSoft, alignItems: "center", justifyContent: "center" }}>
        <Icon ios={ios as never} md={md as never} size={17} color={tint ? "#fff" : c.seal} />
      </View>
      <View style={{ flex: 1, alignSelf: "stretch", flexDirection: "row", alignItems: "center", gap: 6, borderBottomWidth: last ? 0 : 0.5, borderBottomColor: c.line, paddingVertical: 12 }}>
        <View style={{ flex: 1, gap: 1 }}>
          <Txt v="body" style={{ fontWeight: "500" }} numberOfLines={1}>
            {label}
          </Txt>
          {detail ? (
            <Txt v="caption" muted numberOfLines={2} style={{ fontWeight: "500" }}>
              {detail}
            </Txt>
          ) : null}
        </View>
        {right ?? (onPress ? <Icon ios="chevron.right" md="chevron_right" size={13} color={c.muted} /> : null)}
      </View>
    </>
  );
  const style = { flexDirection: "row", alignItems: "center", gap: space.md, paddingHorizontal: space.lg, minHeight: 56 } as const;
  return onPress ? (
    <Tap onPress={onPress} scaleTo={0.985} style={style}>
      {body}
    </Tap>
  ) : (
    <View style={style}>{body}</View>
  );
}

function Segmented<T extends string>({ value, options, onChange }: { value: T; options: { id: T; label: string }[]; onChange: (v: T) => void }) {
  const c = useTheme();
  return (
    <View style={{ flexDirection: "row", backgroundColor: c.cardAlt, borderRadius: radius.md, padding: 4, margin: space.md }}>
      {options.map((o) => {
        const on = o.id === value;
        return (
          <Tap
            key={o.id}
            onPress={() => onChange(o.id)}
            style={[{ flex: 1, height: 38, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: on ? c.card : "transparent" }, on ? shadow("#000", 2, 8, 0.08) : undefined]}
          >
            <Txt v="small" style={{ fontWeight: on ? "700" : "500" }} color={on ? c.ink : c.muted}>
              {o.label}
            </Txt>
          </Tap>
        );
      })}
    </View>
  );
}

/** The fourth tab: account, everything else the academy offers, settings, contact. */
export default function Menu() {
  const c = useTheme();
  const { t, lang, setLang } = useI18n();
  const insets = useSafeAreaInsets();
  const { session, signOut } = useAuth();
  const { academy, branches } = useContent();
  const { level, theme, setTheme, reminder, setReminder } = usePrefs();
  const y = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    y.value = e.contentOffset.y;
  });
  const who = session?.user?.email ? displayIdentity(session.user.email) : "";

  const toggleReminder = async (on: boolean) => {
    if (on) {
      if (await ensurePermission()) {
        setReminder(true);
        haptic.success();
      }
    } else {
      setReminder(false);
      void cancelDailyHanzi();
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Animated.ScrollView onScroll={onScroll} scrollEventThrottle={16} contentContainerStyle={{ paddingTop: insets.top + 24, paddingBottom: 140 }}>
        <LargeTitle title={t("a_menu")} y={y} />
        <View style={{ paddingHorizontal: space.xl, gap: space.xxl }}>
          {/* Account card */}
          <Animated.View entering={FadeInDown.springify().damping(18)} style={[{ borderRadius: radius.xl, padding: space.xl, backgroundColor: c.ink, overflow: "hidden", gap: space.lg }, shadow("#000", 16, 34, 0.2)]}>
            <Txt style={{ position: "absolute", right: -10, top: -30, fontSize: 170, lineHeight: 200, fontWeight: "900", color: c.seal, opacity: 0.9 }}>汉</Txt>
            <View style={{ flexDirection: "row", alignItems: "center", gap: space.md }}>
              <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: "rgba(127,127,127,0.25)", alignItems: "center", justifyContent: "center" }}>
                <Icon ios="person.fill" md="person" size={26} color={c.bg} />
              </View>
              <Tap
                onPress={() => router.push("/quiz")}
                style={{ flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12, paddingVertical: 7, borderRadius: radius.pill, backgroundColor: c.seal }}
              >
                <Icon ios="graduationcap.fill" md="school" size={14} color="#fff" />
                <Txt v="caption" color="#fff">
                  {level ? `${t("a_level_mine")}: HSK ${level}` : t("a_level_none")}
                </Txt>
              </Tap>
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

          <Group title={t("a_programs")} delay={60}>
            <Row ios="building.columns.fill" md="account_balance" tint="#2F6FEB" label={t("a_uni")} onPress={() => openSite("/university", c)} />
            <Row ios="airplane" md="flight" tint="#11A37F" label={t("a_travel")} onPress={() => openSite("/travel", c)} />
            <Row ios="character.bubble.fill" md="translate" tint="#8B5CF6" label={t("a_translation")} onPress={() => openSite("/translation", c)} />
            <Row ios="bag.fill" md="shopping_bag" tint="#E08A1E" label={t("a_shop")} onPress={() => openSite(academy.shopUrl || "/shop", c)} />
            <Row ios="info.circle.fill" md="info" tint="#6B6560" label={t("a_about_us")} onPress={() => openSite("/about", c)} last />
          </Group>

          <Group title={t("a_settings")} delay={120}>
            {remindersSupported ? (
              <Row
                ios="bell.badge.fill"
                md="notifications_active"
                label={t("a_notify")}
                detail={t("a_remind_d")}
                right={<Switch value={reminder} onValueChange={toggleReminder} trackColor={{ true: c.seal, false: c.cardAlt }} thumbColor="#fff" />}
              />
            ) : null}
            <Row ios="globe" md="language" label={t("a_language")} right={<View />} last />
            <Segmented value={lang} options={appLangs.map((l) => ({ id: l.code, label: l.label }))} onChange={setLang} />
            {themeOverrideSupported ? (
              <>
                <View style={{ height: 0.5, backgroundColor: c.line, marginLeft: 60 }} />
                <Row ios="circle.lefthalf.filled" md="contrast" label={t("a_theme")} right={<View />} last />
                <Segmented<ThemeMode>
                  value={theme}
                  options={[
                    { id: "system", label: t("a_theme_system") },
                    { id: "light", label: t("a_theme_light") },
                    { id: "dark", label: t("a_theme_dark") },
                  ]}
                  onChange={setTheme}
                />
              </>
            ) : null}
          </Group>

          <Group title={t("a_branches")} delay={180}>
            {branches.map((b, i) => (
              <Row
                key={b.id}
                ios="mappin.circle.fill"
                md="location_on"
                label={loc(lang, t, b.title, b.titleKey)}
                detail={loc(lang, t, b.address, b.addrKey)}
                onPress={b.phones[0] ? () => Linking.openURL(`tel:${b.phones[0]}`) : undefined}
                right={b.phones[0] ? <Icon ios="phone.fill" md="call" size={16} color={c.seal} /> : undefined}
                last={i === branches.length - 1}
              />
            ))}
          </Group>

          <Group title={t("a_contact")} delay={240}>
            <Row ios="bubble.left.fill" md="chat" label="Messenger" onPress={() => Linking.openURL(academy.messenger)} />
            <Row ios="camera.fill" md="photo_camera" label="Instagram" onPress={() => Linking.openURL(academy.instagram)} />
            <Row ios="envelope.fill" md="mail" label={academy.email} onPress={() => Linking.openURL(`mailto:${academy.email}`)} />
            <Row ios="globe" md="public" label={t("a_website")} detail="khanz.mn" onPress={() => openSite("/", c)} last />
          </Group>

          <Txt v="caption" muted style={{ textAlign: "center" }}>
            {academy.hours}
            {"\n"}
            {t("a_version")} {Constants.expoConfig?.version ?? "1.0.0"}
          </Txt>
        </View>
      </Animated.ScrollView>
      <GlassBar title={t("a_menu")} y={y} />
    </View>
  );
}
