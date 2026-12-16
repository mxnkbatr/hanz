import { DarkTheme, DefaultTheme, router, Stack, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { useColorScheme } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import { AuthProvider, useAuth } from "@/lib/auth";
import { ContentProvider } from "@/lib/content";
import { CardsProvider } from "@/lib/cards";
import { GameProvider, useGame } from "@/lib/game";
import { syncHanziWidget } from "@/lib/widget-sync";
import { I18nProvider, useI18n } from "@/lib/i18n";
import { PrefsProvider, usePrefs } from "@/lib/prefs";
import { registerPush } from "@/lib/push";
import { onNotificationOpen, scheduleDailyHanzi } from "@/lib/reminders";
import { SplashStamp } from "@/components/splash";
import { useTheme } from "@/theme";

void SplashScreen.preventAutoHideAsync();

function Nav() {
  const c = useTheme();
  const dark = useColorScheme() === "dark";
  const base = dark ? DarkTheme : DefaultTheme;
  const { onboarded, reminder, remindAt } = usePrefs();
  const { lang } = useI18n();

  // Content paints from built-in data or the disk cache, so there is nothing to wait for.
  useEffect(() => {
    void SplashScreen.hideAsync();
  }, []);

  // Keep the next days' reminders queued (in the current language, at the chosen time).
  useEffect(() => {
    if (reminder) void scheduleDailyHanzi(lang, remindAt);
  }, [reminder, lang, remindAt]);

  useEffect(() => onNotificationOpen((url) => router.navigate(url as never)), []);

  // Signed in with notifications allowed: keep this phone's push token on file.
  const { session } = useAuth();
  const userId = session?.user?.id;
  useEffect(() => {
    if (userId) void registerPush();
  }, [userId, reminder]);

  // iOS widget "Өдрийн ханз": two weeks of words, plus today's streak.
  const { streak, ready: gameReady } = useGame();
  useEffect(() => {
    if (gameReady) syncHanziWidget(lang, streak);
  }, [gameReady, lang, streak]);

  // First launch: the welcome slides open over Home once, then never again.
  useEffect(() => {
    if (onboarded === false) router.push("/welcome");
  }, [onboarded]);


  return (
    <ThemeProvider
      value={{ ...base, colors: { ...base.colors, background: c.bg, card: c.card, primary: c.seal, text: c.ink, border: c.line } }}
    >
      <StatusBar style="auto" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg } }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="course/[id]" options={{ animation: "slide_from_right", gestureEnabled: true }} />
        <Stack.Screen name="news/[id]" options={{ animation: "slide_from_right", gestureEnabled: true }} />
        <Stack.Screen name="welcome" options={{ presentation: "fullScreenModal", gestureEnabled: false, animation: "fade" }} />
        <Stack.Screen name="quiz" options={{ presentation: "fullScreenModal", animation: "slide_from_bottom" }} />
        <Stack.Screen name="game/[id]" options={{ presentation: "fullScreenModal", animation: "fade", gestureEnabled: false }} />
        <Stack.Screen name="game/speed" options={{ presentation: "fullScreenModal", animation: "fade", gestureEnabled: false }} />
        <Stack.Screen name="game/match" options={{ presentation: "fullScreenModal", animation: "fade", gestureEnabled: false }} />
        <Stack.Screen name="game/cards" options={{ presentation: "fullScreenModal", animation: "fade", gestureEnabled: false }} />
        <Stack.Screen name="game/write" options={{ presentation: "fullScreenModal", animation: "fade", gestureEnabled: false }} />
        <Stack.Screen name="game/tones" options={{ presentation: "fullScreenModal", animation: "fade", gestureEnabled: false }} />
        <Stack.Screen
          name="enroll"
          options={{
            presentation: "formSheet",
            sheetAllowedDetents: [0.82, 1],
            sheetGrabberVisible: true,
            sheetCornerRadius: 28,
            contentStyle: { backgroundColor: c.bg },
          }}
        />
        <Stack.Screen
          name="pay"
          options={{
            presentation: "formSheet",
            sheetAllowedDetents: [0.9, 1],
            sheetGrabberVisible: true,
            sheetCornerRadius: 28,
            contentStyle: { backgroundColor: c.bg },
          }}
        />
        <Stack.Screen name="notifications" options={{ headerShown: false, animation: "slide_from_right", gestureEnabled: true, contentStyle: { backgroundColor: c.bg } }} />
        <Stack.Screen
          name="sign-in"
          options={{ presentation: "fullScreenModal", animation: "slide_from_bottom" }}
        />
      </Stack>
      <SplashStamp />
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <I18nProvider>
        <AuthProvider>
          <ContentProvider>
            <PrefsProvider>
              <GameProvider>
                <CardsProvider>
                  <Nav />
                </CardsProvider>
              </GameProvider>
            </PrefsProvider>
          </ContentProvider>
        </AuthProvider>
      </I18nProvider>
    </GestureHandlerRootView>
  );
}
