import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT } from "./paths";

// Two local, git-ignored files:
//   settings.json  global: who you are and who writes scripts
//   spaces.json    one entry per topic space (niche, audience, sign-off, brand, default voice)
// Every reel belongs to one space (script.json `space`). Code that needs "the settings" for a
// reel asks loadSettings(spaceId) and gets global + that space merged.

export type Brand = { bg: string; accent: string; connector: string; text: string; muted: string; font: string };
export type VoiceDefault = { ai: boolean; voice?: string; tempo?: number };
export type Space = { id: string; name: string; niche: string; audience: string; followCta: string; brand: Brand; voice: VoiceDefault };
type Global = { creator: string; scriptWriter: "claude-code" | "api-key"; sfx?: boolean; slowVoice?: boolean }; // sfx: false turns off reel sound effects; slowVoice: true uses the space voice instead of fast Kokoro
export type Settings = Global & Omit<Space, "id" | "name"> & { space: { id: string; name: string } };

const GLOBAL_DEFAULTS: Global = { creator: "Harsh Patadia", scriptWriter: "claude-code" };
export const DEFAULT_SPACE: Space = {
  id: "ai-explainers",
  name: "AI explainers",
  niche:
    "AI and tech explained to people with no technical background. Every reel explains how an AI thing works, why it behaves the way it does, or what a term really means.",
  audience:
    "Start from what the viewer already knows (ChatGPT, autocomplete, phone camera, Netflix recommendations), then the AI idea.",
  followCta: "Follow for more AI, explained simply.",
  brand: { bg: "#0B0B0F", accent: "#FFD23F", connector: "#2EC4B6", text: "#F5F5F7", muted: "#8A8A99", font: "Inter" },
  voice: { ai: true, tempo: 1.1 },
};
export const DEFAULTS: Settings = { ...GLOBAL_DEFAULTS, ...DEFAULT_SPACE, space: { id: DEFAULT_SPACE.id, name: DEFAULT_SPACE.name } };

export const SETTINGS_FILE = join(ROOT, "settings.json");
const SPACES_FILE = join(ROOT, "spaces.json");
const VOICE_FILE = join(ROOT, "voice.config.json"); // older per-machine default voice
type SpacesFile = { current: string; spaces: Space[] };

const read = <T>(p: string): T | null => (existsSync(p) ? (JSON.parse(readFileSync(p, "utf8")) as T) : null);
const write = (p: string, v: unknown) => writeFileSync(p, JSON.stringify(v, null, 2) + "\n");

export const hasSettings = () => existsSync(SETTINGS_FILE);

const fillSpace = (s: Partial<Space>): Space => ({ ...DEFAULT_SPACE, ...s, brand: { ...DEFAULT_SPACE.brand, ...s.brand }, voice: { ...DEFAULT_SPACE.voice, ...s.voice } }) as Space;

/** spaces.json, created on first use from the older single settings.json so nothing is lost. */
export const loadSpaces = (): SpacesFile => {
  const saved = read<SpacesFile>(SPACES_FILE);
  if (saved?.spaces.length) return { current: saved.current, spaces: saved.spaces.map(fillSpace) };
  const legacy = read<Partial<Space>>(SETTINGS_FILE) ?? {};
  const v = read<{ voice?: string; tempo?: number }>(VOICE_FILE) ?? {};
  const first = fillSpace({ ...legacy, id: DEFAULT_SPACE.id, name: DEFAULT_SPACE.name, voice: { ai: true, ...v } });
  const file = { current: first.id, spaces: [first] };
  if (hasSettings()) write(SPACES_FILE, file); // only persist once the user has set up
  return file;
};
const saveSpaces = (f: SpacesFile) => write(SPACES_FILE, f);

export const currentSpaceId = () => loadSpaces().current;
export const getSpace = (id?: string): Space => {
  const f = loadSpaces();
  return f.spaces.find((s) => s.id === (id ?? f.current)) ?? f.spaces[0];
};
export const setCurrentSpace = (id: string) => {
  const f = loadSpaces();
  if (!f.spaces.some((s) => s.id === id)) throw new Error("No space with that id.");
  saveSpaces({ ...f, current: id });
};

const slug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "space";

/** New space; starts from `from` (brand, voice) so it looks right before you tune it. */
export const createSpace = (input: Pick<Space, "name" | "niche" | "audience" | "followCta">, from?: string): Space => {
  const f = loadSpaces();
  const base = getSpace(from);
  let id = slug(input.name);
  for (let n = 2; f.spaces.some((s) => s.id === id); n++) id = `${slug(input.name)}-${n}`;
  const space = fillSpace({ ...base, ...input, id });
  saveSpaces({ current: id, spaces: [...f.spaces, space] });
  return space;
};

export const updateSpace = (id: string, patch: Partial<Omit<Space, "id">>) => {
  const f = loadSpaces();
  saveSpaces({ ...f, spaces: f.spaces.map((s) => (s.id === id ? fillSpace({ ...s, ...patch, id }) : s)) });
};

/** Global settings merged with one space (the current one by default). */
export const loadSettings = (spaceId?: string): Settings => {
  const g = { ...GLOBAL_DEFAULTS, ...(read<Partial<Global>>(SETTINGS_FILE) ?? {}) };
  const s = getSpace(spaceId);
  const { id, name, ...rest } = s;
  return { creator: g.creator, scriptWriter: g.scriptWriter, sfx: g.sfx, slowVoice: g.slowVoice, ...rest, space: { id, name } };
};

/** Saves the global part to settings.json and the rest to the current space. */
export const saveSettings = (s: Settings) => {
  write(SETTINGS_FILE, { creator: s.creator, scriptWriter: s.scriptWriter, sfx: s.sfx, slowVoice: s.slowVoice });
  const f = loadSpaces();
  if (!read(SPACES_FILE)) saveSpaces(f); // first save: persist the migrated space
  updateSpace(f.current, { niche: s.niche, audience: s.audience, followCta: s.followCta, brand: s.brand, voice: s.voice });
};
