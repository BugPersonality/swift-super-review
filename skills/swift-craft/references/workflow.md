# Workflow: `$swift-craft`

Follow this 5-step pipeline strictly in order. Never write or edit application files before
Step 2 approval (unless the user explicitly requested `skip-gate` / «без гейта» — even then,
Steps 0, 1, 4, and 5 remain mandatory). Never create or modify config/memory files inside the
work repository.

References:
- [Phase 0 profiling](shared/phase0-profile.md)
- [Project memory contract](shared/project-memory.md)
- [Version gates & Hard iOS Target Lock](shared/version-gates.md)
- [Codex orchestration harness](shared/codex-harness.md)
- [Spec Gate template](spec-gate-template.md)
- [Pre-delivery Self-Check](self-check.md)

---

## Step 0 — Phase 0 & Local Memory Load (Read-Only)

1. **Run [Phase 0](shared/phase0-profile.md) read-only** to lock the execution constraints:
   - **`ios_min` (Hard Target Lock):** detect adaptively from whichever build manifests exist
     (`Package.swift`, `Project.swift`/`Tuist.swift`, `project.yml`, `*.xcodeproj`/`*.xcconfig`,
     `Podfile`/`*.podspec`, `BUILD`). Record the lowest `ios_min` governing the target module(s).
   - **Swift toolchain & concurrency flags:** record `swift_language_mode`,
     `SWIFT_STRICT_CONCURRENCY`, and the 3-state values (`explicit_on` | `explicit_off` |
     `unset_inherited`) of `SWIFT_APPROACHABLE_CONCURRENCY` and `SWIFT_DEFAULT_ACTOR_ISOLATION`.
   - **Linter/formatter configs:** detect `.swiftlint.yml`, `.swiftformat`, `.swift-format`,
     `.editorconfig` so generated code conforms cleanly on the first write.
   - **`shared_ui_roots`:** locate `DesignSystem`, `CoreUI`, `SharedUI`, `UIComponents`,
     `BDUI/Core`, `Extensions`, or equivalent shared directories.
   - **`Task Scope Contract`:** build `goal`, `in_scope`, and `out_of_scope` from the user prompt,
     attached FFD file, and/or a single read-only ticket fetch via the user's already-configured
     Codex MCP server (never mutate tickets or post comments).
2. **Load out-of-repo local memory (read-only):**
   - Resolve `<project-slug>` via [project memory](shared/project-memory.md) and inspect
     `~/.codex/swift-craft/<project-slug>/` if it exists:
     - `profile.md` — reuse cached target/zone map and `shared_ui_roots` (verify `ios_min` against
       manifests if target module is unlisted).
     - `exemplars.md` — note candidate Golden Exemplars for Step 1.
     - `taste-rules.md` — inspect **only the tag index/headers** here; do not dump unrelated tags
       into context.
     - `components-index.md` — catalog of ready shared components and helpers.
   - If `~/.codex/swift-craft/<project-slug>/` does not exist, run cleanly in zero-config mode
     using repo docs (`AGENTS.md`, `ARCHITECTURE.md`, optional `.super-review/profile.md`) and
     live sibling files.

---

## Step 1 — Read-Before-Write: Exemplar & Reuse Discovery (Read-Only)

Complete all three reads **before** designing any types, files, or signatures:

1. **Select active task tags:** pick only canonical tags from
   [project memory](shared/project-memory.md) that apply to this task (for example: `[dto]`,
   `[bdui-widget]`, `[swiftui-view]`, `[uikit-hybrid]`, `[architecture]`, `[reuse]`, `[scope]`,
   `[naming]`, `[tests]`).
2. **Open Golden Exemplar(s) (MANDATORY):**
   - If `exemplars.md` has matching entries whose paths still exist in the repo, **open and read
     at least 1 Golden Exemplar in full**.
   - If `exemplars.md` is absent or has no match for the target zone, **open and read 2–3 closest
     recent sibling `.swift` files** in the target module/directory.
   - Capture the concrete local skeleton: file layout, `// MARK:` ordering, DTO nesting style
     (e.g., `1 root Response + private extension` nested submodels), View vs ViewModel/Mapper/
     Reducer split, state ownership (`@StateObject`/`@ObservedObject` vs `@Observable` strictly
     within `ios_min`), DI, localization, and naming.
3. **Load tag-selective `taste-rules.md`:** read **only** the sections matching the task's
   selected tags (plus `[reuse]` and `[scope]` if present). Ignore unrelated tags.
4. **Reuse-first grep (MANDATORY before designing):**
   - Check `components-index.md` (if present) **and** grep `shared_ui_roots` (`DesignSystem`,
     `SharedUI`, `CoreUI`, `BDUI/Core`, `Extensions`, etc.) for every UI element, token, modifier,
     loader, empty/error state, formatter, or BDUI primitive needed by the task.
   - Open each candidate shared file to verify real initializers, style variants, and `ios_min`
     availability — never guess APIs from names alone.
   - **Shared blast-radius rule:** prefer composing or lightly wrapping an existing shared
     component inside the feature module over modifying shared files. Propose a shared-module edit
     in Step 2 only when explicitly required by the task or strictly unavoidable (include callsite
     count).

---

## Step 2 — Anti-Invention Spec Gate (10–15 Lines Before Any Edit)

Present a crisp Russian blueprint using [spec-gate-template.md](spec-gate-template.md)
(**target: 10–15 dense lines, zero fluff**):

