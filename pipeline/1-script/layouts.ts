import { LAYOUTS } from "../../src/scenes/scenes";
import type { ScriptOut } from "./schema";

type SceneType = ScriptOut["scenes"][number]["type"];

// One line per scene type: when to use it and which fields it reads.
const TYPES: Record<SceneType, { use: string; fields: string }> = {
  Hook: { use: "opening line; narration = chosen hook", fields: "narration, highlight" },
  Stat: { use: "one true, documented number that counts up; two 'label: number' items = comparison", fields: "value, headline=label, items?" },
  Flow: { use: "2-4 steps in order", fields: "headline, items[2-4]" },
  List: { use: "2-4 parallel items", fields: "headline, items[2-4]" },
  CTA: { use: "last scene", fields: "narration" },
  Chat: { use: "what an AI says back", fields: "items=[typed question, reply <=14 words]" },
  Myth: { use: "right after a hook that challenges a belief", fields: "items=[belief, truth]" },
  Term: { use: "explaining one jargon word", fields: "headline=term, items=[meaning <10 words, example]" },
  Word: { use: "max once: the line that lands hardest", fields: "highlight=one word" },
};

// Look of each variant, keyed by layout id (its component name). An id missing here still lists, without a note.
const LOOK: Record<string, string> = {
  HookPoster: "poster, huge key word",
  HookCard: "line on a card",
  StatBar: "number with a filling bar",
  FlowPipeline: "horizontal pipeline",
  FlowCycle: "loop, for cycles",
  ListGrid: "2x2 grid",
  ListCheck: "checklist",
};

/** Layout ids valid for a scene type, read from LAYOUTS so the catalog can't drift. */
export const layoutIds = (type: SceneType): string[] => (LAYOUTS[type] as { name: string }[]).map((c) => c.name);

/** Index into LAYOUTS[type] for a layout id, or undefined (auto pick). */
export const layoutIndex = (type: SceneType, id: string): number | undefined => {
  const i = layoutIds(type).indexOf(id);
  return i < 0 ? undefined : i;
};

/** Compact catalog for the brief: type, when to use, fields, layout ids (first = default). */
export const layoutCatalog = (): string =>
  (Object.keys(TYPES) as SceneType[])
    .map((type) => {
      const { use, fields } = TYPES[type];
      const ids = layoutIds(type);
      const lay = ids.length > 1 ? ` | layouts: ${ids.map((id) => (LOOK[id] ? `${id} (${LOOK[id]})` : id)).join(", ")}` : "";
      return `- ${type}: ${use} | ${fields}${lay}`;
    })
    .join("\n");
