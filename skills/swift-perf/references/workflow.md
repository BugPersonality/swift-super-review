# Workflow: `$swift-perf`

Orchestrator playbook. Load **only** the active host harness — [codex-harness.md](shared/codex-harness.md) in Codex CLI/App OR [freehand-harness.md](shared/freehand-harness.md) in FreeHand (never both) — inheriting the session model and reasoning effort unless explicitly overridden. Load each phase's shared reference only when that phase runs.

Keep the target scope, optional ticket/FFD/spec, output language (default **Russian**) and explicit model/concurrency overrides. Pass relevant workload details, profiles and measurements with their provenance. Strip caller-supplied diagnoses and severity hints before briefing readers.

## 1. Phase 0 — Context, Memory & Git Index Check

Execute [phase0-profile.md](shared/phase0-profile.md) read-only before launching readers:

1. **Pin revision & check Git index drift:** Resolve `merge-base..head` or local tree + `HEAD` without modifying files. Run `git status --short`; if any scoped file has `MM` or `AM`, record `git_index_status` with the exact reviewed diff boundary and emit a 1-line Russian warning in the final report (never run `git add`).
2. **Early stop:** If zero `.swift` files are in scope, list excluded files in Russian and stop.
3. **Build the compact Context Packet:**
   - **Target Lock & Concurrency Flags:** `ios_min`, Swift mode/toolchain, and 3-state flags (`explicit_on`, `explicit_off`, `unset_inherited`) for `SWIFT_APPROACHABLE_CONCURRENCY` (`SE-0461`) and `SWIFT_DEFAULT_ACTOR_ISOLATION` (`SE-0466`) per [version-gates.md](shared/version-gates.md).
   - **Local Memory (exact identity, untruncated):** Resolve `~/.codex/swift-craft/<project-slug>/` per [memory-read-contract.md](shared/memory-read-contract.md) (worktree-safe; `none (zero-config)` fallback when absent). Load `profile.md`, `components-index.md`, matching `exemplars.md`, and the **full untruncated text** of semantically matched `taste-rules.md` / `gotchas.md` rules verbatim as `active_rules_inline`.
   - **Runtime Stack, Zones & Unverified Sources:** Record persistence stack (`SwiftData`, `CoreData`, `GRDB`/`SQLite`, `Realm`), image caching libraries (`Nuke`, `Kingfisher`, `SDWebImage`, `URLCache`), module zones (`bdui`, `native-swiftui`, `uikit-hybrid`), `Task Scope Contract` (or `diff-only`), and any inaccessible external specs/metrics in `unverified_sources`.

Keep orchestrator reads lean; pass paths and the Context Packet to readers.

## 2. Lens Routing & Proportional Reader Dispatch

Activate every lens whose signals appear in the diff. Record skipped lenses and reasons in the report.

| Lens | Focus | Activate When |
| --- | --- | --- |
| [swiftui-invalidation](lenses/swiftui-invalidation.md) | `body` invalidation cascades, broad `ObservableObject`/`@Observable` fan-out, high-frequency `@Environment`, heavy `View.init`/`body`, `AnyView`, Liquid Glass overdraw `[iOS 26+]` | Any SwiftUI `View`, BDUI renderer, ViewModel/Store, animation, or timer |
| [scroll-lists-and-images](lenses/scroll-lists-and-images.md) | Row retention, layout feedback, image loading and decoding, heavy feed cells | `ScrollView`, `List`, `LazyVStack`/`LazyVGrid`, `UICollectionView`/`UITableView`, `UIImage`/`Image`/`AsyncImage` |
| [main-thread-and-concurrency](lenses/main-thread-and-concurrency.md) | `@MainActor` CPU/IO stalls, `SE-0461` `nonisolated async` without `@concurrent` `[Swift 6.2+]`, priority inversion, uncancelled task storms | `async`/`await`, `@MainActor`, `Task`, Combine, text/search input, networking/file I/O |
| [persistence-and-decoding](lenses/persistence-and-decoding.md) | `@ModelActor` main-actor trap, `save()` in loops, unbounded queries / N+1 faulting, GRDB batching, `@MainActor` BDUI/JSON decoding & double decode | `SwiftData`, `CoreData`, `GRDB`/`SQLite`, `JSONDecoder`, BDUI mappers, caches |

