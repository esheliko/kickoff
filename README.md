# kickoff

Templates for new projects. Tell a Claude session: **"create a kickoff project that does <purpose>"** and it creates the repo, backing services, secrets, first issues and first commit, then starts working.

## Templates
| Folder | What you get |
|---|---|
| `templates/web-app` | Next.js 16 + Supabase + Vercel, with Deploy Manager, smoke tests and the work model. |
| `templates/cross-platform-app` | One codebase for web (PWA), desktop and mobile: Rust engine compiled to WebAssembly and native, React UI, Tauri 2 shells, static Vercel deploy, tag-based native releases, and the work model. No backend. |

Every template also gets `kit/core`: standing rules, reply tags, hooks, `process/rules.json`, CI-status scripts, the process skill, and the agent-role playbooks: `/lead` (milestone lead) with `process/worker-brief.md` for its workers, `/polish` (UI/UX polish rounds and owner UX fixes) with `process/polish-brief.md`, and the `docs/features/ux-decisions.md` register, plus the owner skills below.

## Owner skills

Seven skills in `kit/core/.claude/skills/` hold how the owner wants Claude to work, gathered from many sessions of real work. Every new project gets them, next to `/lead`, `/polish` and `/process`. To add them to an existing project, copy the seven folders into its `.claude/skills/`.

| Skill | Covers | Offers itself when |
|---|---|---|
| ask-the-owner | asking only when needed, in one answerable line with a pick and a default, and closing the ask | Claude needs a decision, approval, test or setup step from the owner |
| report-to-the-owner | one place to report, when to stay quiet, links in the message, plain human writing | Claude writes a result, status, build hand-off or summary |
| manage-the-work | finish lines, catching stalls, how far to go alone, model choice, time boxes | Claude coordinates threads or workers, or runs long work while the owner is away |
| verify-before-done | checking on the build the owner will use, treating others' "fixed" as a claim | Claude is about to say done, fixed, live or ready, or hand over a build |
| user-simulation | simulated people from first-timers to picky pros, findings checked in code, the quality bar | UI or UX work, a polish pass, a release to real users |
| guardrails | free-tier budgets (CI, deploys, server CPU), what always waits for a yes | a step could cost money, use quota, delete, touch private data or publish |
| learning-loop | turning misses into rule changes, and repeated lessons into checks | the owner corrects Claude or reports a miss |

**How they behave.** Each skill is a suggestion. When one fits, Claude offers it in one line (the skill, why, what it adds) and waits for a yes. Naming a skill, or saying "use the skills", is the yes. When three or more fit, Claude offers them together and one yes covers the set. With nobody there to answer, Claude uses a skill only if the request already said yes, and otherwise names it in its next report. When they clash, the owner's request comes first, then the project's rules, then the skills. The "Always waits for a yes" list in guardrails holds either way.

**Getting the most from them.**
- Say the finish line and the limits in one message: what done looks like, by when, and what must not happen. Then go away.
- Start big work with "use the skills". That skips the offers.
- Answer a bundled offer in one word: "yes", or "yes, not user-simulation".
- Give them a test account, sample data and access to the build you will use. Without these, checks fall back to code reading and your device checklist grows.
- When something is wrong, say it once in plain words. learning-loop turns it into a rule or a check.
- Merges, money, deletes and anything public stay with you unless you hand them over in the request.
- Review at the end: ask for one report, not updates along the way.

Keep the skills stack-neutral and their descriptions short (descriptions load in every session); `npm test` checks both.

## Seeds
A seed is project-specific starter content layered on a template (docs, roadmap, extra modules). `seeds/overcut` turns `cross-platform-app` into Overcut, a free cross-platform video editor: product docs, roadmap, architecture, implementation plan, ADRs, engine crate skeleton and an empty responsive editor shell. Run the workflow with `template=cross-platform-app`, `seed=overcut`.

Add a template or seed by following CLAUDE.md. Local check: `node tools/instantiate-local.mjs <template> <out-dir> [--seed <name>]`.

## One-time setup: the secrets
Add these in **this repo: Settings > Secrets and variables > Actions > New repository secret**.

| Secret | How to get it |
|---|---|
| `KIT_GH_TOKEN` | github.com > your avatar > Settings > Developer settings > Personal access tokens > **Tokens (classic)** > Generate new token (classic). Name `kickoff`, expiration 1 year, tick **repo** and **workflow**: without `workflow` the first push (it contains `.github/workflows`) is rejected; for a fine-grained token grant Administration, Contents, Workflows, Secrets and Issues: read and write (and **admin:org** only if you create projects in an organization). Copy the `ghp_...` value. |
| `VERCEL_TOKEN` | vercel.com > your avatar > **Account Settings > Tokens** > Create. Name `kickoff`, scope = your team, expiration 1 year. Copy it. |
| `VERCEL_TEAM_ID` | vercel.com > switch to your team > **Settings > General**: "Team ID" (`team_...`). |
| `SUPABASE_ACCESS_TOKEN` | supabase.com/dashboard/account/tokens > **Generate new token**, name `kickoff`. Copy it (shown once). |
| `SUPABASE_ORG_ID` | supabase.com/dashboard > your organization > **Settings > General**: "Organization slug" (a short id like `abcdefghijkl`). |
| `KIT_OWNER_EMAIL` | The email you want invited as the user of every new project. |

`cross-platform-app` needs only `KIT_GH_TOKEN`, `VERCEL_TOKEN` and `VERCEL_TEAM_ID` (no Supabase).

Each new project's Vercel project is connected to its GitHub repo, so the Vercel GitHub app must be installed for the account that owns the repos. Branch protection on `main` is applied by the run, and the run fails if it cannot be (private repos on a free GitHub plan do not support it: use `visibility=public` or a paid plan).

Free-plan note: Supabase free allows 2 active projects; Vercel Hobby limits deployments (the Deploy Manager already paces them).
