import Constants from "expo-constants";
import { Image } from "expo-image";
import { router } from "expo-router";
import type { ReactNode } from "react";
import { Alert, Linking, Switch, View } from "react-native";
import Animated, { useAnimatedScrollHandler, useSharedValue } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { MyEnrollments } from "@/components/my-enrollments";
import { BrandRow } from "@/components/header";
import { GlassBar } from "@/components/screen";
import { Appear, Button, haptic, Icon, Tap, Txt } from "@/components/ui";
import { displayName, useAuth } from "@/lib/auth";
import { useContent } from "@/lib/content";
import { useGame } from "@/lib/game";
import { appLangs, useI18n } from "@/lib/i18n";
import { themeOverrideSupported, usePrefs, type ThemeMode } from "@/lib/prefs";
import { openSite } from "@/lib/site";
import { cancelDailyHanzi, ensurePermission, remindersSupported } from "@/lib/reminders";
import { loc } from "@/shared";
import { radius, shadow, space, useTheme } from "@/theme";

function Group({ title, children, delay = 0 }: { title: string; children: ReactNode; delay?: number }) {
  const c = useTheme();
  return (
    <Appear index={delay / 60} style={{ gap: space.sm }}>
      <Txt v="label" muted style={{ marginLeft: 4 }}>
        {title}
      </Txt>
      <View style={{ backgroundColor: c.card, borderRadius: radius.lg, overflow: "hidden" }}>{children}</View>
    </Appear>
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

const MASCOT = require("@/assets/images/mascot-hero.png");

/** The fourth tab: account, everything else the academy offers, settings, contact. */
export default function Menu() {
  const c = useTheme();
  const { t, lang, setLang } = useI18n();
  const insets = useSafeAreaInsets();
  const { session, signOut, deleteAccount } = useAuth();
  const { academy, branches } = useContent();
  const { level, theme, setTheme, reminder, setReminder } = usePrefs();
  const game = useGame();
  const y = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    y.value = e.contentOffset.y;
  });
  const who = displayName(session);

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
      <Animated.ScrollView onScroll={onScroll} scrollEventThrottle={16} contentContainerStyle={{ paddingTop: insets.top + space.md, paddingBottom: 140 }}>
        <BrandRow />
        <View style={{ paddingHorizontal: space.xl, marginTop: space.xl, marginBottom: space.lg }}>
          <Txt style={{ position: "absolute", right: 10, top: -36, fontSize: 150, lineHeight: 170, fontWeight: "900", color: c.sealSoft }}>我</Txt>
          <Txt v="title" style={{ fontSize: 40, lineHeight: 46 }}>
            {t("a_menu")}
          </Txt>
        </View>
        <View style={{ paddingHorizontal: space.xl, gap: space.xxl }}>
          {/* Profile dashboard */}
          <Appear style={[{ borderRadius: radius.xl, padding: space.lg, backgroundColor: c.ink, overflow: "hidden", gap: space.lg }, shadow("#000", 16, 34, 0.2)]}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: space.md }}>
              <View style={{ width: 64, height: 64, borderRadius: 32, overflow: "hidden", backgroundColor: "#FBFAF7", borderWidth: 3, borderColor: c.seal }}>
                <Image source={MASCOT} style={{ width: 64, height: 64 }} contentFit="cover" contentPosition={{ top: "-4%", left: "50%" }} />
              </View>
              <View style={{ flex: 1, gap: 4 }}>
                <Txt v="h2" color={c.bg} numberOfLines={1}>
                  {who || t("a_guest_t")}
                </Txt>
                <Tap
                  onPress={() => router.push("/quiz")}
                  style={{ alignSelf: "flex-start", flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 10, paddingVertical: 5, borderRadius: radius.pill, backgroundColor: c.seal }}
                >
                  <Icon ios="graduationcap.fill" md="school" size={13} color="#fff" />
                  <Txt v="caption" color="#fff">
                    {level ? `${t("a_level_mine")}: HSK ${level}` : t("a_level_none")}
                  </Txt>
                </Tap>
              </View>
            </View>
            {/* Progress at a glance */}
            <View style={{ flexDirection: "row", gap: space.sm }}>
              {[
                { ios: "bolt.fill", md: "bolt", color: "#5EC8FF", n: String(game.xp), d: t("u_xp") },
                { ios: "flame.fill", md: "local_fire_department", color: "#FF7A1A", n: String(game.streak), d: t("u_streak") },
                { ios: "star.fill", md: "star", color: "#FFB020", n: String(game.totalStars), d: t("u_stars") },
              ].map((s) => (
                <View key={s.d} style={{ flex: 1, padding: 10, borderRadius: radius.md, backgroundColor: "rgba(127,127,127,0.18)", gap: 2 }}>
                  <Icon ios={s.ios as never} md={s.md as never} size={16} color={s.color} />
                  <Txt v="h3" color={c.bg}>
                    {s.n}
                  </Txt>
                  <Txt v="caption" color={c.muted} style={{ fontSize: 10.5 }} numberOfLines={1}>
                    {s.d}
                  </Txt>
                </View>
              ))}
            </View>
            {session ? (
              <View style={{ gap: 4 }}>
                <Button tone="ghost" title={t("a_sign_out")} onPress={() => void signOut()} style={{ height: 44 }} />
                <Tap
                  onPress={() =>
                    Alert.alert(t("u_del_title"), t("u_del_body"), [
                      { text: t("u_del_cancel"), style: "cancel" },
                      {
                        text: t("u_del_ok"),
                        style: "destructive",
                        onPress: () =>
                          void deleteAccount().then((r) => {
                            if (r.error) Alert.alert(t("u_del_fail"), r.error);
                          }),
                      },
                    ])
                  }
                  style={{ alignSelf: "center", paddingVertical: 6, paddingHorizontal: 12 }}
                >
                  <Txt v="caption" color={c.muted} style={{ textDecorationLine: "underline" }}>
                    {t("u_del")}
                  </Txt>
                </Tap>
              </View>
            ) : (
              <View style={{ gap: 8 }}>
                <Txt v="small" color={c.muted}>
                  {t("u_dash_guest")}
                </Txt>
                <Button title={t("a_sign_in")} onPress={() => router.push("/sign-in")} style={{ height: 46 }} />
              </View>
            )}
          </Appear>

          {/* Quick actions */}
          <View style={{ gap: space.sm }}>
            <Txt v="label" muted style={{ marginLeft: 4 }}>
              {t("u_quick")}
            </Txt>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: space.sm }}>
              {[
                { ios: "rectangle.stack.fill", md: "style", color: "#0EA5A4", label: t("c_title"), go: () => router.push("/game/cards") },
                { ios: "pencil.and.scribble", md: "draw", color: c.ink, label: t("w_title"), go: () => router.push("/game/write") },
                { ios: "bell.fill", md: "notifications", color: "#E08A1E", label: t("a_inbox"), go: () => router.push("/notifications") },
                { ios: "square.and.pencil", md: "edit_square", color: c.seal, label: t("a_quick_enroll"), go: () => router.push("/enroll") },
              ].map((q) => (
                <Tap key={q.label} onPress={q.go} style={[{ width: "48.5%", flexDirection: "row", alignItems: "center", gap: 10, padding: space.md, borderRadius: radius.lg, backgroundColor: c.card }, shadow("#000", 4, 12, 0.05)]}>
                  <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: q.color, alignItems: "center", justifyContent: "center" }}>
                    <Icon ios={q.ios as never} md={q.md as never} size={18} color={q.color === c.ink ? c.bg : "#fff"} />
                  </View>
                  <Txt v="small" style={{ flex: 1, fontWeight: "700" }} numberOfLines={2}>
                    {q.label}
                  </Txt>
                </Tap>
              ))}
            </View>
          </View>

          <MyEnrollments />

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

          {/* Social */}
          <View style={{ alignItems: "center", gap: space.md }}>
            <Txt v="label" muted>
              {t("u_follow")}
            </Txt>
            <View style={{ flexDirection: "row", gap: space.md }}>
              {[
                { ios: "f.cursive", md: "thumb_up", color: "#1877F2", go: () => Linking.openURL(academy.facebook) },
                { ios: "camera.fill", md: "photo_camera", color: "#E1306C", go: () => Linking.openURL(academy.instagram) },
                { ios: "bubble.left.fill", md: "chat", color: "#0084FF", go: () => Linking.openURL(academy.messenger) },
                { ios: "phone.fill", md: "call", color: c.success, go: () => academy.phoneRaw?.[0] && Linking.openURL(`tel:${academy.phoneRaw[0]}`) },
              ].map((s) => (
                <Tap key={s.color} onPress={s.go} style={[{ width: 48, height: 48, borderRadius: 24, backgroundColor: s.color, alignItems: "center", justifyContent: "center" }, shadow(s.color, 6, 14, 0.25)]}>
                  <Icon ios={s.ios as never} md={s.md as never} size={20} color="#fff" />
                </Tap>
              ))}
            </View>
          </View>

          <Txt v="caption" muted style={{ textAlign: "center" }}>
            {academy.hours}
            {"\n"}
            {t("a_version")} {Constants.expoConfig?.version ?? "1.0.0"}
            {"\n"}
            {t("w_credit")}
          </Txt>
        </View>
      </Animated.ScrollView>
      <GlassBar title={t("a_menu")} y={y} />
    </View>
  );
}
