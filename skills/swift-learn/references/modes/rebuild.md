# Mode: `rebuild` (Full Memory Migration & Holistic Rebuild)

Migrate legacy memory cleanly into the v2.0 abstract semantic format and rebuild `~/.codex/swift-craft/<project-slug>/` from both existing memory and live repo/commit evidence — without losing valid user or MR insights. Use alongside [project-memory.md](../shared/project-memory.md), [phase0-profile.md](../shared/phase0-profile.md), [version-gates.md](../shared/version-gates.md), [distillation-rubric.md](../distillation-rubric.md), and [memory-templates.md](../../assets/memory-templates.md).

## 1. Identify Authorized Memory

1. Resolve the exact target in [Phase 0 §0.3](../shared/phase0-profile.md).
2. For migration, ask the user to identify and bind one source under `~/.codex/swift-craft/` before opening it. Apply the same path safety checks. Exclude all other directories. Binding permits reading only. Keep the original unchanged.
3. Read **every existing memory file in full** (`profile.md`, `taste-rules.md`, `exemplars.md`, `components-index.md`, `gotchas.md`) so every valid preference and `source: MR #...` rule is accounted for before rebuilding.

## 2. Re-Research Author Commits & Live Repo (Strictly Read-Only)

1. **Refresh project profile facts:** re-verify build manifests, `ios_min`, Swift language/concurrency settings, architectural zones, `shared_ui_roots`, and active linters (`.swiftlint.yml`, `.swiftformat`, `.swift-format`, `.editorconfig`) via [phase0-profile.md](../shared/phase0-profile.md) and [version-gates.md](../shared/version-gates.md).
2. **Re-research the user's own git history (author-only guardrail):** resolve author via explicit `--author` argument or `git config user.email` / `git config user.name`, then inspect:
   ```bash
   git log --author="<author>" -n 25 --no-merges --stat -- '*.swift'
   ```
   Never mine colleagues' commits for personal style unless the user explicitly named a file as an exemplar.
3. **Verify live paths & discover new patterns:**
   - Check every path in existing `exemplars.md`, `components-index.md`, and `Anchor:` / legacy `Эталон:` lines against the live tree (remap moved/renamed files; drop deleted ones).
   - Sample fresh, representative Swift files from the user's recent commits across active zones and inspect `shared_ui_roots` for new golden exemplars, shared components, or recurring conventions missing from existing memory.

## 3. Audit & Strip Legacy Sediment

Audit every existing memory entry against the live repo, active linters, and [distillation-rubric.md](../distillation-rubric.md):

- **Strip duplicates & overlaps:** merge redundant entries across all tags while preserving `source: MR #...` provenance.
- **Strip dead paths:** remove deleted files or update verified moved paths.
- **Strip filename allowlists:** eliminate legacy `applies_to:` filename globs and rules requiring a particular filename or widget to match by lifting them through the 3rd-Widget Test into semantic `Scope` + `Boundary` + optional illustrative `Anchor:`.
- **Strip one-off ticket contracts & noise:** remove single-screen business requirements (e.g., a one-off required field for a single widget), generic repo summaries, linter-duplicated formatting, defensive-bloat rules, and mandatory legacy `❌ Вместо:` boilerplate or multi-line bad-code blocks.

## 4. Rewrite & Consolidate Into the 5 Backward-Compatible Files

Consolidate the rebuilt memory cleanly across the exact 5 backward-compatible filenames inside `~/.codex/swift-craft/<project-slug>/` (`profile.md`, `taste-rules.md`, `exemplars.md`, `components-index.md`, `gotchas.md`) following [memory-templates.md](../../assets/memory-templates.md):

- Keep all 9 canonical tags in `taste-rules.md` (`[dto]`, `[bdui-widget]`, `[swiftui-view]`, `[uikit-hybrid]`, `[architecture]`, `[reuse]`, `[scope]`, `[naming]`, `[tests]`).
- Format every rule in the semantic schema: **`Scope`** / **`Rule`** / **`Boundary`** / optional illustrative **`Anchor:`** / optional **positive-only** Swift snippet strictly obeying `ios_min` (zero negative or commented-out anti-pattern lines inside Swift blocks) / optional 1-line **`Pitfall:`** (only when non-obvious) / **`added: YYYY-MM`** / preserved **`source: MR #...`**.
- Close known loopholes explicitly in `Boundary` (e.g., generic proto `int32`/`Int` never overriding DesignSystem spacing/style tokens; shared Data/Mapper reuse evaluated separately from shared View/Renderer reuse).
- Preserve every valid user preference and MR review gate in generalized form that fires on unseen future widgets/modules.

## 5. Present Structured Russian Migration & Diff Report

Before writing anything, show a clear, scannable **Russian** migration & diff report broken into four explicit sections (name any explicitly bound migration source):

1. **Объединено и консолидировано:** merged duplicates, cross-tag consolidations, preserved `source: MR #...` entries, and any approved source and proposed destination.
2. **Обобщено (`Было → Стало` / `Из правки → Принцип`):** legacy filename allowlists (`applies_to:`), widget-specific rules, and `❌ Вместо:` noise lifted into semantic `Scope / Rule / Boundary / Anchor`.
3. **Добавлено из живых коммитов и кода:** updated `profile.md` facts, new live exemplars, newly indexed `shared_ui_roots` components, and recurring patterns found in recent author commits.
4. **Удалено (мёртвые пути, дубли, разовые контракты):** every removed dead path, one-off ticket contract, linter duplicate, or stale/noisy rule with a 1-line reason so nothing disappears silently.

Include the concise target preview for `~/.codex/swift-craft/<project-slug>/` and ask for explicit confirmation: **`да / правки / отмена`**.

## 6. Confirmed Zero-Footprint Write

Write **only** after explicit user approval (`да / правки / отмена`), strictly inside `~/.codex/swift-craft/<project-slug>/`. Never create, modify, or delete any file in the work repository.

## Done When

- Only authorized memory files were audited without silently dropping valid user or MR insights.
- Live author commits, `shared_ui_roots`, manifests, and referenced file paths were verified strictly read-only.
- Every rewritten rule uses the semantic `Scope / Rule / Boundary / Anchor` format, obeys `ios_min`, and contains zero negative Swift blocks.
- The 4-section Russian migration report was approved explicitly before any write inside `~/.codex/swift-craft/<project-slug>/`.
