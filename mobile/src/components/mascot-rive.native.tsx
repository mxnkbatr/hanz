import { useEffect, useState } from "react";
import { View } from "react-native";

import type { MascotMood } from "./mascot";

/** Set to require("@/assets/anim/mascot.riv") once the file is in place. */
export const RIVE_FILE: number | null = null;
const RIVE_MACHINE = "Mascot";

/** Loaded only when a .riv file is set, so builds without the native module still run. */
export function RiveMascot({ size, mood, tapKey }: { size: number; mood: MascotMood; tapKey: number }) {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const Rive = require("rive-react-native").default as React.ComponentType<Record<string, unknown>>;
  const [ref, setRef] = useState<{ fireState: (machine: string, input: string) => void } | null>(null);
  useEffect(() => {
    if (ref && tapKey) ref.fireState(RIVE_MACHINE, "tap");
  }, [ref, tapKey]);
  useEffect(() => {
    if (ref && mood === "celebrate") ref.fireState(RIVE_MACHINE, "celebrate");
  }, [ref, mood]);
  return (
    <View style={{ width: size, height: size }}>
      <Rive ref={setRef} source={RIVE_FILE} stateMachineName={RIVE_MACHINE} autoplay style={{ width: size, height: size }} />
    </View>
  );
}
