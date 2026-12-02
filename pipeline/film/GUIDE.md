# Film guide: one reel, one world

Distilled from bang-motion (anti-PPT laws, explainer) and huashu-art-motion (Kurzgesagt / whiteboard grammar cards). Read this, the beat sheet, then write `videos/<dir>/Film.tsx`. Nothing else.

## The law
A reel is **one continuous world filmed by one camera**, not slides. Test any frame: *could it be a corporate slide unchanged?* Then it fails.

1. **Show the thing.** Every scene has a picture of the metaphor or subject (a desk with pages, a dice, a chat bubble, a brain of dots), built from SVG shapes. Text supports the picture, never replaces it.
2. **Accrete per phrase.** Each spoken phrase ADDS one element on its word; old elements stay. A scene ends with 3–5 elements that together explain it (subject + evidence + scale + label). Max 5.
3. **Text budget per scene:** one short line (≤ 5 words, sentence case, weight 600–800, no trailing period) + at most one label. Captions are drawn for you; don't duplicate narration on screen.
4. **One world, one camera.** Lay every scene out on one big canvas (e.g. 1080 × 5760, scenes stacked or scattered). Scene changes = the camera travels to the next spot (`camera()` keyframes), or a world object passes the lens and the scene changes behind it. Never a cross-fade of two layouts.
5. **Camera grammar.** Hold → move 0.7–0.9 s → hold. Push in for emphasis, pull back to reveal, pan to unveil step by step. One fast push (0.3 s) for the single big reveal. The camera always breathes (built in).
6. **A persistent subject.** One object (the hero of the metaphor) travels through the whole film and changes state with the story. This is what makes it a film.
7. **Asymmetric timing.** Enter 0.7–1.3 s with `E.in`; exit 0.35–0.55 s with `E.out`. Same-kind items stagger 10–20 frames. Pops overshoot ~108 % (`pop`).
8. **Land on the word.** Every reveal uses `at(reel, scene, "word")`. Hook visual is readable by frame 30.
9. **Always something alive.** Ambient motion in the environment (drift, blink, pulse, slow particle float, ≤ 40 small elements). The subject holds still between beats; motion happens on the narration beats.
10. **One or two special moments.** The most expensive effect (a draw-on of the whole diagram, a scale dive) happens once or twice, not everywhere.

## Look
- Palette: one ground + 2–3 saturated accents that contrast. **No blue-purple gradients or starfields** (reads as AI slop). Flat fills, a darker same-hue shape for shadow, a pale arc for highlight. Rounded shapes.
- Background has ≥ 2 layers (ground + horizon glow / paper texture / grid) and moves slowly.
- Use the reel's pack for the mood: `chalkboard` = hand-drawn strokes on slate (use `drawn`/`stroke`), `paper` = cut-paper shapes with soft tinted shadows, `blueprint` = line art on a grid, `default` = flat Kurzgesagt-like shapes on dark ink.
- Type: Inter (already loaded). Big, bold, high contrast. Keep text inside x 90–990, y 260–1300 (captions sit below).

## Code contract
```tsx
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { at, camera, k, pop, E, drawn, stroke, type FilmProps } from "./kit"; // staged next to the kit
export const Film: React.FC<FilmProps> = ({ reel }) => { const f = useCurrentFrame(); ... };
```
- Pure function of `useCurrentFrame()`. No state, no effects, no Math.random (use seeded sin/hash), no CSS transitions.
- Inline SVG + absolutely positioned divs. No images, no new deps.
- Keep it under ~350 lines: helper components for repeated shapes, data arrays for elements.

## Self-check before finishing (look at the stills)
Eye knows where to look within 0.2 s? Picture still explains with text hidden? Something moves because of the camera at every scene change? No frame is a slide?
