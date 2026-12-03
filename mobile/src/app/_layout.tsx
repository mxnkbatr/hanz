import { DarkTheme, DefaultTheme, router, Stack, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { useColorScheme } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import { AuthProvider } from "@/lib/auth";
import { ContentProvider } from "@/lib/content";
import { GameProvider } from "@/lib/game";
import { I18nProvider, useI18n } from "@/lib/i18n";
import { PrefsProvider, usePrefs } from "@/lib/prefs";
import { onNotificationOpen, scheduleDailyHanzi } from "@/lib/reminders";
import { useTheme } from "@/theme";

void SplashScreen.preventAutoHideAsync();

function Nav() {
  const c = useTheme();
  const dark = useColorScheme() === "dark";
  const base = dark ? DarkTheme : DefaultTheme;
  const { onboarded, reminder } = usePrefs();
  const { lang } = useI18n();

  // Keep the next mornings' reminders queued (and in the current language).
  useEffect(() => {
    if (reminder) void scheduleDailyHanzi(lang);
  }, [reminder, lang]);

  useEffect(() => onNotificationOpen((url) => router.navigate(url as never)), []);

  // First launch: the welcome slides open over Home once, then never again.
  useEffect(() => {
    if (onboarded === false) router.push("/welcome");
  }, [onboarded]);

  // Content paints from built-in data or the disk cache, so there is nothing to wait for.
  useEffect(() => {
    void SplashScreen.hideAsync();
  }, []);

  return (
    <ThemeProvider
      value={{ ...base, colors: { ...base.colors, background: c.bg, card: c.card, primary: c.seal, text: c.ink, border: c.line } }}
    >
      <StatusBar style="auto" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg } }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="course/[id]" />
        <Stack.Screen name="news/[id]" />
        <Stack.Screen name="welcome" options={{ presentation: "fullScreenModal", gestureEnabled: false, animation: "fade" }} />
        <Stack.Screen name="quiz" options={{ presentation: "fullScreenModal", animation: "slide_from_bottom" }} />
        <Stack.Screen name="game/[id]" options={{ presentation: "fullScreenModal", animation: "fade", gestureEnabled: false }} />
        <Stack.Screen name="game/speed" options={{ presentation: "fullScreenModal", animation: "fade", gestureEnabled: false }} />
        <Stack.Screen name="game/match" options={{ presentation: "fullScreenModal", animation: "fade", gestureEnabled: false }} />
        <Stack.Screen name="game/write" options={{ presentation: "fullScreenModal", animation: "fade", gestureEnabled: false }} />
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
          name="notifications"
          options={{
            presentation: "formSheet",
            sheetAllowedDetents: [0.6, 1],
            sheetGrabberVisible: true,
            sheetCornerRadius: 28,
            contentStyle: { backgroundColor: c.bg },
          }}
        />
        <Stack.Screen
          name="sign-in"
          options={{
            presentation: "formSheet",
            sheetAllowedDetents: [0.7, 1],
            sheetGrabberVisible: true,
            sheetCornerRadius: 28,
            contentStyle: { backgroundColor: c.bg },
          }}
        />
      </Stack>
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
                <Nav />
              </GameProvider>
            </PrefsProvider>
          </ContentProvider>
        </AuthProvider>
      </I18nProvider>
    </GestureHandlerRootView>
  );
}
