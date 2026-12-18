# Workflow: `$swift-defects`

Orchestrator playbook. Load **only** the active host harness — [codex-harness.md](shared/codex-harness.md) in Codex CLI/App OR [freehand-harness.md](shared/freehand-harness.md) in FreeHand (never both) — inheriting the session model and reasoning effort unless explicitly overridden. Load each phase's shared reference only when that phase runs.

Preserve the target, ticket/FFD/spec, reproduction steps, diagnostics with sources, language override (default **Russian**) and explicit model/concurrency overrides. Strip suspected causes, severity guesses and verdicts before briefing readers.

## 1. Phase 0 — Context, Memory & Git Index Check

Execute [phase0-profile.md](shared/phase0-profile.md) read-only before launching readers:

1. **Pin revision & check Git index drift:** Resolve `merge-base..head` or local tree + `HEAD` without modifying files. Run `git status --short`; if any scoped file has `MM` or `AM`, record `git_index_status` with the exact reviewed diff boundary and emit a 1-line Russian warning in the final report (never run `git add`).
2. **Early stop:** If no `.swift` files (or Swift-affecting schemas/contracts) are in scope, list excluded files in Russian and stop.
3. **Build the compact Context Packet:**
   - **Target Lock & Concurrency Flags:** `ios_min`, Swift mode/toolchain, `SWIFT_STRICT_CONCURRENCY`, and 3-state flags (`explicit_on`, `explicit_off`, `unset_inherited`) for `SWIFT_APPROACHABLE_CONCURRENCY` (`SE-0461`) and `SWIFT_DEFAULT_ACTOR_ISOLATION` (`SE-0466`) per [version-gates.md](shared/version-gates.md).
   - **Local Memory (exact identity, untruncated):** Resolve `~/.codex/swift-craft/<project-slug>/` per [memory-read-contract.md](shared/memory-read-contract.md) (worktree-safe; `none (zero-config)` fallback when absent). Select matching `taste-rules.md` / `gotchas.md` entries by **semantic `Scope`** (zone + code role), read their **full untruncated text**, and embed verbatim as `active_rules_inline`.
   - **Scope, Zones & Unverified Sources:** Build `Task Scope Contract` (or `diff-only`), map touched modules (`bdui`, `native-swiftui`, `uikit-hybrid`, persistence stack) with nearby sibling paths and active linters, and record inaccessible specs/Figma/backend docs in `unverified_sources`.

Keep orchestrator reads lean; pass paths and the Context Packet to readers.

## 2. Lens Routing & Proportional Reader Dispatch

Activate every lens whose signals appear in the diff. Record skipped lenses and reasons in the report.

| Lens | Focus | Activate When |
| --- | --- | --- |
| [state-and-lifecycle](lenses/state-and-lifecycle.md) | SwiftUI lifecycle, structural identity, `.task`, navigation, `@Environment`, version-gated iOS 17–27 bugs | Any SwiftUI `View`, ViewModel/Store, navigation, or lifecycle modifier |
| [concurrency-and-memory](lenses/concurrency-and-memory.md) | `Task`/Combine retain cycles, actor reentrancy TOCTOU, `CancellationError`, `@unchecked Sendable`, `@MainActor`, `SE-0461`/`@concurrent` | `async`/`await`, `Task`, `actor`, `@MainActor`, Combine, `DispatchQueue`, closures |
| [bdui-and-data-boundaries](lenses/bdui-and-data-boundaries.md) | BDUI root invariants vs `@LossyArray` list elements vs `UNKNOWN` states, external force unwraps/OOB, `NaN`/dates, persistence thread confinement | BDUI modules, `Codable`/DTO/mappers, API/deep-link parsing, SwiftData/CoreData/GRDB |
| [uikit-hybrid-safety](lenses/uikit-hybrid-safety.md) | `UIViewRepresentable`/`Coordinator` cycles & `updateUIView` loops, `dismantleUIView`, `UIHostingController` containment/reuse, UIKit delegates, scene lifecycle and SDK | `import UIKit`, `UIViewController`, `UIView`, `UIHostingController`, `UIViewRepresentable` |

### Proportional Reader Dispatch

- **Default:** 1 lens per fresh-context reader.
- **Slot limits:** Batch readers in waves rather than silently collapsing lenses on multi-module or non-trivial diffs.
- **Small single-module exception:** Pairing (`state-and-lifecycle` + `uikit-hybrid-safety`, `concurrency-and-memory` + `bdui-and-data-boundaries`) is permitted only on small single-module diffs; report coverage per lens separately and disclose the grouping explicitly in the final report.
- **Oversized diffs:** Partition along vertical call chains (`View → ViewModel/Mapper → Service/Store`) so callers and callees stay in one reader's sight.

Give each fresh reader only: pinned revision, diff (including removed lines), full `Context Packet` (with verbatim `active_rules_inline` and `unverified_sources`), assigned lens(es), [version-gates.md](shared/version-gates.md), [memory-read-contract.md](shared/memory-read-contract.md), [finding-template.md](shared/finding-template.md), and binary `Done when` criteria.

## 3. Merge & Single-Shot Blind Challenger

1. Deduplicate overlapping root causes while keeping distinct traces. Complete any partial trace from source or drop it before challenging.
2. For any non-empty candidate set, dispatch **one immutable single-shot** fresh-context Blind Challenger per [challenger-core.md](shared/challenger-core.md) (never trickle follow-up prompts), stripping Reader narrative reasoning and confidence per [finding-template.md](shared/finding-template.md).
3. Pass structured Candidate Blocks, file pointers, full `Context Packet` (including verbatim `active_rules_inline` and `unverified_sources`), [version-gates.md](shared/version-gates.md), and [memory-read-contract.md](shared/memory-read-contract.md).
4. Require the mandatory 1-line `Audited inputs:` self-audit header (`candidates=[...]`, `memory_rules_read=[...]`, `specs_read=[...]`, `dispatch=single-shot`). Require separate Claim verdict and Fix Sketch status. Only a disproven Claim can short-circuit as `falls`. Preserve `stands` with a verified fix, verified replacement or `needs-decision` per [output-contract.md](shared/output-contract.md).

## 4. Decide, Report & Post-Review Guardrails

1. Walk surviving traces directly in source; run a sibling sweep for confirmed defects to report duplicates once. Re-check `HEAD` and `git status --short` for mid-review drift.
2. Load [output-contract.md](shared/output-contract.md) and deliver the report in **Russian** (unless another language was requested), surfacing `unverified_sources`, `git_index_status` (`MM`/`AM` warning), lens coverage, and calibrated confidence.
3. **Post-review guardrails:**
   - **Anti-sycophancy simplification guardrail:** Before removing defensive checks after user pushback, classify each check as *(a) root contract invariant*, *(b) list element filter*, or *(c) redundant internal check* — never delete *(a)* alongside *(b)/(c)*, and test with boundary counterexamples.
   - **Review → Follow-up Edit transition:** Remain read-only until the user explicitly requests edits in a follow-up turn. On edit transition, switch to `$swift-craft` discipline (inspect closest siblings per target package, preserve root invariants, run sibling sweep across the edit surface, run file-scoped linters, report honest `Проверено / Не проверено`).
   - **Batch Inline Learning Footer:** When follow-up discussion reveals transferable policy corrections, end with the compact Russian **Batch Inline Learning Footer** per [memory-read-contract.md](shared/memory-read-contract.md) (writes only to `~/.codex/swift-craft/<project-slug>/` and only on user confirmation).