- **Создаём / меняем:** exact relative file paths and 1-line responsibility each.
- **Общие компоненты / файлы, которые НЕ трогаем:** explicit list of `DesignSystem` / `SharedUI`
  / `BDUI/Core` / adjacent files kept untouched (or an explicit callout with callsite count if a
  shared edit is genuinely unavoidable).
- **Переиспользуем готовое:** exact paths and symbol names verified in Step 1.
- **Скелет типов и слоёв:** exact root types and layer responsibilities matching the opened
  exemplar (for example: `1 root <Name>Response + private extension` nested submodels; `View` =
  pure rendering with zero business logic or duplicate `@State`; state/logic/formatting in
  `ViewModel` / `Mapper`).
- **Эталон и правила:** exact opened Golden Exemplar / sibling path(s), active `taste-rules.md`
  tags, and locked `ios_min` / concurrency mode.
- **НЕ выдумываем (Out of Scope):** explicit anti-invention boundary (zero 1-impl protocols, zero
  pass-through wrappers, zero speculative flags/analytics/fallbacks outside `Task Scope Contract`,
  zero APIs above `ios_min`, zero drive-by refactors).

**STOP here and ask the user for approval in Russian.** Wait for confirmation («ок» / adjustments)
before creating or editing any file. If the user adjusts the plan, follow the revised Spec Gate.

*(If the user explicitly requested `skip-gate` / «без гейта», record the compact blueprint silently
for Step 4 verification and proceed directly to Step 3.)*

---

## Step 3 — Scoped Implementation

Implement strictly inside the approved Spec Gate:

1. **Follow the opened Golden Exemplar verbatim in structure:** mirror its file organization,
   `// MARK:` sections, DTO nesting (`1 root Response + private extension` when applicable),
   naming, localization, and View vs ViewModel/Mapper boundary.
2. **Apply every loaded `taste-rules.md` rule:** treat matched rules as hard style constraints
   unless a rule conflicts with `ios_min` Hard Target Lock (`ios_min` always takes precedence;
   note any conflict in Step 5).
3. **Obey Hard iOS Target Lock ([version gates](shared/version-gates.md)):**
   - Never emit runtime APIs above `ios_min` (e.g., on iOS 15–16, zero `@Observable`, `@Bindable`,
     `ScrollPosition`, `.onScrollGeometryChange`, Liquid Glass, `Task.immediate`, `Observations`,
     `@Animatable`, or iOS 27 APIs).
   - Obey detected `SWIFT_APPROACHABLE_CONCURRENCY` and `SWIFT_DEFAULT_ACTOR_ISOLATION` (do not
     add noisy redundant `@MainActor` when default isolation is `explicit_on(MainActor)`; offload
     heavy CPU/IO work appropriately).
   - Never emit Swift Testing Exit Tests (`#expect(processExitsWith:)`) in iOS test targets.
4. **Keep the diff clean and minimal:**
   - Pure `View`: no business/pricing/eligibility/routing math, no inline formatting/parsing, no
     mirrored/derived `@State` synced via `.onAppear`/`.onChange`.
   - Zero single-implementation protocols without a real test double or sibling module contract.
   - Zero drive-by edits: do not reformat, reorder, or rewrite unrelated lines or untouched files.
   - Respect active `.swiftlint.yml` / `.swiftformat` rules.
   - Never write to `~/.codex/swift-craft/` or create `.super-review/` files inside the work repo.

---

## Step 4 — Mandatory Pre-Delivery Self-Check

Before delivering the result to the user:

1. **Inspect your real diff (`git diff` + new files)** line-by-line against every gate in
   [self-check.md](self-check.md).
2. **Optional fresh read-only critic (recommended for `> ~150` changed LOC or multi-file /
   shared-touching edits):**
   - Following [the Codex harness](shared/codex-harness.md), spawn **1 fresh read-only Codex
     child** (inheriting the active session model and reasoning effort — **never hardcode a model
     or override effort**, omit `agent_type`).
   - Supply only: the exact diff and touched file paths, Phase 0 `Context Packet`, opened Golden
     Exemplar path(s), loaded `taste-rules.md` rules, [version gates](shared/version-gates.md),
     and [self-check.md](self-check.md).
   - Require concrete `file:line` proof for any violation across `ios_min` Target Lock,
     `taste-rules.md`, exemplar drift, AI slop / Deletion Test, reinvented components / shared
     blast radius, and View hygiene.
   - If subagents are unavailable, run [self-check.md](self-check.md) thoroughly yourself and do
     not claim an independent critique.
3. **Fix all verified catches** directly in code before handoff and re-verify `git diff` stays
   strictly within the approved Spec Gate.

---

## Step 5 — Handoff & Learning Prompt

Respond in concise **Russian** with:

1. **Изменённые и созданные файлы:** exact relative paths + 1-line summary each (plus explicit
   confirmation that protected shared files were not modified).
2. **Переиспользованные компоненты:** exact repo paths + symbols reused.
3. **Контекст и Self-Check:** locked `ios_min`, opened Golden Exemplar(s), applied
   `taste-rules.md` tags, and Self-Check status (mention any issues caught and fixed before
   handoff, and whether an isolated critic child ran).
4. **Обучение под ваш вкус (always include at the end):** remind the user concisely that if they
   tweak anything manually to better match their personal style before committing, they can run
   **`$swift-learn`** (before `git commit`) to save those patterns into
   `~/.codex/swift-craft/<project-slug>/` without touching the work repo.
