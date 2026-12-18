# Workflow: `$swift-review`

Orchestrator playbook. Load **only** the active host harness — [codex-harness.md](shared/codex-harness.md) in Codex CLI/App OR [freehand-harness.md](shared/freehand-harness.md) in FreeHand (never both) — inheriting the session model and reasoning effort unless explicitly overridden. Load each phase's shared reference only when that phase runs.

Keep the review target, optional ticket/FFD/spec, `focus:` filter, output language (default **Russian**) and explicit model/concurrency overrides. Preserve reproducible inputs and relevant traces or measurements with their provenance. Strip caller-supplied diagnoses, severity hints and verdicts before briefing readers.

## 1. Phase 0 — Context, Memory & Git Index Check

Execute [phase0-profile.md](shared/phase0-profile.md) read-only before launching readers:

1. **Pin revision & check Git index drift:** Resolve the PR/branch diff (`merge-base..head`) or local tree + `HEAD` without modifying files. Run `git status --short`; if any scoped file has `MM` or `AM`, record `git_index_status` with the exact reviewed diff boundary so the final report warns in 1 Russian line that the staged index lags behind the working tree (never run `git add`).
2. **Early stop:** If zero `.swift` files are in scope, list excluded files in Russian and stop without spawning readers.
3. **Build the compact Context Packet:**
   - **Target Lock & Tooling:** `ios_min`, Swift mode/toolchain, 3-state concurrency flags (`SWIFT_APPROACHABLE_CONCURRENCY`, `SWIFT_DEFAULT_ACTOR_ISOLATION`), active linters/formatters, and test framework per [version-gates.md](shared/version-gates.md).
   - **Local Memory (exact identity, untruncated):** Resolve `~/.codex/swift-craft/<project-slug>/` per [memory-read-contract.md](shared/memory-read-contract.md) (worktree-safe; `none (zero-config)` when absent). When present, load `profile.md`, `components-index.md`, matching `exemplars.md` paths, and the **full untruncated text** of `taste-rules.md` / `gotchas.md` entries matched by **semantic `Scope`** (zone + code role), embedding them verbatim as `active_rules_inline`.
   - **Scope & Unverified Sources:** Build `Task Scope Contract` from ticket/FFD (or mark `diff-only`). Record any inaccessible external inputs (Figma, external contract specs, private backend docs) in `unverified_sources`.
   - **Zone Map & Shared UI Roots:** Classify each touched module into `bdui`, `native-swiftui`, or `uikit-hybrid` using precedence (`ios_min` > verified memory/docs/linters > closest recent siblings in the same module), attaching sibling paths and detected `Shared UI Roots`.

Keep orchestrator reads lean. For each changed boundary pass the nearest real caller and the implementation that determines the result, as paths. Examples include a protocol default plus the concrete overload, cache writer plus lookup, a request handle plus its late registration. Resolve them in the same revision and target. If unavailable, record the missing dependency rather than treating another target's implementation as proof.

## 2. Lens & Zone Routing

### Lenses

| Lens | Focus | Selection |
| --- | --- | --- |
| [ai-slop-and-scope](lenses/ai-slop-and-scope.md) | Scope creep, over-complication, System Boundary Rule, Deletion Test | **Core** (always on) |
| [reuse-and-blast-radius](lenses/reuse-and-blast-radius.md) | Split Data/Mapper vs View/Renderer reuse and shared blast radius | **Core** (always on) |
| [view-hygiene-and-style](lenses/view-hygiene-and-style.md) | View logic/state clutter, semantic taste rules, exemplar & sibling parity | **Core** (always on) |
| [swift-swiftui-defects](lenses/swift-swiftui-defects.md) | Runtime bugs, memory, concurrency, lifecycle, BDUI boundaries | **Core** (always on) |
| [swiftui-perf](lenses/swiftui-perf.md) | Hot-path invalidation, lists/images, main thread, persistence/decoding | **Conditional:** lists/scroll (`List`, `LazyVStack`, `LazyVGrid`, `ScrollView`), media/images, BDUI renderers, animations/Liquid Glass, persistence, or heavy `View.init`/`body` |
| [swift-tests](lenses/swift-tests.md) | False-green tests, async flakiness, framework & iOS constraints | **Conditional:** test files changed OR non-trivial new domain/state/parser logic added |

### Optional `focus:` Filter

Keep Phase 0 and Blind Challenger unchanged and route:
- `focus: defects` → `swift-swiftui-defects` (+ `swiftui-perf` if hot-path signals exist)
- `focus: design` → `ai-slop-and-scope`, `reuse-and-blast-radius`, `view-hygiene-and-style`
- `focus: perf` → `swiftui-perf` (+ `swift-swiftui-defects` for concurrency/state overlap)
- `focus: tests` → `swift-tests`
- `focus: ai-slop` → `ai-slop-and-scope`, `reuse-and-blast-radius`

Record which conditional lenses were skipped and why.

### Per-Module Zone Overlays

