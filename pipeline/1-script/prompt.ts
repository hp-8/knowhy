import type { HookFamily } from "../0-hooks/bank";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { readJson, videoDirs } from "../paths";
import { DEFAULT_SPACE, loadSettings, type Settings } from "../settings";
import { layoutCatalog } from "./layouts";

// Stable system prompt (cacheable). Rules from docs/explaination.md Stage 0-2.
export const system = (st: Settings) => `You write scripts for vertical explainer reels (35-50s) for ${st.creator}.
Niche: ${st.niche}

Hook: under 10 words (~1.5s spoken). No jargon unless the hook promises to explain it. ${st.audience} Curiosity, not fear; no hype ("this changes everything", "insane"). Fill a family's template; never copy its examples.

Script:
- 90-130 spoken words over 5-7 scenes. Plain spoken English, short sentences, written to be read aloud.
- Scene 1: type Hook, narration = chosen hook word for word. Pay off its promise in the first body scenes, not at the end.
- One idea, one promise; a story with a turn, not a feature tour. The enemy is confusion or hype, never a product, company or group.
- Never invent statistics or numbers. Stat only for a number you're certain is true and widely documented; else Flow or List.
- Never the same type twice in a row; at least three types across the body.
- Last scene: type CTA. follow (default): "${st.followCta}". comment: "Comment '<KEYWORD>' and I'll send you <freebie>." only with a proposed freebie set up earlier in the script.

Scene catalog (type: when | fields | layouts). Set a scene's layout to an id listed for its type to pick its look, or "" for auto:
${layoutCatalog()}

Freebie: only when the topic leads to something the viewer keeps and uses (a "how to prompt" reel gets a prompt pack; "what is AI" probably not). Max 2 pages. Otherwise type "none", cta "follow".`;

export const userPrompt = (idea: string, families: HookFamily[], forceFreebie?: boolean) =>
  [
    `Subject: ${idea}`,
    "",
    "Hook families (id | template | example | fits). Pick 3, write one hook each:",
    ...families.map((f) => `- ${f.id} | ${f.template} | e.g. "${f.examples[0] ?? ""}" | ${f.fits.join(", ")}`),
    forceFreebie === false ? "\nDo not propose a freebie for this one." : "",
  ].join("\n");

/** Earlier reels in this space, newest first, so the writer avoids repeats and keeps one voice. */
const pastReels = (spaceId: string, max = 15) =>
  videoDirs()
    .filter((d) => existsSync(join(d, "script.json")))
    .map((d) => readJson<{ title: string; createdAt: string; space?: string; hook: { text: string } }>(join(d, "script.json")))
    .filter((s) => (s.space ?? DEFAULT_SPACE.id) === spaceId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, max);

const context = (spaceId: string) => {
  const past = pastReels(spaceId);
  if (!past.length) return "";
  return [
    "",
    "Earlier reels in this series (don't repeat their topic or reuse their hooks; keep the same tone):",
    ...past.map((r) => `- "${r.title}" (hook: "${r.hook.text}")`),
  ].join("\n");
};

/** Full brief for whoever writes the script (Claude Code, the desktop app, or you). */
export const brief = (idea: string, families: HookFamily[], schema: unknown, noFreebie: boolean, spaceId?: string) => {
  const st = loadSettings(spaceId);
  return [
    system(st),
    "",
    "---",
    "",
    userPrompt(idea, families, noFreebie ? false : undefined) + context(st.space.id),
    "",
    "Return one JSON object matching this JSON Schema:",
    JSON.stringify(schema),
  ].join("\n");
};
