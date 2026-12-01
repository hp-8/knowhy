import type { Preset } from "../motion/presets";

// Style packs: one plain object = one complete look (palette, type, ground, edges, shadow, motion).
// Every value is a hard number, no "make it feel X".
export type Pack = {
  id: string;
  colors: { bg: string; accent: string; connector: string; text: string; muted: string };
  type: { weight: number; tracking: string };
  /** Ground: glow = drifting radial glows; chalk = slate + chalk dust; paper = flat paper; grid = blueprint grid. */
  background: "glow" | "chalk" | "paper" | "grid";
  grain: number; // noise opacity 0..1
  vignette: number; // edge darkening 0..1
  card: React.CSSProperties; // edge + fill + shadow for every card ("glass" in scenes)
  motion: Preset; // default spring for pop()
  transition: "zoom" | "whip" | "match" | "wipe"; // default cut when the script names none
};

export const PACKS = {
  default: {
    id: "default",
    colors: { bg: "#0B0B0F", accent: "#FFD23F", connector: "#2EC4B6", text: "#F5F5F7", muted: "#8A8A99" },
    type: { weight: 900, tracking: "-0.03em" },
    background: "glow",
    grain: 0.09,
    vignette: 0.65,
    card: { background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.12)", backdropFilter: "blur(24px)", boxShadow: "0 24px 60px rgba(0,0,0,0.45)", borderRadius: 36 },
    motion: "snappy",
    transition: "zoom",
  },
  chalkboard: {
    id: "chalkboard",
    colors: { bg: "#1F2A2A", accent: "#F7E08A", connector: "#9ED8E6", text: "#F2F2EC", muted: "#9AA6A2" },
    type: { weight: 700, tracking: "0em" },
    background: "chalk",
    grain: 0.22,
    vignette: 0.5,
    card: { background: "rgba(242,242,236,0.03)", border: "4px dashed rgba(242,242,236,0.7)", boxShadow: "none", borderRadius: 18 },
    motion: "smooth",
    transition: "match",
  },
  paper: {
    id: "paper",
    colors: { bg: "#F3EBDD", accent: "#E4572E", connector: "#2E86AB", text: "#1D1B19", muted: "#7A6F63" },
    type: { weight: 900, tracking: "-0.02em" },
    background: "paper",
    grain: 0.12,
    vignette: 0.15,
    card: { background: "#FFFDF8", border: "none", boxShadow: "0 6px 0 #E3D6C2, 0 22px 40px rgba(120,80,40,0.22)", borderRadius: 22 },
    motion: "punchy",
    transition: "whip",
  },
  blueprint: {
    id: "blueprint",
    colors: { bg: "#0E3A6B", accent: "#FFFFFF", connector: "#7FD4FF", text: "#E6F2FF", muted: "#8FB3D9" },
    type: { weight: 700, tracking: "0.01em" },
    background: "grid",
    grain: 0.04,
    vignette: 0.4,
    card: { background: "rgba(14,58,107,0.6)", border: "2px solid #7FD4FF", boxShadow: "none", borderRadius: 4 },
    motion: "smooth",
    transition: "wipe",
  },
} satisfies Record<string, Pack>;
export type PackId = keyof typeof PACKS;
export const PACK_IDS = Object.keys(PACKS) as PackId[];
