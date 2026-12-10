import type { MascotMood } from "./mascot";

/** Web: no Rive player is bundled; the photo mascot is used. */
export const RIVE_FILE: number | null = null;

export function RiveMascot(_: { size: number; mood: MascotMood; tapKey: number }) {
  return null;
}
