import { existsSync, writeFileSync } from "node:fs";
import { recentValues } from "../0-hooks/bank";
import { join } from "node:path";
import { layoutIndex } from "../1-script/layouts";
import type { ScriptFile } from "../1-script/save";
import { ffmpeg } from "../3-audio/ffmpeg";
import type { SceneTiming } from "../3-audio/match";
import type { Word } from "../3-audio/transcribe";
import { readJson } from "../paths";
import { loadSettings, type Brand } from "../settings";
import { video } from "../../src/theme/tokens";
import { PACK_IDS, PACKS, type PackId } from "../../src/theme/packs";

const PAUSE_MS = 500; // after every scene except the hook
const TAIL_MS = 80; // keep the decay of the last word so it isn't clipped
const TRANSITIONS = ["zoom", "whip", "wipe", "match"] as const;

export type TimelineScene = Omit<ScriptFile["scenes"][number], "layout"> & {
  from: number; // frame the scene starts on
  durationInFrames: number;
  words: Word[]; // times relative to the scene start
  transition: (typeof TRANSITIONS)[number] | null; // into the next scene
  layout?: number | string; // force a layout: index into LAYOUTS[type] or a layout id from the script ("" = auto)
};
export type Timeline = {
  fps: number;
  durationInFrames: number;
  audio: string;
  keyword: string;
  cta: ScriptFile["cta"];
  pack?: PackId; // style pack (src/theme/packs.ts); older timelines use default
  brand?: Brand; // snapshot of settings at build time; older timelines use the defaults
  sfx?: boolean;
  film?: boolean; // bespoke Film.tsx drives the picture (pipeline/film) // sound effects on unless settings.json has "sfx": false
  scenes: TimelineScene[];
};

/** Style pack: override > the one this reel already has > next in rotation, skipping the last 2 reels' packs. */
export const pickPack = (dir: string, override?: string): PackId => {
  if (override) {
    if (!(override in PACKS)) throw new Error(`Unknown pack "${override}". Packs: ${PACK_IDS.join(", ")}`);
    return override as PackId;
  }
  const own = join(dir, "timeline.json");
  const kept = existsSync(own) ? readJson<Timeline>(own).pack : undefined;
  if (kept) return kept;
  const recent = recentValues<Timeline>("timeline.json", (t) => t.pack ?? "default", 2, dir);
  const last = PACK_IDS.indexOf((recent[0] ?? PACK_IDS[PACK_IDS.length - 1]) as PackId);
  const order = PACK_IDS.map((_, i) => PACK_IDS[(last + 1 + i) % PACK_IDS.length]);
  return order.find((p) => !recent.includes(p)) ?? order[0];
};

export const buildTimeline = (dir: string, packOverride?: string): Timeline => {
  const pack = pickPack(dir, packOverride);
  const script = readJson<ScriptFile>(join(dir, "script.json"));
  const timings = readJson<SceneTiming[]>(join(dir, "audio", "scenes.json"));
  const words = readJson<Word[]>(join(dir, "audio", "words.json"));
  const missing = timings.filter((t) => t.startMs < 0).map((t) => t.index + 1);
  if (missing.length) throw new Error(`Scene(s) ${missing.join(", ")} not in the recording. Re-record, run audio, then timeline.`);

  const { fps } = video;
  const msPerFrame = 1000 / fps;
  let from = 0;
  const cuts: { start: number; len: number; padTo: number }[] = [];

  const scenes: TimelineScene[] = timings.map((t, i) => {
    const start = i === 0 ? 0 : t.startMs; // hook starts on frame 0
    const nextStart = timings[i + 1]?.startMs ?? Infinity;
    const end = Math.min(t.endMs + TAIL_MS, nextStart);
    const durationInFrames = Math.ceil((end - start + (i === 0 ? 0 : PAUSE_MS)) / msPerFrame);
    cuts.push({ start, len: end - start, padTo: durationInFrames * msPerFrame });
    const { layout, ...sc } = script.scenes[i];
    const scene: TimelineScene = {
      ...sc,
      // Resolve the script's layout id to an index here (bundled code may minify component names).
      ...(layout && layoutIndex(sc.type, layout) !== undefined ? { layout: layoutIndex(sc.type, layout) } : {}),
      from,
      durationInFrames,
      words: words
        .filter((w) => w.startMs >= start && w.startMs < end)
        .map((w) => ({ ...w, startMs: w.startMs - start, endMs: Math.min(w.endMs, end) - start })),
      // Every other cut is the pack's signature move; the rest rotate for variety.
      transition: i < timings.length - 1 ? (i % 2 === 0 ? PACKS[pack].transition : TRANSITIONS[(i >> 1) % TRANSITIONS.length]) : null,
    };
    from += durationInFrames;
    return scene;
  });

  // One ffmpeg pass: cut each scene, pad it with silence to its exact frame length, join.
  const s = (ms: number) => (ms / 1000).toFixed(6);
  const filter =
    cuts.map((c, i) => `[0:a]atrim=${s(c.start)}:${s(c.start + c.len)},asetpts=N/SR/TB,apad=whole_dur=${s(c.padTo)}[a${i}]`).join(";") +
    `;${cuts.map((_, i) => `[a${i}]`).join("")}concat=n=${cuts.length}:v=0:a=1[out]`;
  ffmpeg(["-i", join(dir, "audio", "clean.wav"), "-filter_complex", filter, "-map", "[out]", join(dir, "audio", "narration.wav")]);

  const settings = loadSettings(script.space);
  const timeline: Timeline = { fps, durationInFrames: from, audio: "audio/narration.wav", keyword: script.keyword, cta: script.cta, pack, brand: settings.brand, sfx: settings.sfx !== false, film: existsSync(join(dir, "Film.tsx")), scenes };
  writeFileSync(join(dir, "timeline.json"), JSON.stringify(timeline, null, 2) + "\n");

  console.log(`\nTimeline: ${scenes.length} scenes, pack ${pack}, ${(from / fps).toFixed(1)}s (${from} frames at ${fps} fps)`);
  for (const [i, sc] of scenes.entries())
    console.log(`${i + 1}. ${sc.type.padEnd(5)} frame ${String(sc.from).padStart(4)}  ${(sc.durationInFrames / fps).toFixed(2)}s  ${sc.words.length} words${sc.transition ? `  → ${sc.transition}` : ""}`);
  console.log(`Wrote timeline.json, audio/narration.wav`);
  return timeline;
};
