# Polish worker brief (addendum to `process/worker-brief.md`)

For a UX lane, the polish lead sends the filled-in `process/worker-brief.md`, then this block with its `<...>` parts filled in. Rules and reasons: `.claude/skills/polish/SKILL.md`.

```
UX lane <X>, round <N>. Findings you own (ledger IDs, never renumber): <IDs, each with the owner's/auditor's words and its before-shot path>.
Views to shoot before and after (same data): <route + state per view>, at --phone, --tablet and --desktop (scripts/shot.mjs).

UX rules (on top of the worker brief):
1. Read docs/features/ux-decisions.md and the design-system doc (if any) first. Do not reverse a register entry; report it as a proposed owner ask.
2. Reproduce each finding with a before-shot first. A finding you cannot reproduce is reported, not "fixed".
3. Each fix gets a smoke assertion for the exact quality in the complaint (distance, row, not covered, >= 44 px), not only that it is visible.
4. Tokens only: no new literal colours, sizes, radii, z-index or durations. A collision between two design rules is written into the design-system doc, saying which rule wins.
5. Do-not-regress on every view you changed: nothing covers the main controls or the content; touch targets >= 44 px; no overflow at 320 px; no layout jump; accessibility checks clean in every theme. Touch checks include scrolling over the panels you changed.
6. If you change the visual model (scroll/playhead, zoom, picker type, panel layout), update the shared smoke geometry helpers in the same PR.
7. New feedback chrome (animation, ring, cue, toast) ships at its smallest; say so in the report.
8. Commit the before/after images under docs/<milestone>/img/ and put them in the PR body.

Add to the final report: the IDs closed (with after-shot paths), the IDs not reproduced, proposed register changes, and anything only a real device can confirm.
```
