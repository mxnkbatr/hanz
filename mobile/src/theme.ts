import { Platform, useColorScheme } from "react-native";

/** Ink & seal: warm paper, near-black ink, the academy's red seal. */
const light = {
  bg: "#F4F0E9",
  card: "#FFFFFF",
  cardAlt: "#EFEAE1",
  ink: "#141414",
  inkSoft: "#47423D",
  muted: "#6B6560",
  line: "rgba(20,20,20,0.08)",
  seal: "#E5262B",
  sealDeep: "#B91D22",
  sealSoft: "#FDEAEA",
  onSeal: "#FFFFFF",
  gold: "#F59E0B",
  success: "#1F9D55",
  overlay: "rgba(12,11,10,0.55)",
  skeleton: "#E7E3DB",
  blurTint: "light" as "light" | "dark",
};

const dark: typeof light = {
  bg: "#0D0D0F",
  card: "#1C1C1F",
  cardAlt: "#26262A",
  ink: "#F4F0E9",
  inkSoft: "#CFC9C1",
  muted: "#A39D96",
  line: "#2E2E33",
  seal: "#E5262B",
  sealDeep: "#B91D22",
  sealSoft: "rgba(229,38,43,0.16)",
  onSeal: "#FFFFFF",
  gold: "#F59E0B",
  success: "#3DD68C",
  overlay: "rgba(0,0,0,0.6)",
  skeleton: "#242220",
  blurTint: "dark" as const,
};

export type Palette = typeof light;

/** Near-black brand surfaces used in both themes: the home hero, the tab bar. */
export const night = { bg: "#141414", raised: "#1C1C1F", line: "#2E2E33", ink: "#F4F0E9", muted: "#A39D96", red: "#E5262B", redHi: "#FF5A5F" } as const;

/** Serif face for big hanzi (Songti on Apple, Noto Serif SC where installed). */
export const hanziSerif = Platform.select({ ios: "Songti SC", android: "serif", default: "'Noto Serif SC', 'Songti SC', serif" });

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
