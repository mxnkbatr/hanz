import { Platform, useColorScheme } from "react-native";

/** Ink & seal: warm paper, near-black ink, the academy's red seal. */
const light = {
  bg: "#F6F4EF",
  card: "#FFFFFF",
  cardAlt: "#EFECE5",
  ink: "#121110",
  inkSoft: "#4A4743",
  muted: "#8C8781",
  line: "rgba(18,17,16,0.08)",
  seal: "#E3262B",
  sealDeep: "#B91D22",
  sealSoft: "#FDEAEA",
  onSeal: "#FFFFFF",
  gold: "#C8A15A",
  success: "#1F9D55",
  overlay: "rgba(12,11,10,0.55)",
  skeleton: "#E7E3DB",
  blurTint: "light" as "light" | "dark",
};

const dark: typeof light = {
  bg: "#0C0B0B",
  card: "#181716",
  cardAlt: "#211F1E",
  ink: "#F5F2EC",
  inkSoft: "#C9C4BC",
  muted: "#8D8881",
  line: "rgba(255,255,255,0.08)",
  seal: "#FF4148",
  sealDeep: "#E3262B",
  sealSoft: "rgba(255,65,72,0.14)",
  onSeal: "#FFFFFF",
  gold: "#D9B46E",
  success: "#3DD68C",
  overlay: "rgba(0,0,0,0.6)",
  skeleton: "#242220",
  blurTint: "dark" as const,
};

export type Palette = typeof light;

export function useTheme(): Palette {
  return useColorScheme() === "dark" ? dark : light;
}

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28, xxxl: 40 } as const;
export const radius = { sm: 10, md: 16, lg: 22, xl: 28, pill: 999 } as const;

export const font = {
  /** Rounded system face on iOS reads friendlier for big numbers and titles. */
  display: Platform.select({ ios: "System", default: undefined }),
  serif: Platform.select({ ios: "Georgia", android: "serif", default: "Georgia, serif" }),
};

export const shadow = (color = "#000", y = 10, blur = 24, opacity = 0.12) =>
  Platform.select({
    ios: { shadowColor: color, shadowOffset: { width: 0, height: y }, shadowRadius: blur / 2, shadowOpacity: opacity },
    android: { elevation: Math.round(y / 1.5) },
    default: { boxShadow: `0px ${y}px ${blur}px rgba(0,0,0,${opacity})` },
  });
