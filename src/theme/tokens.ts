import { loadFont } from "@remotion/google-fonts/Inter";
import { PACKS, type Pack, type PackId } from "./packs";

// Single source for look: colors, type, layout. See docs Stage 5.
export const colors = {
  bg: "#0B0B0F",
  accent: "#FFD23F", // key word / number
  connector: "#2EC4B6", // teal lines
  text: "#F5F5F7",
  muted: "#8A8A99",
};

const { fontFamily } = loadFont("normal", { weights: ["700", "900"], subsets: ["latin"] });

export const type = {
  family: fontFamily,
  weight: 900,
  tracking: "-0.03em",
};

export const video = { width: 1080, height: 1920, fps: 30 };

// Content stays inside this box: clear of the app's top bar, side buttons and the caption band.
export const safe = { top: 260, bottom: 620, side: 90 };

export const glass: React.CSSProperties = { ...PACKS.default.card };

/** Active style pack (src/theme/packs.ts). Background, pop() and transitions read it. */
export let pack: Pack = PACKS.default;

/** Switch the whole look. Mutates the shared tokens so every scene picks it up (same trick as applyBrand). */
export const applyPack = (id: string | undefined) => {
  pack = PACKS[(id && id in PACKS ? id : "default") as PackId];
  Object.assign(colors, pack.colors);
  Object.assign(type, pack.type);
  for (const k of Object.keys(glass)) delete (glass as Record<string, unknown>)[k];
  Object.assign(glass, pack.card);
};

/** Brand from timeline.json (user settings). Mutates the shared tokens so every scene picks it up. */
export const applyBrand = (brand: { bg: string; accent: string; connector: string; text: string; muted: string } | undefined) => {
  if (brand) Object.assign(colors, { bg: brand.bg, accent: brand.accent, connector: brand.connector, text: brand.text, muted: brand.muted });
};
