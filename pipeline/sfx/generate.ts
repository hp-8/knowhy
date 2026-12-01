import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT } from "../paths";

// Synthesizes the reel sound effects in code (no samples, no deps) into public/sfx/.
// Run: node --import tsx pipeline/sfx/generate.ts
const RATE = 22050;

const wav = (samples: Float32Array) => {
  const buf = Buffer.alloc(44 + samples.length * 2);
  buf.write("RIFF", 0);
  buf.writeUInt32LE(36 + samples.length * 2, 4);
  buf.write("WAVEfmt ", 8);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); // PCM
  buf.writeUInt16LE(1, 22); // mono
  buf.writeUInt32LE(RATE, 24);
  buf.writeUInt32LE(RATE * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36);
  buf.writeUInt32LE(samples.length * 2, 40);
  samples.forEach((s, i) => buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, s)) * 32767), 44 + i * 2));
  return buf;
};

/** `secs` of audio from f(t seconds, p progress 0→1, noise). Seeded noise keeps files identical across runs. */
const make = (secs: number, f: (t: number, p: number, noise: () => number) => number) => {
  let seed = 1;
  const noise = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
  const n = Math.round(secs * RATE);
  return Float32Array.from({ length: n }, (_, i) => f(i / RATE, i / n, noise));
};

let lp = 0; // one-pole low-pass state for the whoosh
const sounds: Record<string, Float32Array> = {
  // Noise through a low-pass whose cutoff opens and closes, swelling in the middle.
  whoosh: make(0.45, (_, p, noise) => {
    lp += (0.02 + 0.25 * Math.sin(Math.PI * p)) * (noise() - lp);
    return lp * Math.sin(Math.PI * p) ** 2 * 1.6;
  }),
  // Short sine with a fast downward pitch bend (~1800Hz → 300Hz).
  pop: make(0.12, (t, p) => Math.sin(2 * Math.PI * (300 * t + (1500 * (1 - Math.exp(-40 * t))) / 40)) * Math.exp(-p * 6) * 0.7),
  // Very short bright click.
  tick: make(0.05, (t, p) => Math.sin(2 * Math.PI * 2200 * t) * Math.exp(-p * 9) * 0.5),
  // Rising tone plus a little noise, swelling over 1.2s, quick fade at the end.
  riser: make(1.2, (t, p, noise) => (Math.sin(2 * Math.PI * (200 * t + 300 * t * t)) * 0.5 + noise() * 0.15) * p * p * Math.min(1, (1 - p) * 12) * 0.6),
};

const out = join(ROOT, "public", "sfx");
mkdirSync(out, { recursive: true });
for (const [name, s] of Object.entries(sounds)) writeFileSync(join(out, `${name}.wav`), wav(s));
console.log(`Wrote ${Object.keys(sounds).length} sounds to ${out}`);
