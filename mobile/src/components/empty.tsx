import { Image } from "expo-image";
import { View } from "react-native";
import Animated, { FadeIn, ZoomIn } from "react-native-reanimated";

import { space, useTheme } from "@/theme";
import { Button, Txt } from "./ui";

/** Swap for the posed renders (see MASCOT_POSES.md) once they are in assets/images. */
const MASCOT = require("@/assets/images/mascot-hero.png");

/** Mascot, a line, a hint, and one way forward — instead of a bare "nothing found". */
export function EmptyState({ title, body, action, onAction }: { title: string; body?: string; action?: string; onAction?: () => void }) {
  const c = useTheme();
  return (
    <Animated.View entering={FadeIn.duration(220)} style={{ alignItems: "center", gap: space.sm, paddingHorizontal: space.xxl, paddingVertical: space.xl }}>
      <Animated.View entering={ZoomIn.springify().damping(12)} style={{ width: 128, height: 128, borderRadius: 64, overflow: "hidden", backgroundColor: c.sealSoft, marginBottom: space.sm }}>
        <Image source={MASCOT} style={{ width: 128, height: 128 }} contentFit="cover" contentPosition={{ top: "0%", left: "50%" }} />
      </Animated.View>
      <Txt v="h2" style={{ textAlign: "center" }}>
        {title}
      </Txt>
      {body ? (
        <Txt v="body" muted style={{ textAlign: "center" }}>
          {body}
        </Txt>
      ) : null}
      {action && onAction ? (
        <View style={{ marginTop: space.md }}>
          <Button tone="ink" title={action} onPress={onAction} style={{ height: 46 }} />
        </View>
      ) : null}
    </Animated.View>
  );
}
