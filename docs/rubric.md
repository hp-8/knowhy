# Creative rubric

Scores a rendered reel on creative quality, 1-10 per criterion. Used by `/review`: Claude views the stills in the video's `review/` folder and judges each against `review/frames.json` (what is being said at that frame).
Be strict: 7 means "ships", not "fine".

| # | Key | Criterion | Pass bar (>= 7) | Fail signs (<= 4) |
|---|-----|-----------|-----------------|-------------------|
| 1 | `hook` | Hook lands in 1.5s | Hook claim fully on screen and legible by 1.5s (frame 45 at 30fps); one line of promise | Text still assembling at 1.5s; throat clearing before the claim |
| 2 | `oneIdea` | One idea on screen at a time | Every still has one focal element; at most one headline + one support | Wall of text; two diagrams competing; eye doesn't know where to go |
| 3 | `onTheWord` | Visuals land on the spoken word | Each scene's key visual appears within ~0.3s of the word that names it (`reveal` still matches `spoken`) | Visual spoils the line early, arrives after it, or doesn't match the words |
| 4 | `motion` | Motion has purpose | Movement shows cause, change, or comparison (Stage 5 motion standard); nothing moves just to move | Same float/zoom on everything; decoration-only motion |
| 5 | `variety` | Variety across scenes | No two adjacent scenes share a layout; 3+ distinct layouts in the reel; stills read differently at thumbnail size | Same layout three times running; every still looks alike |
| 6 | `payoff` | Payoff and clarity | The "why" is stated and shown once, plainly, before the CTA; a viewer could say it in one sentence | Ends on a list, a hedge, or a new idea; hook left unanswered |
| 7 | `cta` | CTA | One specific ask, on screen with the spoken ask, keyword legible | Several asks; ask not on screen; CTA crowds out the payoff |

**Pass:** every criterion >= 7 and average >= 7.5. Anything below 7 gets a fix next round, lowest first.

## review.json

Written to `<video>/review/review.json`, one entry per round:

```json
[
  {
    "round": 1,
    "scores": { "hook": 8, "oneIdea": 7, "onTheWord": 6, "motion": 7, "variety": 5, "payoff": 8, "cta": 8 },
    "average": 7.0,
    "pass": false,
    "worst": [{ "criterion": "variety", "scenes": [3, 4], "note": "two stat layouts back to back", "fix": "scene 4 layout 0 -> 1" }],
    "changes": ["scene 4 layout 0 -> 1"]
  }
]
```
