# Stage 1: Zero-Code Plan & Hard Spec Gate (Read-Only)

Run Stage 1 in the orchestrator strictly **read-only**. Do not read `scaffold.md`, `implement.md`, or `verify.md` during this stage so downstream coding steps never rush planning.

References:
- [Phase 0 profiling](../shared/phase0-profile.md)
- [Memory read contract](../shared/memory-read-contract.md)
- [Version gates & Hard iOS Target Lock](../shared/version-gates.md)
- [Spec Gate template](../spec-gate-template.md)

## 1. Read-Only Discovery

1. **Build the Phase 0 Context Packet** via [phase0-profile.md](../shared/phase0-profile.md):
   - Lock `ios_min` (lowest deployment target governing the target module), `swift_language_mode`, `SWIFT_STRICT_CONCURRENCY`, and the 3-state values (`explicit_on` | `explicit_off` | `unset_inherited`) of `SWIFT_APPROACHABLE_CONCURRENCY` and `SWIFT_DEFAULT_ACTOR_ISOLATION`.
   - Record build system, linter/formatter configs and `auto_verify_tools`, `shared_ui_roots`, `dependency_roots`, and the `Task Scope Contract` (`goal`, `in_scope`, `out_of_scope` from prompt, FFD, or a single read-only ticket fetch via pre-configured MCP).
   - Record **`unverified_sources`** (inaccessible Figma or external spec links, unconfirmed backend payload schemas, or missing specs) and **`git_index_status`** via `git status --short` (note any `MM` or `AM` entries where the staged index lags behind the working tree).
2. **List-First Memory Discovery & Full Semantic Rule Loading** via [memory-read-contract.md](../shared/memory-read-contract.md):
   - Resolve `~/.codex/swift-craft/<project-slug>/` using List-First discovery (safe across `git worktree` checkouts and moved folders).
   - When present, load `profile.md`, `components-index.md`, and `exemplars.md`. Select matching rules from `taste-rules.md` and `gotchas.md` by **semantic `Scope` (architectural zone + code role)**, then read the **full untruncated text** of every matched rule (never stop at headings or truncated snippets) and embed it verbatim as `active_rules_inline` in the `Context Packet`.
   - When absent, run cleanly in zero-config mode using repo docs (`AGENTS.md`, `ARCHITECTURE.md`, optional `.super-review/profile.md`) and live sibling files.
3. **Open Live Golden Exemplar(s):**
   - Open and read at least **1 live Golden Exemplar** from `exemplars.md` in full (or the closest recent sibling `.swift` files in the target package when `exemplars.md` has no match).
   - Capture the concrete local architecture: file layout, `// MARK:` ordering, concrete types and DTO nesting (`private extension`), state ownership within `ios_min`, DI/registrations, localization, and naming.
4. **Separate Reuse Compatibility Check (Data/Mapper vs Visual Renderer):**
   - Check `components-index.md` and search `shared_ui_roots` (`DesignSystem`, `SharedUI`, `CoreUI`, `BDUI/Core`, `Extensions`) for reusable primitives.
   - Audit **Data / Mapper / Model** components **separately** from **Visual Renderer / View** components. Reuse a shared BDUI mapper or sub-model even when the shared renderer introduces unwanted visuals; write a local mapper only when the server contract genuinely does not fit the shared model.
   - Open every candidate shared file in source to verify exact symbol names, initializers, style options, and `ios_min` availability — never guess APIs from names.

## 2. Zero-Code Plan

Formulate a **strictly zero-code** plan (zero Swift implementation blocks) covering two distinct areas:

1. **Architecture & Contracts:**
   - Exact files to create or edit and each file's single responsibility.
   - Protected shared files kept untouched (`blast_radius_watch`, or explicit justification with callsite count if a shared edit is strictly unavoidable).
   - Verified reused components split by **Data / Mapper / Model** vs **Visual Renderer / View / DesignSystem**.
   - Concrete types, DI/registrations, and layer boundaries matching the opened exemplar under [version-gates.md](../shared/version-gates.md) (`ios_min`).
2. **Logic, UI & Failure Degradation:**
   - User-visible UI states, interactions, and action/analytics firing order.
   - Failure and BDUI list degradation: separate per-item lossy tolerance (`@LossyArray` + `compactMap`, forward-compatible `UNKNOWN` extra enum states) from widget-level required root invariants (hide the widget only when a required root field is missing or zero valid items remain).
   - Explicit assumptions, branching decisions, and `unverified_sources`.

## 3. Automatic Topology Selection

Declare the topology in the Spec Gate with a brief reason (the user may override with `staged` or `direct`):

- **`Staged`** (`Plan → Fresh Scaffold → Gate 2 → Fresh Implement → Gate 3 → Fresh Read-Only Review`): automatically select for **any new feature, screen, or widget from scratch** or **any new multi-layer / multi-file surface** (for example `DTO → Mapper → ViewModel/State → View + Registry`). A new feature or widget from scratch must never skip directly to one-shot coding.
- **`Direct`** (`Plan → 1 Fresh Implementer → Gate 3 → Fresh Read-Only Review`): select for bugfixes, localized logic/UI edits inside existing types, and post-feedback **Rework**.

## 4. Hard Spec Gate Lock

Render the Russian blueprint using [spec-gate-template.md](../spec-gate-template.md), **stop**, and wait for explicit user approval («ок» or adjustments) before loading Stage 2/3 or modifying any file.

*(If the user explicitly passed `skip-gate` / «без гейта», record the zero-code blueprint silently for Gate 2/3 and Stage 4 checks and proceed directly to the selected topology.)*

## Done When

- `Context Packet` locks `ios_min`, concurrency flags, `active_rules_inline` (full untruncated matched rules), `unverified_sources`, `git_index_status`, and verified exemplar/reuse paths.
- Zero-code Russian Spec Gate covers Architecture & Contracts, Logic/UI/Degradation, and `Staged` vs `Direct` topology, and has explicit user approval (or `skip-gate`).
- Zero repository or memory files have been modified.
