import { loadSettings } from "../settings";
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { ScriptFile } from "../1-script/save";
import { ffmpeg } from "../3-audio/ffmpeg";
import { ROOT } from "../paths";
import { createPreset, findProfile, generate, listProfiles, type Engine, type Profile } from "./voicebox";

// Your default generated voice, saved with --default. Local only.
const CONFIG = join(ROOT, "voice.config.json");

export type VoiceOpts = { voice?: string; engine?: Engine; tempo?: number; fast?: string; slow?: boolean };

// --fast: Kokoro 82M preset, faster than real time on CPU. am_michael = warm, clear, mid-pitch male (best "calm upbeat tutor").
export const FAST_VOICE = "am_michael";
const CONCURRENCY = 3;

/** Find (or make once) the Voicebox preset profile for a Kokoro voice id. */
const kokoroProfile = async (voiceId: string): Promise<Profile> =>
  (await listProfiles()).find((p) => p.preset_engine === "kokoro" && p.preset_voice_id === voiceId) ??
  createPreset(`kokoro-${voiceId}`, "kokoro", voiceId);

const secs = (t: number) => `${((Date.now() - t) / 1000).toFixed(1)}s`;

export const loadVoiceConfig = (): VoiceOpts => (existsSync(CONFIG) ? JSON.parse(readFileSync(CONFIG, "utf8")) : {});
export const saveVoiceConfig = (o: VoiceOpts) => writeFileSync(CONFIG, JSON.stringify(o, null, 2) + "\n");

/** Generate one file per scene into audio/raw/, at the chosen tempo. */
export const generateVoice = async (dir: string, opts: VoiceOpts, force: boolean) => {
  const o = { tempo: 1, ...loadVoiceConfig(), ...Object.fromEntries(Object.entries(opts).filter(([, v]) => v !== undefined)) };
  // Fast (Kokoro) is the default; settings "slowVoice": true or --slow / --voice uses the chosen voice instead.
  if (!o.fast && !o.slow && !loadSettings().slowVoice) o.fast = FAST_VOICE;
  if (!o.voice && !o.fast) throw new Error("No voice chosen. Pass --voice <name> (see: npm run reel -- voices), --fast, or save one with --default.");
  if (o.tempo < 0.5 || o.tempo > 2) throw new Error("--tempo must be between 0.5 and 2.0");

  const raw = join(dir, "audio", "raw");
  const cache = join(dir, "audio", "voice-cache");
  mkdirSync(raw, { recursive: true });
  mkdirSync(cache, { recursive: true });
  // Generated audio (voice.json present) can be replaced freely; a recording needs --force.
  if (readdirSync(raw).length && !force && !existsSync(join(dir, "audio", "voice.json")))
    throw new Error(`${raw} already has files (your recording?). Add --force to replace them with generated audio.`);
  for (const f of readdirSync(raw)) rmSync(join(raw, f));

  const script = JSON.parse(readFileSync(join(dir, "script.json"), "utf8")) as ScriptFile;
  const profile = o.fast ? await kokoroProfile(o.fast) : await findProfile(o.voice!);
  const engine = (o.fast ? "kokoro" : o.engine ?? profile.default_engine ?? profile.preset_engine ?? "qwen") as Engine;
  console.log(`Generating ${script.scenes.length} scenes with "${profile.name}" (${engine}), tempo ${o.tempo}, ${CONCURRENCY} at a time…`);

  const t0 = Date.now();
  let hits = 0;
  const one = async (i: number) => {
    const sc = script.scenes[i];
    const name = `${String(i + 1).padStart(2, "0")}.wav`;
    const key = createHash("sha1").update(JSON.stringify([engine, profile.id, sc.narration, o.tempo])).digest("hex").slice(0, 16);
    const cached = join(cache, `${key}.wav`);
    const t = Date.now();
    const hit = existsSync(cached);
    if (hit) hits++;
    else {
      const wav = await generate(profile, sc.narration, engine);
      if (o.tempo === 1) writeFileSync(cached, wav);
      else {
        const tmp = join(cache, `_${key}.wav`);
        writeFileSync(tmp, wav);
        ffmpeg(["-i", tmp, "-filter:a", `atempo=${o.tempo}`, cached]);
        rmSync(tmp);
      }
    }
    copyFileSync(cached, join(raw, name));
    console.log(`  ${name}  ${hit ? "cached" : secs(t).padStart(6)}  ${sc.narration.slice(0, 50)}${sc.narration.length > 50 ? "…" : ""}`);
  };
  let next = 0;
  const worker = async () => { while (next < script.scenes.length) await one(next++); };
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, script.scenes.length) }, worker));
  console.log(`Voice: ${secs(t0)} (${hits} cached, ${script.scenes.length - hits} generated)`);

  // Kept with the video so you know which reels used a generated voice (platforms ask you to disclose it).
  writeFileSync(
    join(dir, "audio", "voice.json"),
    JSON.stringify({ source: "voicebox", voice: profile.name, voiceType: profile.voice_type, engine, tempo: o.tempo, at: new Date().toISOString() }, null, 2) + "\n",
  );
};
