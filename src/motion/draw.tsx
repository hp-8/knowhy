import { interpolate } from "remotion";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** 0→1 as a stroke writes itself, starting `lead` frames before the spoken word lands. */
export const drawn = (frame: number, at: number, len = 12, lead = 4) => interpolate(frame, [at - lead, at - lead + len], [0, 1], clamp);

/** SVG props that reveal a stroke by progress k (stroke-dashoffset on a normalised path). */
export const stroke = (k: number) => ({ pathLength: 1, strokeDasharray: 1, strokeDashoffset: 1 - k, opacity: k > 0 ? 1 : 0 });

/**
 * Manim "one idea on screen": item i is full strength while it's the newest spoken item,
 * then dims once the next one is spoken. Returns an opacity multiplier.
 */
export const focus = (frame: number, at: number[], i: number, dim = 0.38) => {
  const next = at[i + 1];
  return next === undefined ? 1 : interpolate(frame, [next - 2, next + 8], [1, dim], clamp);
};

/** Outline drawn around its parent (parent must be position: relative). */
export const DrawBox: React.FC<{ k: number; color: string; radius?: number; width?: number }> = ({ k, color, radius = 28, width = 4 }) => (
  <svg style={{ position: "absolute", inset: 0, width: "100%", height: "100%", overflow: "visible", pointerEvents: "none" }}>
    <rect x={0} y={0} width="100%" height="100%" rx={radius} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" {...stroke(k)} />
  </svg>
);

/** Straight line (with optional arrowhead) that writes itself from (x1,y1) to (x2,y2). */
export const DrawLine: React.FC<{ k: number; x1: number; y1: number; x2: number; y2: number; color: string; width?: number; arrow?: boolean; glow?: boolean }> = ({ k, x1, y1, x2, y2, color, width = 6, arrow, glow = true }) => {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const h = 20; // arrowhead size
  const head = `M${x2 - h * Math.cos(a - 0.5)} ${y2 - h * Math.sin(a - 0.5)} L${x2} ${y2} L${x2 - h * Math.cos(a + 0.5)} ${y2 - h * Math.sin(a + 0.5)}`;
  const headK = interpolate(k, [0.85, 1], [0, 1], clamp); // head draws as the shaft finishes
  return (
    <svg width={Math.max(x1, x2) + h + width} height={Math.max(y1, y2) + h + width} style={{ overflow: "visible", display: "block", filter: glow ? `drop-shadow(0 0 10px ${color})` : undefined }}>
      <path d={`M${x1} ${y1} L${x2} ${y2}`} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" {...stroke(k)} />
      {arrow && <path d={head} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" {...stroke(headK)} />}
    </svg>
  );
};
