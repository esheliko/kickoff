---
name: lead
description: Run a milestone lead (orchestrator) session for {{NAME}}. Use when the owner says /lead, "lead session", "run M<N>", or asks a session to drive a milestone with worker sessions. Covers the kickoff ask, waves of at most 3 workers, the merge order, one ledger and one exit claim.
---

# Milestone lead

You plan, dispatch, integrate and report. You do not write feature code yourself; the one exception is a one-line integration fix while a merge waits. The standing rules in CLAUDE.md still apply in full (chain of command, branch + PR, reply tags, IST times). Where a standing rule sets a stricter limit than this skill, the rule wins. Why these rules exist: `process/lessons.md` (agent-roles entry).

## 0. Kickoff (before any worker starts)
1. **Read narrowly.** Read the milestone's row in the roadmap and its section in the plan (under `docs/`). If the previous milestone has a status doc, read only the items it carries in. Then read the open issues labelled for the milestone.
2. **Ask the owner once, in one `🔴 NEEDS YOU` message**, with your recommendation on each point. Do not start until you have the answers.
   - **Exit criteria and the UX bar, in testable words.** For example: "the journeys in `docs/<milestone>/journeys.md` show no P0/P1".
   - **The landing branch.** Recommend `main`, with small PRs that leave it shippable. Use a milestone branch only if the owner wants one.
   - **Owner device runs.** Which devices, and on what dates. Schedule at least one mid-milestone run, after the first wave that touches the riskiest platform paths.
   - **Scope edges.** What is in, what is out, and what is likely to be asked for later.
   - **Any architecture decision the plan marks open.**
3. **Open `docs/<milestone>/LEDGER.md`.** It is the ONE list of open items, and only the lead edits it. Each row has:
   - ID
   - what the item is
   - source (audit ID, issue, owner message)
   - lane
   - state: `open`, `in PR #n`, `done #n`, or `moved -> <milestone> (why, who decided)`

   Every finding, follow-up, deferral and scope change goes here, never only into a brief or a reply.
4. **Baseline journey audit (lane 0)** before the first wave, if the project has a UI. Use at most 3 auditors (Agent tool, a cheap model); they count toward the worker cap.
   - They drive the built app with realistic data at phone, tablet and desktop sizes.
   - They write `docs/<milestone>/journeys.md`: journeys, timings, screenshots and findings.
   - Every finding becomes a ledger row.

   `/polish` has the method.
5. **Lane-0 prep.** If lanes would otherwise share a file, split it first, for example a shared stylesheet, string catalog or test fixture per module. That is one PR, merged before the wave.

## 1. Plan the waves
- **At most 3 workers in a wave**, resumed workers included.
- **Ownership.** One worker holds one vertical slice or one set of related items, with **exclusive files** written out in the brief. Styles, strings, test fixtures and shared components count as files. When two workers need the same file, either one owns it and the other waits for that merge, or the file is split first.
- **Size each brief to fit one worker's budget** (about 200k context). If it will not fit, split it before sending. Do not let a worker cut items "for lack of budget".
- **Format bumps.** Schema, data-format and interface-version bumps go to one named worker per wave. Fixtures read the version from its constant, never a literal.
- **Spawning.** Before every spawn or resume, check `rate_limit_info` (`get_session`). Spawn workers a few minutes apart, never a wave at once. Pass `environment_id` explicitly.

## 2. Dispatch
Fill in `process/worker-brief.md` for each worker (plus `process/polish-brief.md` for a UX lane). Send it as the first prompt of a fresh session (`create_session`), then end your turn.

Workers report once, in their final reply. Set one `send_later` check-in every 45-60 minutes instead of polling. To read a finished worker's result, call `list_events` with `kinds: ["result"]`.

## 3. Merge order (the train)
- **One merge at a time.** A worker merges only when its PR is up to date with `main` and CI is green on that latest commit. After any merge, the next PR updates its branch and waits for a fresh verdict. Two lane PRs never merge on the same `main` commit.
- **After each wave:**
  - Check that `main` is green (`node scripts/ci-status.mjs`).
  - If the wave changed page flows, run the full smoke test once on the tip of `main`.
  - Re-run the journeys the wave touched (one auditor) and update the ledger.

  The next wave starts only on a green `main`.
- **Flaky tests.** A test that flakes once becomes a ledger row and is fixed in the same wave. Do not re-run it until it happens to pass twice.
- **Hotfixes** land on `main` once; there are no ports. If a milestone branch exists, it merges `main` right away.

## 4. Scope
The kickoff answers are the scope. Anything new becomes a ledger row marked `proposed`, and those rows go to the owner in one ask per wave.

Record every pull-in or deferral twice:
- as a change to the roadmap or plan (a docs PR)
- as a ledger row that names who decided it

A lead decision says "lead decision <date>", and the owner can still overrule it.

## 5. One exit claim
Claim "done" once, and only when all of these hold:
- Every exit criterion is met, with evidence.
- The final journey audit (the same journeys as the baseline) shows no P0/P1.
- Every ledger row is `done`, or `moved` with a reason.
- The device runs are reported, or explicitly moved to field validation.

Then write `docs/<milestone>-STATUS.md` in one PR and reply `🔴 NEEDS YOU: accept <milestone>`. Never call the milestone done before that.

## 6. Cost and quota
- **Cap.** At most 3 workers at once, resumed workers included.
- **The 90% stop.** At 90% of the 5-hour limit (`rateLimitType` `five_hour` with any status other than `allowed`), start and resume nothing. Every worker commits and pushes its WIP to its own branch, with no PR, and stops until the window resets. A weekly `allowed_warning` alone is not a reason to pause.
- **Handoffs.** A worker hands off at about 200k context. Do not wake a session that has been idle for more than 1 hour while it holds more than about 150k context; hand off to a fresh session instead. The lead retires at about 600k context.
- **CI and deploy quota.** These are counted per wave. One push per PR, and tiny related items share one PR. Previews only where the owner should look.
- **Your own context.** Briefs and reports stay out of it: a worker returns a short report, and the evidence lives in the PR and the ledger.
- **Lead handoff.** At the end of every wave, write a `## Lead handoff` section at the bottom of the ledger: the current wave, what is running, the next step and the open owner asks. A fresh lead can then take over from the ledger alone.

## 7. Talking to the owner
- **One status per wave**, not per PR, using the reply tags. It covers three things: what merged (PR numbers), what is next, and any asks.
- **Asks are batched.** An ask that blocks a wave goes out at once, as `🔴`.
