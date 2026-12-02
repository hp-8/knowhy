import { Audio } from "@remotion/media";
import { AbsoluteFill, Easing, interpolate, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import type { Timeline, TimelineScene } from "../pipeline/4-timeline/build";
import { Captions } from "./captions/Captions";
import { pickLayout } from "./scenes/scenes";
import { Background } from "./theme/Background";
import { getAvailableFonts } from "@remotion/google-fonts";
import { useEffect, useState } from "react";
import { continueRender, delayRender } from "remotion";
import { applyBrand, applyPack, colors, safe, type } from "./theme/tokens";
import { itemFrames } from "./motion/presets";
import { Film } from "./film/Film";

export type ReelProps = { timeline: Timeline | null };

const IN = 10; // entrance frames
const OUT = 8; // exit frames
const ease = { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.bezier(0.7, 0, 0.3, 1) } as const;

// Scenes sit back to back (no overlap) so they stay locked to the narration.
// Each transition = the outgoing scene's exit + the incoming scene's entrance.
// "match" = continuity: the outgoing scene recedes while its key element (Carry, below) lifts out of it
// and lands where the next scene's headline sits, so the idea visibly carries across the cut.
const motion = (kind: TimelineScene["transition"], t: number, out: boolean): React.CSSProperties => {
  // t: 0→1 through the move. Exits run 0→1 forward, entrances 1→0 (arriving).
  switch (kind) {
    case "zoom":
      return out ? { scale: 1 + 1.4 * t, opacity: 1 - 0.75 * t, filter: `blur(${12 * t}px)` } : { scale: 1 - 0.3 * t, opacity: 1 - 0.6 * t }; // never fully empty
    case "whip":
      return { translate: `${(out ? -1 : 1) * 1080 * t}px 0`, filter: `blur(${30 * t}px)` };
    case "match":
      return { scale: 1 + 0.15 * t, opacity: 1 - t * 0.6 };
    default:
      return {}; // wipe: covered by the accent panel, scenes switch underneath
  }
};

const SceneShell: React.FC<{ scene: TimelineScene; index: number; enter: TimelineScene["transition"]; reel: Timeline }> = ({ scene, index, enter, reel }) => {
  const frame = useCurrentFrame();
  const C = pickLayout(scene, index, reel.keyword);
  const d = scene.durationInFrames;
  const style = {
    ...(enter ? motion(enter, interpolate(frame, [0, IN], [1, 0], ease), false) : {}),
    ...(scene.transition ? motion(scene.transition, interpolate(frame, [d - OUT, d], [0, 1], ease), true) : {}),
  };
  return (
    // Camera: slow push in for the whole scene, never fully still.
    <AbsoluteFill style={{ scale: interpolate(frame, [0, d], [1, 1.04]) }}>
      <AbsoluteFill style={style}>
        <C scene={scene} reel={reel} />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

const Wipe: React.FC = () => {
  const frame = useCurrentFrame();
  return <AbsoluteFill style={{ background: colors.accent, translate: `0 ${interpolate(frame, [0, 14], [100, -100], ease)}%`, rotate: "-4deg", scale: 1.3 }} />;
};

/** The scene's key element: highlight word, else the stat value. */
const keyOf = (s: TimelineScene) => (s.highlight || s.value || "").replace(/[?.!,]+$/, "").trim();
const CARRY = 22; // frames: starts 8 before the boundary, ends 14 into the next scene

/** Manim-style carry: key element travels from scene N's centre to scene N+1's headline slot, then hands off. */
const Carry: React.FC<{ text: string }> = ({ text }) => {
  const frame = useCurrentFrame();
  const { height } = useVideoConfig();
  const k = interpolate(frame, [0, CARRY - 6], [0, 1], ease);
  const size = interpolate(k, [0, 1], [Math.min(220, 1400 / Math.max(text.length, 4)), 72]);
  const y = interpolate(k, [0, 1], [height / 2, safe.top + 60]);
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: y, translate: "0 -50%", textAlign: "center", fontFamily: type.family, fontWeight: type.weight, fontSize: size, color: colors.accent, letterSpacing: "-0.04em",
        opacity: interpolate(frame, [0, 3, CARRY - 5, CARRY], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }), textShadow: `0 0 40px ${colors.accent}55` }}>{text}</div>
    </AbsoluteFill>
  );
};

const Progress: React.FC<{ total: number }> = ({ total }) => {
  const frame = useCurrentFrame();
  return <div style={{ position: "absolute", top: 0, left: 0, height: 8, width: `${(frame / total) * 100}%`, background: colors.accent }} />;
};