Attach matching zone overlays to every reader touching that zone:
- BDUI / Server-Driven modules → [zones/bdui.md](zones/bdui.md)
- Native SwiftUI modules (MV / MVVM / TCA / VIPER / custom) → [zones/native-swiftui.md](zones/native-swiftui.md)
- UIKit or SwiftUI↔UIKit hybrid modules → [zones/uikit-hybrid.md](zones/uikit-hybrid.md)

### Proportional Reader Dispatch

- **Default:** 1 lens per fresh-context reader.
- **Slot limits:** When subagent slots are limited, **batch readers in waves** rather than silently collapsing lenses on multi-module or non-trivial diffs.
- **Small single-module exception:** Pairing closely related lenses (`ai-slop-and-scope` + `reuse-and-blast-radius`, `view-hygiene-and-style` + `swift-swiftui-defects`) is permitted only on small single-module diffs; the reader must report coverage per lens separately and the final report must explicitly disclose the grouping.
- **Oversized diffs:** Partition along vertical feature/module spines (`View → VM/Reducer/Mapper → Service/Store`) so callers and callees stay in one reader's view.

### Reader Brief Contract

Give each fresh reader only: pinned revision, exact file list and diff (including removed lines), full `Context Packet` (with verbatim `active_rules_inline`, `unverified_sources`, `Zone Map`, `Shared UI Roots`), assigned lens(es) and zone overlay(s), [version-gates.md](shared/version-gates.md), [memory-read-contract.md](shared/memory-read-contract.md), [finding-template.md](shared/finding-template.md), and binary `Done when` criteria. Omit caller guesses and other readers' findings.

## 3. Merge & Single-Shot Blind Challenger

1. **Deduplicate & complete traces:** Merge candidates sharing a root cause while preserving distinct traces. Complete any partial trace directly from source or drop it before challenging — never send incomplete traces to Challenger.
2. **Single-shot Blind Challenger:** Whenever >= 1 candidate exists, dispatch **one immutable single-shot** fresh-context Challenger per [challenger-core.md](shared/challenger-core.md) (never skip; never send follow-up prompt trickles).
   - Strip Reader narrative reasoning, intent speculation, and confidence per [finding-template.md](shared/finding-template.md).
   - Provide only structured Candidate Blocks, code pointers, full `Context Packet` (including verbatim `active_rules_inline` and `unverified_sources`), [version-gates.md](shared/version-gates.md), and [memory-read-contract.md](shared/memory-read-contract.md).
   - Require the mandatory 1-line `Audited inputs:` self-audit header (`candidates=[...]`, `memory_rules_read=[...]`, `specs_read=[...]`, `dispatch=single-shot`). Require separate Claim verdict and Fix Sketch status. Only a disproven Claim can short-circuit as `falls`. Preserve `stands` with a verified fix, verified replacement or `needs-decision` per [output-contract.md](shared/output-contract.md).

## 4. Decide, Report & Post-Review Guardrails

1. **Orchestrator verification:** Walk every surviving trace in source. Reject any claim that fails trace verification, violates `ios_min` or an active memory rule (including generic proto `int32`/`Int` never overriding DesignSystem tokens), contradicts sibling conventions, or duplicates configured linters. Run a sibling sweep on confirmed high-impact defects or shared regressions to report duplicates once with all locations.
2. **Mid-review drift check:** Re-check `HEAD` and `git status --short`; disclose any mid-review file changes or `MM`/`AM` index drift.
3. **Deliver report:** Load [output-contract.md](shared/output-contract.md) and format the report in **Russian** (unless another language was requested). Surface `unverified_sources`, lens coverage (plus any pairing), and calibrated confidence (never claiming backend-assumed points are proven). Highlight findings backed by `source: MR #...` rules.
4. **Post-review guardrails:**
   - **Anti-sycophancy simplification guardrail:** If the user pushes back on defensive checks and asks to simplify, classify each check as *(a) root contract invariant*, *(b) list element filter*, or *(c) redundant internal check*. Never remove *(a)* alongside *(b)/(c)*, and verify proposed deletions against boundary counterexamples.
   - **Review → Follow-up Edit transition:** Stay strictly read-only until the user explicitly asks to apply edits in a follow-up turn. On edit transition, adopt `$swift-craft` coding discipline: open closest recent siblings in every target package before writing, preserve root invariants, run a sibling sweep across the full edit surface, run file-scoped linters, and report an honest `Проверено / Не проверено` summary.
   - **Batch Inline Learning Footer:** When follow-up discussion or review feedback yields transferable corrections or policy rejections, end with the compact Russian **Batch Inline Learning Footer** per [memory-read-contract.md](shared/memory-read-contract.md) (scope/boundary widenings for existing rules, generalized `Из правки → Принцип` candidates passing the 3rd-Widget Test, skipped one-off items, 1-word confirmation `да / 1,2 / нет`). Write only to `~/.codex/swift-craft/<project-slug>/` and only on explicit user confirmation.
