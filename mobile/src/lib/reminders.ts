import * as Notifications from "expo-notifications";
import { AndroidImportance } from "expo-notifications";
import { Platform } from "react-native";

import { meaningOf, wordFor } from "./words";

/** Local notifications only: no server, no push token. Web has none. */
export const remindersSupported = Platform.OS !== "web";

const KIND = "daily-hanzi";
const DAYS_AHEAD = 10;

if (remindersSupported) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

/** Asks only when needed; true if notifications may be shown. */
export async function ensurePermission() {
  if (!remindersSupported) return false;
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted;
}

async function clearDaily() {
  const all = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    all.filter((n) => n.content.data?.kind === KIND).map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)),
  );
}

/**
 * One notification a day at the chosen time (09:00 unless set) for the next days, each with that day's
 * word, so the text matches the card on Home. Re-run on every app start to keep
 * the queue topped up (a repeating trigger could only repeat one word).
 */
export async function scheduleDailyHanzi(lang: "mn" | "en", at = "09:00") {
  const [HOUR, MIN] = at.split(":").map((x) => Number(x) || 0);
  if (!remindersSupported) return;
  await clearDaily();
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("daily", {
      name: lang === "mn" ? "Өдрийн ханз" : "Hanzi of the day",
      importance: AndroidImportance.DEFAULT,
      lightColor: "#E3262B",
    });
  }
  const now = new Date();
  for (let i = 0; i < DAYS_AHEAD; i++) {
    const at = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, HOUR, MIN, 0);
    if (at <= now) continue;
    const w = wordFor(at);
    if (!w) continue;
    await Notifications.scheduleNotificationAsync({
      content: {
        title: `${lang === "mn" ? "Өдрийн ханз" : "Hanzi of the day"} · ${w.hanzi}`,
        body: `${w.pinyin} — ${meaningOf(w, lang)}. ${lang === "mn" ? "Дуудлагыг нь сонсоорой 🔊" : "Tap to hear it 🔊"}`,
        data: { kind: KIND, url: "/" },
      },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at, channelId: "daily" },
    });
  }
}

export async function cancelDailyHanzi() {
  if (!remindersSupported) return;
  await clearDaily();
}

/** Tapping a notification opens the screen it points at. */
export function onNotificationOpen(go: (url: string) => void) {
  if (!remindersSupported) return () => {};
  const sub = Notifications.addNotificationResponseReceivedListener((r) => {
    const url = r.notification.request.content.data?.url;
    if (typeof url === "string") go(url);
  });
  return () => sub.remove();
}
