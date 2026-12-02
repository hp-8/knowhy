---
description: Write a bespoke one-world film for a reel that has a timeline (replaces the layout templates)
argument-hint: <video keyword>
---

Make the bespoke film for: $ARGUMENTS. Work fast and lean: read only what's listed, no exploring.

1. Read `pipeline/film/GUIDE.md` and `src/film/kit.tsx`.
2. Run `npm run reel -s -- beats $ARGUMENTS` (scene list with every word's frame; starts the clock).
3. Write `videos/<that video's folder>/Film.tsx` in one go, following the guide. Import the kit as `./kit`.
4. Run `npm run reel -s -- film $ARGUMENTS`. It turns film mode on, logs time + tokens, and renders 3 small stills per scene into `review/`. If it fails to bundle, fix and re-run.
5. View only the `-reveal` stills. Fix at most the 2 worst problems against the guide's self-check, re-run step 4 once. Stop.
6. Report: what the world and hero object are, time and tokens from step 4, and remind me to open the preview (`npm run ui`) or `npm run reel -- render $ARGUMENTS`.
