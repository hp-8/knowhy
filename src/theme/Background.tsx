import { AbsoluteFill, useCurrentFrame } from "remotion";
import { colors, pack } from "./tokens";

/** Ground for the active pack, plus grain and vignette. Moves slower than content (parallax). */
export const Background: React.FC = () => {
  const f = useCurrentFrame();
  const ground: Record<typeof pack.background, string> = {
    // Default: drifting accent + connector glows.
    glow: `radial-gradient(circle at ${30 + 12 * Math.sin(f / 90)}% ${28 + 8 * Math.cos(f / 110)}%, ${colors.accent}22, transparent 45%),
      radial-gradient(circle at ${72 + 10 * Math.cos(f / 100)}% ${70 + 10 * Math.sin(f / 120)}%, ${colors.connector}26, transparent 50%)`,
    // Slate with faint erased-chalk smears.
    chalk: `radial-gradient(ellipse 60% 18% at ${40 + 3 * Math.sin(f / 140)}% 30%, ${colors.text}0D, transparent 70%),
      radial-gradient(ellipse 50% 14% at 62% 74%, ${colors.text}0A, transparent 70%)`,
    // Flat paper with one soft light from the top.
    paper: `radial-gradient(ellipse at 50% 0%, #FFFFFF88, transparent 60%)`,
    // Blueprint: major + minor grid lines, slowly panning.
    grid: `linear-gradient(${colors.connector}40 2px, transparent 2px) 0 ${f / 4}px / 180px 180px,
      linear-gradient(90deg, ${colors.connector}40 2px, transparent 2px) 0 0 / 180px 180px,
      linear-gradient(${colors.connector}18 1px, transparent 1px) 0 ${f / 4}px / 36px 36px,
      linear-gradient(90deg, ${colors.connector}18 1px, transparent 1px) 0 0 / 36px 36px`,
  };
  return (
    <AbsoluteFill style={{ backgroundColor: colors.bg, overflow: "hidden" }}>
      <AbsoluteFill style={{ background: ground[pack.background], scale: 1.1 + 0.02 * Math.sin(f / 150) }} />
      {/* Grain: SVG noise, reseeded every 2 frames so it shimmers like film */}
      <svg width="100%" height="100%" style={{ position: "absolute", opacity: pack.grain, mixBlendMode: "overlay" }}>
        <filter id="grain">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={Math.floor(f / 2) % 50} />
        </filter>
        <rect width="100%" height="100%" filter="url(#grain)" />
      </svg>
      <AbsoluteFill style={{ background: `radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,${pack.vignette}) 100%)` }} />
    </AbsoluteFill>
  );
};
