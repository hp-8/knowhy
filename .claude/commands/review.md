---
description: Score a reel against docs/rubric.md and fix the weakest scenes (max 2 rounds)
argument-hint: <video folder or keyword>
---

Creative review for: $ARGUMENTS. You are the second pair of eyes; be strict.

1. Read `docs/rubric.md`.
2. Run `npm run reel -s -- stills $ARGUMENTS`. It writes `review/` in the video folder: three small JPEGs per scene (`start`, `mid`, `reveal` = just after the last word) and `review/frames.json` (file, frame, second, scene, type, layout, spoken text so far, full narration).
3. Read `frames.json`, then view every still. Score each rubric criterion 1-10, judging each still against its `spoken` text.
4. Append this round to `review/review.json` (format in the rubric). If it passes, stop and report.
5. Fix the lowest-scoring scene(s), at most two per round, by editing the video's `script.json` only:
   - wrong or repeated visual: set that scene's `"layout"` (index into `LAYOUTS[type]` in `src/scenes/layouts.tsx`) or change its scene `type`;
   - too many ideas, weak hook, payoff or CTA: tighten that scene's on-screen text fields. Don't change `narration` once audio is recorded; if a fix needs new words, say so and leave it for me.
   Then run `npm run reel -s -- timeline $ARGUMENTS` so the change reaches timeline.json.
6. Repeat from step 2 as round 2. **Hard cap: 2 rounds.** After round 2, stop whatever the score.
7. Report: scores per round, what changed and why, what still fails. Don't run the full render; I run `npm run reel -- render $ARGUMENTS` when happy.