/** Loads a non-default Google font from the brand settings before the first frame. */
const useBrandFont = (font: string | undefined) => {
  const [handle] = useState(() => (font && font !== "Inter" ? delayRender(`font ${font}`) : null));
  useEffect(() => {
    if (handle === null) return;
    const entry = getAvailableFonts().find((f) => f.fontFamily === font);
    if (!entry) return continueRender(handle); // unknown name: keep Inter
    entry
      .load()
      .then((m) => {
        const f = m.loadFont("normal", { weights: ["700", "900"], subsets: ["latin"] });
        type.family = f.fontFamily;
        return f.waitUntilDone();
      })
      .catch(() => undefined) // font lacks 700/900: keep Inter
      .finally(() => continueRender(handle));
  }, [font, handle]);
};

/** Code-made SFX (public/sfx, from pipeline/sfx/generate.ts) on the frames visuals already land on. Kept low under the voice. */
const Sfx: React.FC<{ reel: Timeline }> = ({ reel }) => {
  const hits: { at: number; sound: string; volume: number }[] = [];
  reel.scenes.forEach((s, i) => {
    if (i === 0) hits.push({ at: 0, sound: "riser", volume: 0.18 });
    if (s.transition) hits.push({ at: s.from + s.durationInFrames - OUT, sound: "whoosh", volume: 0.25 });
    if (s.type === "Hook" || s.type === "CTA" || !s.items?.length) return;
    const sound = s.type === "List" || s.type === "Stat" ? "tick" : "pop";
    for (const at of itemFrames(s.words, s.items, reel.fps)) hits.push({ at: s.from + at, sound, volume: 0.2 });
  });
  return hits.map((h, i) => (
    <Sequence key={`sfx${i}`} name={`sfx ${h.sound}`} from={h.at} durationInFrames={reel.fps * 2}>
      <Audio src={staticFile(`sfx/${h.sound}.wav`)} volume={h.volume} />
    </Sequence>
  ));
};

export const Reel: React.FC<ReelProps> = ({ timeline }) => {
  const { durationInFrames } = useVideoConfig();
  applyPack(timeline?.pack);
  if (!timeline?.pack || timeline.pack === "default") applyBrand(timeline?.brand); // other packs own their palette
  useBrandFont(timeline?.brand?.font);
  if (!timeline)
    return (
      <AbsoluteFill style={{ background: colors.bg, color: colors.text, fontSize: 48, padding: 120, justifyContent: "center", fontFamily: "sans-serif" }}>
        No timeline loaded. Run: npm run reel -- preview &lt;video&gt;
      </AbsoluteFill>
    );
  if (timeline.film)
    return (
      <AbsoluteFill>
        <Film reel={timeline} />
        {timeline.scenes.map((s, i) =>
          s.type !== "Hook" && s.type !== "Chat" ? (
            <Sequence key={i} name={`${i + 1}. ${s.type}`} from={s.from} durationInFrames={s.durationInFrames}>
              <Captions words={s.words} />
            </Sequence>
          ) : null,
        )}
        {timeline.sfx !== false && <Sfx reel={timeline} />}
        <Audio src={staticFile(`current/${timeline.audio.split("/").pop()}`)} />
      </AbsoluteFill>
    );
  return (
    <AbsoluteFill>
      <Background />
      {timeline.scenes.map((s, i) => (
        <Sequence key={i} name={`${i + 1}. ${s.type}`} from={s.from} durationInFrames={s.durationInFrames}>
          <SceneShell scene={s} index={i} enter={timeline.scenes[i - 1]?.transition ?? null} reel={timeline} />
          {/* Captions off during the hook so they don't compete with the hook text */}
          {s.type !== "Hook" && s.type !== "Chat" && <Captions words={s.words} />}
        </Sequence>
      ))}
      {timeline.scenes.map((s, i) =>
        s.transition === "wipe" ? (
          <Sequence key={`w${i}`} name="wipe" from={s.from + s.durationInFrames - 7} durationInFrames={14}>
            <Wipe />
          </Sequence>
        ) : null,
      )}
      {timeline.scenes.map((s, i) =>
        s.transition === "match" && keyOf(s) ? (
          <Sequence key={`c${i}`} name="carry" from={s.from + s.durationInFrames - 8} durationInFrames={CARRY}>
            <Carry text={keyOf(s)} />
          </Sequence>
        ) : null,
      )}
      <Progress total={durationInFrames} />
      {timeline.sfx !== false && <Sfx reel={timeline} />}
      <Audio src={staticFile(`current/${timeline.audio.split("/").pop()}`)} />
    </AbsoluteFill>
  );
};
