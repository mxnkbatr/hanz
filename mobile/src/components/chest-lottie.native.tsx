import { View } from "react-native";

/**
 * Lottie for the reward chest: shake → lid opens → rays of light, played once.
 * Drop the file at assets/anim/chest.json and set this to
 * require("@/assets/anim/chest.json"). Needs a new native build (lottie-react-native).
 * Until then the path's own wobble-and-burst animation plays instead.
 */
export const CHEST_LOTTIE: object | null = null;

/** Plays the chest Lottie once over the node; renders nothing when no file is set. */
export function ChestLottie({ play, size }: { play: number; size: number }) {
  if (!CHEST_LOTTIE || !play) return null;
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const LottieView = require("lottie-react-native").default as React.ComponentType<Record<string, unknown>>;
  return (
    <View pointerEvents="none" style={{ position: "absolute", width: size, height: size }}>
      <LottieView key={play} source={CHEST_LOTTIE} autoPlay loop={false} style={{ width: size, height: size }} />
    </View>
  );
}
