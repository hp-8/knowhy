// Helpers for bespoke films (videos/<dir>/Film.tsx). Keep films short: use these instead of re-writing timing math.
import { Easing, interpolate } from "remotion";
import type { Timeline } from "../../pipeline/4-timeline/build";
export { drawn, stroke, DrawBox, DrawLine } from "../motion/draw";

export type FilmProps = { reel: Timeline };

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

/** Absolute frame where `phrase` starts being spoken in scene `scene` (0-based). Falls back to the scene start + offset. */
export const at = (reel: Timeline, scene: number, phrase: string, fallback = 6): number => {
  const s = reel.scenes[scene];
  if (!s) return 0;
  const first = norm(phrase.split(/\s+/)[0] ?? "");
  const w = s.words.find((x) => norm(x.text) === first || norm(x.text).startsWith(first));
  return s.from + (w ? Math.round((w.startMs / 1000) * reel.fps) : fallback);
};

/** Scene start / end frames. */
export const span = (reel: Timeline, scene: number) => {
  const s = reel.scenes[scene];
  return { from: s?.from ?? 0, to: (s?.from ?? 0) + (s?.durationInFrames ?? 0) };
};

// Measured eases (Kurzgesagt / bang-motion): soft-fast-soft for moves, asymmetric in/out.
export const E = {
  move: Easing.bezier(0.75, 0, 0.25, 1),
  loop: Easing.bezier(0.333, 0, 0.667, 1),
  in: Easing.bezier(0.16, 1, 0.3, 1), // power4.out: entrances 0.7-1.3s
  out: Easing.bezier(0.55, 0, 1, 0.45), // power2.in: exits 0.35-0.55s
};

/** 0→1 between frames a and a+len with an ease, clamped. */
export const k = (frame: number, a: number, len = 20, ease = E.in) =>
  interpolate(frame, [a, a + len], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: ease });

/** Back-out pop: grows past 1 then settles (cards 0.5s, overshoot ~108%). */
export const pop = (frame: number, a: number, len = 15) =>
  interpolate(frame, [a, a + len * 0.5, a + len], [0, 1.08, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: E.in });

/**
 * Camera keyframes over the whole film: [[frame, x, y, zoom], ...]. Returns the transform for the world layer.
 * Hold → move (0.7-0.9s) → hold; pull back to reveal. Moves interpolate with E.move.
 */
export const camera = (frame: number, keys: [number, number, number, number][]) => {
  const f = keys.map((c) => c[0]);
  const v = (i: number) => (keys.length < 2 ? keys[0]?.[i] ?? 0 : interpolate(frame, f, keys.map((c) => c[i]), { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: E.move }));
  const breathe = 1 + Math.sin(frame / 45) * 0.006; // never fully still
  return { transform: `scale(${v(3) * breathe}) translate(${-v(1)}px, ${-v(2)}px)`, transformOrigin: "540px 960px" } as const;
};
