import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { baseVars, composeProject, expandVars, includeSnippets, listTemplates, readJson, KIT_ROOT } from '../lib/compose.mjs';
import { FILES, plan } from '../core/scripts/build-rules.mjs';

// The working-with-the-owner skill suite in kit/core/.claude/skills (see README, "Owner skills").
const OWNER_SKILLS = ['ask-the-owner', 'report-to-the-owner', 'manage-the-work', 'verify-before-done', 'user-simulation', 'guardrails', 'learning-loop'];

test('expandVars fills <<KEY>> everywhere and refuses a hole', () => {
  assert.deepEqual(expandVars({ a: ['x <<K>> y'], b: 1 }, { K: 'v' }), { a: ['x v y'], b: 1 });
  assert.throws(() => expandVars({ a: '<<MISSING>>' }, {}), /MISSING/);
});

test('includeSnippets replaces whole-line markers and refuses unknown snippets', () => {
  assert.equal(includeSnippets('a\n<!-- kit:include x -->\nb', { x: 'X\n' }), 'a\nX\nb');
  assert.throws(() => includeSnippets('<!-- kit:include nope -->', {}), /nope/);
});

test('kit/core rules carry no stack words: every template must supply them as ruleVars', () => {
  const raw = readFileSync(join(KIT_ROOT, 'kit/core/process/rules.json'), 'utf8');
  assert.doesNotMatch(raw, /vercel|supabase|next\.config|deploy-now/i);
  const used = new Set([...raw.matchAll(/<<([A-Z_]+)>>/g)].map((m) => m[1]));
  for (const t of listTemplates()) {
    const have = Object.keys(readJson(join(KIT_ROOT, 'templates', t, 'template.json')).ruleVars ?? {});
    assert.deepEqual([...used].filter((k) => !have.includes(k)), [], `template ${t} lacks ruleVars`);
  }
});

for (const template of listTemplates()) {
  test(`template ${template} composes into a consistent project`, () => {
    const out = join(mkdtempSync(join(tmpdir(), 'compose-')), 'p');
    const vars = baseVars({ name: 'Sample', slug: 'sample', repo: 'o/sample', purpose: 'A sample project for the kit.' });
    const res = composeProject({ template, out, vars: { ...vars, VERCEL_PROJECT_ID: 'p', VERCEL_TEAM_ID: 't' } });
    assert.deepEqual(res.leftover, [], 'every {{PLACEHOLDER}} is filled');
    for (const f of ['CLAUDE.md', 'process/rules.json', 'process/CHANGELOG.md', '.claude/settings.json', '.claude/hooks/session-start.sh', 'scripts/ci-status.mjs', 'scripts/bootstrap.mjs'.replace(/^/, '')]) {
      if (f === 'scripts/bootstrap.mjs') assert.ok(!existsSync(join(out, f)), 'kit-only bootstrap is removed');
      else assert.ok(existsSync(join(out, f)), `${f} exists`);
    }
    assert.ok(!existsSync(join(out, 'template.json')) && !existsSync(join(out, 'seed.json')));
    // the generated rule files are in sync with the rules (what `npm run lint` checks in the project)
    const cur = Object.fromEntries(['claude', 'session', 'prompt'].map((k) => [k, readFileSync(join(out, FILES[k]), 'utf8')]));
    assert.deepEqual(plan(readJson(join(out, FILES.rules)), cur).problems, []);
    assert.doesNotMatch(readFileSync(join(out, 'process/rules.json'), 'utf8'), /<<[A-Z_]+>>/);
    assert.ok(readdirSync(join(out, 'tests/unit')).includes('rules.test.ts'));
    // agent-role playbooks ship in every project, with the project's name filled in and the standing rule pointing at them
    for (const f of ['.claude/skills/lead/SKILL.md', '.claude/skills/polish/SKILL.md', 'process/worker-brief.md', 'process/polish-brief.md', 'docs/features/ux-decisions.md']) assert.ok(existsSync(join(out, f)), `${f} exists`);
    assert.match(readFileSync(join(out, '.claude/skills/lead/SKILL.md'), 'utf8'), /lead \(orchestrator\) session for Sample\./);
    // the working-with-the-owner skills ship in every project too
    for (const s of OWNER_SKILLS) assert.ok(existsSync(join(out, `.claude/skills/${s}/SKILL.md`)), `${s} skill exists`);
    const claude = readFileSync(join(out, 'CLAUDE.md'), 'utf8');
    for (const s of ['/lead', '/polish', 'process/worker-brief.md', 'docs/features/ux-decisions.md']) assert.ok(claude.includes(s), `CLAUDE.md names ${s}`);
  });
}

