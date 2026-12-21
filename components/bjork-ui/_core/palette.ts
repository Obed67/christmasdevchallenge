export type BjorkTone = "dark" | "light";

// Canvas, WebGL and SVG attribute colours. DOM code uses the CSS tokens with these as fallbacks.
export const BJORK_PALETTE = {
  dark: {
    bg: "#3f5d7a", stage: "#364f68", surface: "#4d6d8c", raised: "#557696", active: "#5d7e9e",
    border: "#6a87a3", borderStrong: "#7d98b2",
    text: "#f2f7fb", textMedium: "#d7e4ef", textMuted: "#c5d4e2",
    textSoft: "#b0c3d4", textFaint: "#8aa0b4", hair: "#6a87a3",
    accent: "#b9d9ea", accentInk: "#d0e7f3", accentFill: "#f2f7fb", accentSoft: "rgba(185,217,234,0.16)", accentMuted: "rgba(185,217,234,0.24)",
    accentFg: "#1b3148", success: "#9be0b8", warning: "#f0c36a", error: "#ff8b80",
  },
  light: {
    bg: "#b7cce0", stage: "#a9c1d8", surface: "#d7e5f0", raised: "#c9d9e8", active: "#bdd0e2",
    border: "#8eabc3", borderStrong: "#7394ae",
    text: "#16324a", textMedium: "#2a4860", textMuted: "#3d5870",
    textSoft: "#4f6b82", textFaint: "#6a8498", hair: "#8eabc3",
    accent: "#1c5f82", accentInk: "#1c5f82", accentFill: "#16324a", accentSoft: "rgba(28,95,130,0.14)", accentMuted: "rgba(28,95,130,0.22)",
    accentFg: "#e8f1f7", success: "#1f8a55", warning: "#a86b00", error: "#c8361f",
  },
} as const;
