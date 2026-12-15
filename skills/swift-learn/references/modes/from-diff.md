# Mode: `from-diff` (Learn From Manual Post-AI Edits — Default)

Distill the user's manual post-AI cleanup into transferable rules, widened scopes, components, or exemplars. Use alongside [project-memory.md](../shared/project-memory.md), [version-gates.md](../shared/version-gates.md), [distillation-rubric.md](../distillation-rubric.md), and [memory-templates.md](../../assets/memory-templates.md).

## 1. Detect the Manual Post-AI Delta (Read-Only)

Locate what the user actually edited using the cleanest available source (in priority order):

1. **Working tree vs staged / WIP commit (`git diff -- '*.swift'`):** cleanest signal when AI output was staged (`git add`) or committed before the user refined it manually.
2. **Current session output vs current files on disk:** when an agent generated Swift files earlier in this conversation and the user then edited them directly on disk, compare the generated baseline against the current file contents (supplementing with `git diff HEAD -- <files>` when helpful).
3. **Explicit user range or paths** (e.g., `HEAD~1..HEAD`, commit SHA, or file list): run `git diff <range> -- '*.swift'`.
4. **No clear delta:** if the diff is empty or manual edits cannot be distinguished reliably, do not guess — ask briefly in Russian which commit or diff to analyze (or mention `bootstrap` / `note`).

## 2. Check Existing Memory First & Run the 3rd-Widget Test

Read existing `taste-rules.md`, `gotchas.md`, `components-index.md`, and `exemplars.md` in `~/.codex/swift-craft/<project-slug>/` before drafting anything, then run each meaningful hunk through [distillation-rubric.md](../distillation-rubric.md):

1. **Widen or clarify existing rules first:** if an existing rule already covered the edit's principle but failed to fire because its `Scope` was too narrow (e.g., named specific files) or its `Boundary` missed a loophole (e.g., generic proto `int32` bypassing DesignSystem spacing tokens), propose **updating that rule's `Scope` / `Boundary`** instead of adding a duplicate.
2. **Discard one-off task contracts & noise:** filter out single-ticket requirements, screen-specific copy/constants, typos, and formatting owned by `.swiftlint.yml` / `.swiftformat` / `.swift-format`.
3. **Generalize `Из правки → Принцип`:** lift remaining reusable decisions into abstract `Scope / Rule / Boundary / Anchor` rules that fire on a 3rd unseen widget or feature in another package with completely different filenames. Keep rules focused on the handful of highest-signal principles rather than fragmenting one decision into many micro-rules.
4. **Capture secondary wins:**
   - User replaced custom code with an existing module helper, mapper, formatter or shared control → verify its declaration and consumer. Propose a `components-index.md` addition or correction only if discovery was missing or stale (and a `[reuse]` rule if systemic, keeping shared Data/Mapper reuse distinct from shared View/Renderer reuse when relevant).
   - A manually refined file became a clean reference for its zone → propose its live path, role and repeatable pattern in `exemplars.md` when useful.

## 3. Cross-Tag Coherence, Target Lock & Incremental Patching

- Scan **all** tags in `taste-rules.md` and `gotchas.md` for contradictions; merge overlapping rules or clarify `Scope` / `Boundary` openly.
- Verify every optional Swift snippet is strictly positive-only and obeys `ios_min` ([version-gates.md](../shared/version-gates.md)).
- Apply incremental patches only — never overwrite `taste-rules.md` or `gotchas.md` from scratch or drop previously confirmed rules.

## 4. Russian Preview & Confirmed Patch

1. Present the proposal in **Russian** (Swift symbols, paths, and snippets in English):
   - Each candidate marked `+ новое`, `~ расширение Scope/Boundary`, `~ слияние`, or `↻ замена`, showing an explicit **`Из правки → Принцип`** line and the formatted rule block;
   - Any proposed entries for `components-index.md`, `exemplars.md`, or `gotchas.md`;
   - A concise line `Отброшено как разовое / вне памяти` listing filtered one-off task details so the filter stays transparent.
2. Stop and wait for explicit approval (`да / только #1 / правки / отмена`).
3. Patch **only** the approved items inside `~/.codex/swift-craft/<project-slug>/`. Never touch the work repository.

## Done When

- Existing memory was checked for `Scope`/`Boundary` widening before proposing any new rule.
- Every proposed rule passed the 3rd-Widget Test with a clear Russian `Из правки → Принцип` lift and discarded one-off items disclosed.
- Only explicitly confirmed incremental patches were written outside the work repository.
