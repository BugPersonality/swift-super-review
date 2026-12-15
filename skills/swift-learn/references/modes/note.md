# Mode: `note` (Fast-Path Capture of an Explicit Preference)

Lightweight fast path for turning an explicit user instruction (`$swift-learn запомни ...`, `$swift-learn note ...`) into a clean semantic rule without loading unrelated modes. Use alongside [project-memory.md](../shared/project-memory.md), [version-gates.md](../shared/version-gates.md), [distillation-rubric.md](../distillation-rubric.md), and [memory-templates.md](../../assets/memory-templates.md).

## 1. Parse Preference & Pick Target

1. Extract the core preference or project trap from the user's message.
2. Route it to the right file in `~/.codex/swift-craft/<project-slug>/`:
   - Style or architectural convention → `taste-rules.md` under exactly one canonical tag (`[dto]`, `[bdui-widget]`, `[swiftui-view]`, `[uikit-hybrid]`, `[architecture]`, `[reuse]`, `[scope]`, `[naming]`, `[tests]`).
   - Non-inferable project trap → `gotchas.md`.
   - Existing reusable component → `components-index.md` (verify the live path in the repo).
   - Reference file → `exemplars.md` (verify the live path in the repo).
3. If the preference is purely mechanical formatting already covered by `.swiftlint.yml` / `.swiftformat` / `.swift-format`, briefly warn the user in Russian that a deterministic linter enforces it more reliably, while leaving the final decision to them.

## 2. Check Existing Memory & Cross-Tag Conflicts First

Check the destination before drafting. For a component or exemplar, verify its declaration or pattern in current source, inspect a local use if available, and update any existing entry for that symbol/path in place. Use its own [project memory format](../shared/project-memory.md), then go to §4. Do not turn a single example into a general rule.

For conventions and traps, read existing `taste-rules.md` and `gotchas.md` across **all** tags:

- If an existing rule already captures this principle with an overly narrow `Scope` or missing `Boundary`, propose **widening or updating that rule** instead of adding a duplicate.
- If the new preference conflicts with an existing rule in the same or another tag, surface the conflict explicitly and propose either replacing the old rule or separating their `Scope` / `Boundary`.

## 3. Format as an Abstract Semantic Rule

Format per [distillation-rubric.md](../distillation-rubric.md) and [memory-templates.md](../../assets/memory-templates.md):

- Required: semantic **`Scope`** (zone + code role, never a filename allowlist), positive **`Rule`** (+ engineering why), explicit **`Boundary`** (when not to apply / what overrides), and **`added: YYYY-MM`**.
- Optional: live illustrative **`Anchor:`** (from `exemplars.md` or the current diff), concise **positive-only** Swift snippet strictly obeying `ios_min` ([version-gates.md](../shared/version-gates.md), zero bad-code Swift blocks), and 1-line **`Pitfall:`** only if non-obvious.

## 4. Russian Preview & Confirmed Patch

1. Show the proposed entry with its target path (or merge/widening diff) in **Russian** (Swift symbols, paths, and snippets in English) and ask for confirmation (`да / правки / отмена`).
2. Only after explicit confirmation, apply a targeted incremental patch inside `~/.codex/swift-craft/<project-slug>/` without dropping existing confirmed rules or touching the work repository.

## Done When

- Existing memory was checked across all tags, the entry follows its destination format under `ios_min`, and only the confirmed incremental patch was written outside the work repo.