### Proportional Reader Dispatch

- **Default:** 1 lens per fresh-context reader.
- **Slot limits:** Batch readers in waves rather than silently collapsing lenses on multi-module or non-trivial diffs.
- **Small single-module exception:** Pairing (`swiftui-invalidation` + `scroll-lists-and-images`, `main-thread-and-concurrency` + `persistence-and-decoding`) is permitted only on small single-module diffs; report coverage per lens separately and disclose the grouping explicitly in the final report.

Give each fresh reader only: pinned revision, diff (including removed lines), full `Context Packet` (with verbatim `active_rules_inline` and `unverified_sources`), assigned lens(es), [version-gates.md](shared/version-gates.md), [memory-read-contract.md](shared/memory-read-contract.md), [finding-template.md](shared/finding-template.md), and binary `Done when` criteria requiring hot-path frequency/scale proof.

## 3. Merge & Single-Shot Blind Challenger (Amdahl + Hot-Path + Target Lock)

1. Deduplicate overlapping root causes while preserving distinct traces. Drop or complete partial traces directly from source before challenging.
2. For any non-empty candidate set, dispatch **one immutable single-shot** fresh-context Blind Challenger per [challenger-core.md](shared/challenger-core.md) (never trickle follow-up prompts), stripping Reader narrative reasoning and confidence per [finding-template.md](shared/finding-template.md).
3. Pass structured Candidate Blocks, file pointers, full `Context Packet` (including verbatim `active_rules_inline` and `unverified_sources`), [version-gates.md](shared/version-gates.md), and [memory-read-contract.md](shared/memory-read-contract.md).
4. Require the mandatory 1-line `Audited inputs:` self-audit header (`candidates=[...]`, `memory_rules_read=[...]`, `specs_read=[...]`, `dispatch=single-shot`). Require separate Claim verdict and Fix Sketch status. Only a disproven Claim can short-circuit as `falls`. Preserve `stands` with a verified fix, verified replacement or `needs-decision` per [output-contract.md](shared/output-contract.md). Verify hot-path scale against available profiles or traces. Route unmeasured assumptions to Section 4. Never run profiling or builds in review.

## 4. Decide, Report & Post-Review Guardrails

1. Walk surviving traces in source; re-check `HEAD` and `git status --short` for mid-review drift.
2. Load [output-contract.md](shared/output-contract.md) and format the report in **Russian** using the dedicated **`$swift-perf` adapted sections** (bottlenecks/freezes, SwiftUI invalidation/lists/media, persistence/decoding/allocations, needs Instruments/profiling). Surface `unverified_sources`, `git_index_status` (`MM`/`AM` warning), lens coverage, calibrated confidence, and concise Instruments verification hints (SwiftUI Update Groups / Cause & Effect Graph `[Xcode 26+]`, Time Profiler, Allocations) where helpful.
3. **Post-review guardrails:**
   - **Anti-sycophancy simplification guardrail:** Before removing defensive checks after user pushback, classify each check as *(a) root contract invariant*, *(b) list element filter*, or *(c) redundant internal check* — never delete *(a)* alongside *(b)/(c)*, and verify with boundary counterexamples.
   - **Review → Follow-up Edit transition:** Remain read-only until the user explicitly requests edits in a follow-up turn. On edit transition, switch to `$swift-craft` discipline (inspect closest siblings per target package, preserve root invariants, run sibling sweep across the edit surface, run file-scoped linters, report honest `Проверено / Не проверено`).
   - **Batch Inline Learning Footer:** When follow-up discussion reveals transferable policy corrections, end with the compact Russian **Batch Inline Learning Footer** per [memory-read-contract.md](shared/memory-read-contract.md) (writes only to `~/.codex/swift-craft/<project-slug>/` and only on user confirmation).