test('agent-role playbooks and owner skills carry no stack words (they ship to every template)', () => {
  for (const f of ['kit/core/.claude/skills/lead/SKILL.md', 'kit/core/.claude/skills/polish/SKILL.md', 'kit/core/process/worker-brief.md', 'kit/core/process/polish-brief.md', 'kit/core/docs/features/ux-decisions.md', ...OWNER_SKILLS.map((s) => `kit/core/.claude/skills/${s}/SKILL.md`)]) {
    assert.doesNotMatch(readFileSync(join(KIT_ROOT, f), 'utf8'), /vercel|supabase|next\.config|deploy-now|tauri|wasm|cargo|overcut/i, f);
  }
});

// Each owner skill is a suggestion that offers itself first; its description loads in every session, so keep it short.
test('owner skills have a short description and offer themselves before use', () => {
  for (const s of OWNER_SKILLS) {
    const text = readFileSync(join(KIT_ROOT, `kit/core/.claude/skills/${s}/SKILL.md`), 'utf8');
    const m = text.match(/^---\nname: ([^\n]+)\ndescription: ([^\n]+)\n---/);
    assert.ok(m, `${s} has name and description frontmatter`);
    assert.equal(m[1], s);
    assert.ok(m[2].length <= 240, `${s} description is ${m[2].length} chars, keep it at 240 or less`);
    assert.match(text, /^## Offer it first$/m, `${s} offers itself first`);
  }
});

test('a seed must belong to its template', () => {
  assert.throws(() => composeProject({ template: 'web-app', seed: 'no-such-seed', out: join(tmpdir(), 'x'), vars: {} }), /unknown seed/);
});

// GitHub fails a workflow that is not valid YAML instantly, with zero jobs and no message (a required check then never appears).
// `${{ }}` inside a one-line `{ }` mapping and an unquoted `: ` in a `run:` value both break the parse, so every workflow shipped to a project is parsed here.
test('every workflow file shipped by the kit is valid YAML with jobs', async () => {
  const { parse } = await import('yaml');
  const files = [];
  const walk = (d) => { for (const e of readdirSync(d, { withFileTypes: true })) { const p = join(d, e.name); if (e.isDirectory()) { if (e.name !== 'node_modules' && e.name !== '.git') walk(p); } else if (/[\\/]\.github[\\/]workflows[\\/][^\\/]+\.ya?ml$/.test(p)) files.push(p); } };
  walk(KIT_ROOT);
  assert.ok(files.length >= 5, 'found the workflow files');
  for (const f of files) {
    let doc;
    assert.doesNotThrow(() => { doc = parse(readFileSync(f, 'utf8')); }, `${f} must parse as YAML`);
    assert.ok(doc && typeof doc.jobs === 'object' && Object.keys(doc.jobs).length > 0, `${f} defines jobs`);
  }
});

// CI cost guards for the workflows a template ships (release workflows run on tags and are exempt).
test('template CI workflows cancel superseded PR runs, never main pushes, and only main writes the Rust cache', async () => {
  const { parse } = await import('yaml');
  for (const t of readdirSync(join(KIT_ROOT, 'templates'))) {
    const dir = join(KIT_ROOT, 'templates', t, '.github', 'workflows');
    if (!existsSync(dir)) continue;
    for (const f of readdirSync(dir).filter((n) => /\.ya?ml$/.test(n) && !/release/.test(n))) {
      const doc = parse(readFileSync(join(dir, f), 'utf8'));
      const on = doc.on ?? {};
      if (on.pull_request !== undefined && on.push !== undefined) {
        assert.ok(doc.concurrency, `${t}/${f} has a concurrency group`);
        assert.match(String(doc.concurrency['cancel-in-progress']), /event_name (!= 'push'|== 'pull_request')/, `${t}/${f} never cancels main pushes`);
      }
      for (const job of Object.values(doc.jobs)) for (const s of job.steps ?? []) {
        if (String(s.uses ?? '').startsWith('Swatinem/rust-cache')) assert.match(String(s.with?.['save-if'] ?? ''), /refs\/heads\/main/, `${t}/${f}: rust-cache save-if main`);
        // A docs-only skip must never apply to pushes: the deploy trusts a green `verify` on main.
        if (s.id === 'scope') assert.match(s.run, /pull_request/, `${t}/${f}: docs-only skip is for pull requests only`);
      }
      // An aggregating `verify` (the required check) must wait for every job that does not itself come after it, and run even when one failed.
      const v = doc.jobs.verify;
      if (v?.needs) {
        const needs = [v.needs].flat();
        assert.match(String(v.if ?? ''), /always\(\)/, `${t}/${f}: aggregating verify runs if: always()`);
        for (const [id, job] of Object.entries(doc.jobs)) if (id !== 'verify' && ![job.needs ?? []].flat().includes('verify')) assert.ok(needs.includes(id), `${t}/${f}: verify needs ${id}`);
      }
    }
  }
});
