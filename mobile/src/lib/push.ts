import Constants from "expo-constants";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

import { remindersSupported } from "./reminders";
import { supabase } from "./supabase";

/**
 * Registers this phone for server pushes ("your enrolment is confirmed") and
 * stores the Expo push token for the signed-in user (table public.push_tokens).
 * Needs an EAS project id in app.json (extra.eas.projectId, set by `eas init`);
 * without one, or without permission, it quietly does nothing.
 */
export async function registerPush(): Promise<boolean> {
  if (!remindersSupported) return false;
  const perm = await Notifications.getPermissionsAsync();
  if (!perm.granted) return false;
  const projectId =
    (Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined)?.eas?.projectId ?? Constants.easConfig?.projectId;
  if (!projectId) return false;
  try {
    const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
    const { data: session } = await supabase.auth.getSession();
    if (!session.session) return false;
    const { error } = await supabase.from("push_tokens").upsert({ token, platform: Platform.OS, updated_at: new Date().toISOString() });
    return !error;
  } catch {
    return false;
  }
}
