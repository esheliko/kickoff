---
name: polish
description: Run UI/UX polish for {{NAME}}: either a polish round (a lead with audits and up to 3 lane workers) or a single owner-driven UX fix ("this looks wrong on my phone"). Use when the owner says /polish, "UX round", "polish" or "make the UI better", or sends a UX complaint or screenshot.
---

# UI/UX polish

Use this with the standing rules in CLAUDE.md, including the screenshot section. A round with workers also follows `/lead` for waves, the ledger, the merge order and quota. This skill adds what is specific to UX. Why these rules exist: `process/lessons.md` (agent-roles entry).

## Always (round or single fix)
1. **Read the decisions first.** Read `docs/features/ux-decisions.md` (choices the owner confirmed) and the project's design-system doc, if there is one (`docs/features/design-system.md`). Never reverse a register entry on your own. Propose the reversal to the owner in a batched `🔴`.
2. **Reproduce before changing.** Screenshot the owner's exact device class, viewport, theme, data and state, and put the owner's words next to the shot. If the view cannot be reproduced, say so and show the closest one.
3. **Three widths for every visual change.** Take before/after shots at phone (`--phone`, 390x844 touch), tablet (`--tablet`, 1024x768 touch) and desktop (`--desktop`, 1440x900) with `scripts/shot.mjs`. Never skip tablet: it is the size that regresses unnoticed.
4. **The after-shot answers the complaint in the owner's words**, not in your reading of the bug. Add a smoke assertion for that exact quality: a distance, same row, not covered, at least 44 px. "It renders" is not enough.
5. **Do-not-regress checks** on every view you change:
   - no toast or note covers the main controls or the content
   - touch targets are at least 44 px, measuring drag or handle zones too
   - no horizontal scroll at 320 px
   - nothing in the layout jumps while you interact
   - accessibility checks stay clean in every theme
6. **Tokens only.**
   - No new literal colour, size, radius, z-index or duration.
   - A size measured at runtime goes in a CSS variable, not a constant.
   - When two design rules collide (for example "nothing jumps" against "compact row"), write down which one wins in the design-system doc.
7. **Test with real touch, not only scripted taps.** Phone checks cover:
   - scrolling over every panel you touched
   - swiping over sliders
   - long press
   - pinch and drag

   Anything a headless browser cannot prove goes on the owner's device checklist. Never claim it as verified.
8. **New feedback starts small.** An animation, ring, cue, toast or sound that only an audit asked for ships at its smallest. The owner sees it in a screenshot before anything is stacked on it.
9. **Commit the evidence.** Put before/after images under `docs/<milestone>/img/` (or `docs/ux/img/` outside a milestone) and link them from the PR; scratchpad images get lost. Send the after-shots to the owner with `SendUserFile`.

## Single owner fix (no workers)
1. Reproduce it (rule 2).
2. Fix it.
3. Take the three-width before/after.
4. **If the result is your interpretation, ask before merging.** That covers a spacing, a size, a placement, or "feels better". Send the screenshot and ask `🔴 NEEDS YOU: OK to merge <one line>?`. You may merge on green without asking only when the owner dictated the exact result, or when it is a plain bug with no visual choice in it.
5. When the owner settles a choice, add a row to `ux-decisions.md` in the same PR.

## Polish round (lead)
1. **Brief.** Write `docs/<milestone>/ux-r<N>-brief.md` with:
   - the owner's ask, quoted, and the bar to meet
   - the design direction
   - personas and journeys
   - the lanes, each with its exclusive files
   - the pre-delivery checklist (the "Always" rules above)
2. **Audit.** Up to 3 auditors run the persona journeys on the built app with realistic data. They use a cheap model and count toward the worker cap. The personas are:
   - a desktop power user
   - a phone user with thumbs only, at 4x CPU throttle
   - a first-time user, plus tablet in portrait and landscape

   Every step is timed and screenshotted, with the same data each time.
3. **IDs.** Every finding gets a permanent ledger ID, `<milestone>-UX-<n>`, carried from the audit to the PR, the re-audit and the status doc. Never reuse an ID scheme such as PHONE-1 across rounds.
4. **Triage.** Rank findings P0-P3 and check each against the register. A finding that would reverse a register entry goes on the owner's ask list and is not fixed. A finding that adds feedback chrome follows rule 8.
5. **Owner asks.** Send them in one batch per round. Each ask has your recommendation, a deadline in IST and a default: "if there is no answer by <time>, the recommendation ships, marked `proposed` in the register". No ask may sit unanswered with no default at the exit.
6. **Smoke tests.** A lane that changes the visual model updates the shared smoke geometry helpers in the same PR, with no pixel literals. The visual model means the playhead or scroll model, zoom, picker type or panel layout. Stale specs are updated with a reason, never loosened.
7. **Integration pass.** After the lanes merge, take one screenshot set of the combined app at all three widths on the brief's views, and run the do-not-regress checks. Fix what the lanes broke together before re-auditing.
8. **Re-audit.** Run the same journeys with the same data as the baseline. A finding closes only with an after-shot and a test. Put the outcome in the brief as a before/after table.
9. **Report.** One message per round, with the desktop and phone after-shots (tablet on request), any open asks, and the register rows added.
