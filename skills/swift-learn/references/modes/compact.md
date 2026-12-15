# Mode: `compact` (Memory Hygiene, Path Verification & Generalization Audit)

Keep `~/.codex/swift-craft/<project-slug>/` sharp, live, and free of filename allowlists or sediment. Use alongside [project-memory.md](../shared/project-memory.md), [version-gates.md](../shared/version-gates.md), [distillation-rubric.md](../distillation-rubric.md), and [memory-templates.md](../../assets/memory-templates.md).

## 1. Read All Current Memory & Check Folder Hygiene

1. Open every existing file in `~/.codex/swift-craft/<project-slug>/` (`profile.md`, `taste-rules.md`, `exemplars.md`, `components-index.md`, `gotchas.md`).
2. Compact only the exact target. Leave migration of explicitly bound legacy folders to `$swift-learn rebuild`.

## 2. Verify Live Repository Paths (Read-Only)

Check every file path cited in `exemplars.md`, `components-index.md`, and `Anchor:` (or legacy `Эталон:`) lines across `taste-rules.md` and `gotchas.md`:

- **Live path exists:** keep as-is.
- **Moved or renamed:** locate the live path read-only by filename/type name and propose updating the reference.
- **Deleted:** mark for removal.

## 3. Detect Filename-Allowlist Smell & Legacy Format Noise

Audit every rule in `taste-rules.md` and `gotchas.md`:

- **Filename-allowlist smell:** flag any rule that names even one concrete filename or widget in its scope/trigger as a required match or still uses legacy `applies_to:` filename globs. Preserve genuine module exceptions. Generalize transferable cases into semantic `Scope` + `Boundary` + optional illustrative `Anchor:` via the 3rd-Widget Test ([distillation-rubric.md](../distillation-rubric.md)).
- **Legacy anti-pattern noise:** convert any multi-line negative Swift code blocks or redundant mandatory `❌ Вместо:` boilerplate into positive `Rule` + `Boundary` (keeping an optional 1-line `Pitfall:` only when non-obvious) with strictly positive Swift snippets obeying `ios_min` ([version-gates.md](../shared/version-gates.md)).

## 4. Merge Duplicates, Resolve Cross-Tag Conflicts & Revoke Stale Rules

- **Verify drift:** Compare the current module boundaries, SDK, active linter settings and two recent siblings with the evidence behind the rule. A moved anchor or an old date alone cannot invalidate a preference. Preserve both sides of a conflict until the user resolves it.
- **Replay misfires:** For a missed rule distinguish failed discovery, unmatched scope, conflicting precedence and ignored instructions. For false positives identify the valid counterexample. Before proposing a change, test one unseen positive example and one neighboring case where the rule must stay silent. Prefer narrowing a boundary over deleting useful guidance.
- **Merge overlapping rules** within and across tags while preserving `source: MR #...` provenance.
- **Resolve cross-tag contradictions** by sharpening `Scope` / `Boundary` or retiring the outdated entry.
- **Revoke sediment (`added: YYYY-MM`):** propose removing stale, unused, one-off, defensive-bloat, or linter-duplicated rules (check active `.swiftlint.yml` / `.swiftformat` / `.swift-format`) so every tag stays lean and high-signal. Never silently drop confirmed MR rules without listing them explicitly in the diff summary.

## 5. Escalate Chronically Violated Rules

If the user flags a rule that generated code still violates (or a rule has been patched repeatedly), apply the Escalation Ladder in [distillation-rubric.md](../distillation-rubric.md):

1. Tighten its positive Swift snippet and `Boundary`.
2. Bind a live Golden Exemplar path in `exemplars.md` and `Anchor:`.
3. For mechanical/syntactic rules, show a ready-to-paste `.swiftlint.yml` `custom_rules` snippet in chat (**never edit `.swiftlint.yml` in the work repo**) and propose removing the prose duplicate once adopted.

## 6. Russian Diff Summary & Confirmed Write

1. Present a concise **Russian** summary:
   - before → after rule counts per tag;
   - repaired or removed dead paths;
   - generalized filename-allowlist / legacy rules (`Было → Стало`);
   - merged and revoked entries (with 1-line reason each);
   - causes of missed rules, examples the change accepts and excludes, and unresolved choices. Number each proposed edit separately.
2. Stop and wait for explicit approval (`да / правки / отмена`).
3. Write **only** approved updates inside `~/.codex/swift-craft/<project-slug>/`, verifying no confirmed MR insight was dropped accidentally. Never touch the work repository.

## Done When

- Every referenced repo path is verified, filename-allowlist smells and legacy bad-code snippets are flagged for generalization, and only explicitly confirmed updates were written outside the work repo.
