import { existsSync } from "node:fs";
import { join } from "node:path";
import { HOOK_BANK, readJson, videoDirs } from "../paths";

export type HookFamily = {
  id: string;
  family: string;
  template: string;
  examples: string[];
  emotion: string;
  fits: string[];
  visual: string;
  status: "fresh" | "working" | "tired" | "draft";
  lastChecked: string;
};

type Bank = { niche: string; families: HookFamily[] };

/** hooks.json if present (private, full bank), else the public sample. */
export const loadBank = (): Bank => {
  const full = join(HOOK_BANK, "hooks.json");
  return readJson<Bank>(existsSync(full) ? full : join(HOOK_BANK, "hooks.sample.json"));
};

/** Families used by the last `n` reels. */
const recentFamilies = (n: number): Set<string> => {
  const ids = videoDirs()
    .map((d) => join(d, "script.json"))
    .filter(existsSync)
    .slice(0, n)
    .map((p) => readJson<{ hook: { familyId: string } }>(p).hook.familyId);
  return new Set(ids);
};

const RANK: Record<HookFamily["status"], number> = { fresh: 0, working: 1, tired: 2, draft: 3 };

/**
 * Candidate families: not tired, not a draft, not used in the last few reels; fresh before working,
 * least recently checked first, capped at `max` so the brief stays small.
 */
export const candidateFamilies = (recent = 3, max = 4): HookFamily[] => {
  const usable = loadBank().families.filter((f) => f.status !== "tired" && f.status !== "draft");
  const skip = recentFamilies(recent);
  const fresh = usable.filter((f) => !skip.has(f.id));
  // Small bank: fall back to all usable rather than starve the picker.
  const pool = fresh.length >= 3 ? fresh : usable;
  return [...pool].sort((a, b) => RANK[a.status] - RANK[b.status] || a.lastChecked.localeCompare(b.lastChecked)).slice(0, max);
};
