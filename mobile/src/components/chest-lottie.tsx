/**
 * Web: no Lottie player is bundled, so the path's own wobble-and-burst animation
 * plays. The phone build uses chest-lottie.native.tsx.
 */
export const CHEST_LOTTIE: object | null = null;

export function ChestLottie(_: { play: number; size: number }) {
  return null;
}
