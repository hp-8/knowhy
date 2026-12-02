// Bespoke film mode: Claude writes videos/<dir>/Film.tsx per reel; it is staged to src/film/Film.tsx for rendering.
import { copyFileSync, existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import type { Timeline } from "../4-timeline/build";
import { readJson, ROOT, videoDirs } from "../paths";

const STAGED = join(ROOT, "src", "film", "Film.tsx");

/** Stage this reel's Film.tsx (or the empty placeholder) where the Reel composition imports it. */
export const stageFilm = (dir?: string) => {
  const own = dir && join(dir, "Film.tsx");
  copyFileSync(own && existsSync(own) ? own : join(ROOT, "src", "film", "placeholder.tsx"), STAGED);
};
/** Make sure src/film/Film.tsx exists (fresh clone, before tsc / studio). */
export const ensureFilm = () => existsSync(STAGED) || stageFilm();

// ---- metrics: time and tokens per reel, for cost-per-second figures ----

type Metrics = { videoSeconds?: number; seconds: Record<string, number>; tokens?: { input: number; cacheRead: number; output: number }; filmStartedAt?: string };
const file = (dir: string) => join(dir, "metrics.json");
export const loadMetrics = (dir: string): Metrics => (existsSync(file(dir)) ? readJson<Metrics>(file(dir)) : { seconds: {} });
export const saveMetrics = (dir: string, patch: (m: Metrics) => void) => {
  const m = loadMetrics(dir);
  patch(m);
  writeFileSync(file(dir), JSON.stringify(m, null, 2) + "\n");
};
export const recordStep = (dir: string, step: string, seconds: number) => saveMetrics(dir, (m) => { m.seconds[step] = +seconds.toFixed(1); });

/** Claude Code tokens since `since`, summed from this project's newest session transcript (deduped per message). */
const tokensSince = (since: string) => {
  const proj = join(homedir(), ".claude", "projects", ROOT.replace(/[:\\/]/g, "-"));
  if (!existsSync(proj)) return undefined;
  const newest = readdirSync(proj).filter((f) => f.endsWith(".jsonl")).map((f) => join(proj, f)).sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs)[0];
  if (!newest) return undefined;
  const seen = new Set<string>();
  const t = { input: 0, cacheRead: 0, output: 0 };
  for (const line of readFileSync(newest, "utf8").split("\n")) {
    if (!line.includes('"usage"')) continue;
    try {
      const e = JSON.parse(line);
      const id = e.message?.id, u = e.message?.usage;
      if (e.type !== "assistant" || !u || !id || seen.has(id) || e.timestamp < since) continue;
      seen.add(id);
      t.input += (u.input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0);
      t.cacheRead += u.cache_read_input_tokens ?? 0;
      t.output += u.output_tokens ?? 0;
    } catch { /* partial line */ }
  }
  return t;
};

/** Compact beat sheet for writing a film: every scene with word frames. Starts the film-writing clock. */
export const beats = (dir: string) => {
  const t = readJson<Timeline>(join(dir, "timeline.json"));
  saveMetrics(dir, (m) => { m.filmStartedAt = new Date().toISOString(); m.videoSeconds = +(t.durationInFrames / t.fps).toFixed(1); });
  const lines = [`fps ${t.fps} · ${t.durationInFrames} frames · 1080x1920 · pack ${t.pack ?? "default"} · keyword ${t.keyword}`];
  for (const [i, s] of t.scenes.entries()) {
    const words = s.words.map((w) => `${w.text}@${s.from + Math.round((w.startMs / 1000) * t.fps)}`).join(" ");
    const extra = [s.headline && `headline="${s.headline}"`, s.highlight && `highlight="${s.highlight}"`, s.value && `value="${s.value}"`, s.items?.length && `items=${JSON.stringify(s.items)}`].filter(Boolean).join(" ");
    lines.push(`\n[${i}] ${s.type} frames ${s.from}-${s.from + s.durationInFrames} ${extra}\n${words}`);
  }
  console.log(lines.join("\n"));
};

/** After Film.tsx is written: switch the timeline to film mode, log writing time + tokens. */
export const finishFilm = (dir: string) => {
  if (!existsSync(join(dir, "Film.tsx"))) throw new Error(`No ${join(dir, "Film.tsx")} yet.`);
  const tl = join(dir, "timeline.json");
  writeFileSync(tl, JSON.stringify({ ...readJson<Timeline>(tl), film: true }, null, 2) + "\n");
  saveMetrics(dir, (m) => {
    if (!m.filmStartedAt) return;
    m.seconds.film = +((Date.now() - Date.parse(m.filmStartedAt)) / 1000).toFixed(1);
    m.tokens = tokensSince(m.filmStartedAt) ?? m.tokens;
  });
  const m = loadMetrics(dir);
  console.log(`Film mode on. Writing took ${m.seconds.film ?? "?"}s` + (m.tokens ? `, tokens: ${m.tokens.input} in, ${m.tokens.cacheRead} cache read, ${m.tokens.output} out` : ""));
};

/** Average time and tokens per second of finished video, across reels with metrics. */
export const costReport = () => {
  const rows = videoDirs().map((d) => ({ d, m: loadMetrics(d) })).filter((r) => r.m.videoSeconds && Object.keys(r.m.seconds).length);
  if (!rows.length) return console.log("No metrics yet. Make a reel first.");
  const steps = [...new Set(rows.flatMap((r) => Object.keys(r.m.seconds)))];
  const avg = (f: (m: Metrics) => number | undefined) => {
    const v = rows.map((r) => f(r.m)).filter((x): x is number => x !== undefined);
    return v.length ? v.reduce((a, b) => a + b, 0) / v.length : undefined;
  };
  console.log(`${rows.length} reel(s). Per 1 second of finished video:`);
  for (const s of steps) console.log(`  ${s.padEnd(8)} ${avg((m) => (m.seconds[s] !== undefined ? m.seconds[s] / m.videoSeconds! : undefined))!.toFixed(2)} s`);
  console.log(`  total    ${avg((m) => Object.values(m.seconds).reduce((a, b) => a + b, 0) / m.videoSeconds!)!.toFixed(2)} s`);
  const tok = (k: "input" | "cacheRead" | "output") => avg((m) => (m.tokens ? m.tokens[k] / m.videoSeconds! : undefined));
  if (tok("output") !== undefined) console.log(`  tokens   ${tok("input")!.toFixed(0)} input + ${tok("cacheRead")!.toFixed(0)} cache read + ${tok("output")!.toFixed(0)} output`);
};
