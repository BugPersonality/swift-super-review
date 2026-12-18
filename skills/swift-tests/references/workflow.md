# Workflow: `$swift-tests`

Orchestrator playbook. Load **only** the active host harness — [codex-harness.md](shared/codex-harness.md) in Codex CLI/App OR [freehand-harness.md](shared/freehand-harness.md) in FreeHand (never both) — inheriting the session model and reasoning effort unless explicitly overridden. Load each phase's shared reference only when that phase runs.

Preserve the target, ticket/FFD/spec, reproducible inputs, test results with sources, language override (default **Russian**) and explicit model/concurrency overrides. Strip test-quality guesses and severity hints before briefing readers.

## 1. Phase 0 — Context, Memory & Git Index Check

Execute [phase0-profile.md](shared/phase0-profile.md) read-only before launching readers:

1. **Pin revision & check Git index drift:** Resolve `merge-base..head` or local tree + `HEAD` without modifying files. Run `git status --short`; if any scoped file has `MM` or `AM`, record `git_index_status` with the exact reviewed diff boundary and emit a 1-line Russian warning in the final report (never run `git add`).
2. **Early stop:** If the diff contains neither test files nor non-trivial changed Swift logic worth testing, list excluded files in Russian and stop.
3. **Build the compact Context Packet:**
   - **Target Lock & Test Target Platform:** `ios_min`, Swift/Xcode version, and test target platform (`iOS Simulator/Device` vs `macOS/Linux host package` — essential for the iOS Exit Tests ban) per [version-gates.md](shared/version-gates.md).
   - **Local Memory (exact identity, untruncated):** Resolve `~/.codex/swift-craft/<project-slug>/` per [memory-read-contract.md](shared/memory-read-contract.md) (worktree-safe; `none (zero-config)` fallback when absent). Load `profile.md`, matching `exemplars.md`, and the **full untruncated text** of semantically matched `taste-rules.md` / `gotchas.md` rules verbatim as `active_rules_inline`.
   - **Test Stack, Scope & Unverified Sources:** Detect the target's test framework and libraries (`XCTest`, `Swift Testing`, `XCUITest`, `swift-snapshot-testing`, `swift-clocks`) from manifests and nearby sibling tests, build `Task Scope Contract` (or `diff-only`), and record inaccessible specs/Figma/backend docs in `unverified_sources`.

Keep orchestrator reads lean; pass paths and the Context Packet to readers.

## 2. Lens Routing & Proportional Reader Dispatch

Activate every lens whose signals appear in the diff. Record skipped lenses and reasons in the report.

| Lens | Focus | Activate When |
| --- | --- | --- |
| [ai-checkbox-tests](lenses/ai-checkbox-tests.md) | Mock echo, tautological expected values, over-specified private-call mocks, hollow BDUI/error tests | Any added or modified test files |
| [assertion-and-mutation-strength](lenses/assertion-and-mutation-strength.md) | Mutation strength, silent-pass `guard`/`if case`/`do-catch`, overly broad assertions, uncovered high-value diff branches | Any test files OR non-trivial new/changed domain, state, or BDUI/decoding logic |
| [async-and-concurrency-flakiness](lenses/async-and-concurrency-flakiness.md) | `Task.sleep` timing races, ambient `Date`/`Locale`, parallel Swift Testing shared state, `confirmation` scope bug, blocking `wait(for:)` in `async` `XCTest`, leaked SUT tasks | Tests covering `async`/`await`, Combine, ViewModel/Actor, timers/network, or `@Suite` |
| [framework-and-ios-constraints](lenses/framework-and-ios-constraints.md) | `XCTest` vs `Swift Testing` respect, **hard iOS Exit Tests ban**, `XCUITest`/snapshot stability, no `ViewInspector` evangelism, `[Swift 6.4+]` XCTest interop | Always when test files exist or new tests are recommended |

### Proportional Reader Dispatch

- **Default:** 1 lens per fresh-context reader.
- **Slot limits:** Batch readers in waves rather than silently collapsing lenses on multi-module or non-trivial diffs.
- **Small single-module exception:** Pairing (`ai-checkbox-tests` + `assertion-and-mutation-strength`, `async-and-concurrency-flakiness` + `framework-and-ios-constraints`) is permitted only on small single-target diffs; report coverage per lens separately and disclose the grouping explicitly in the final report.
- **SUT pairing requirement:** Any reader auditing a test file must also open the corresponding production SUT file in the same revision to prove mock echo or mutation weakness.

Give each fresh reader only: pinned revision, diff (including removed lines), full `Context Packet` (with verbatim `active_rules_inline` and `unverified_sources`), assigned lens(es), [version-gates.md](shared/version-gates.md), [memory-read-contract.md](shared/memory-read-contract.md), [finding-template.md](shared/finding-template.md), and binary `Done when` criteria.

## 3. Merge & Single-Shot Blind Challenger

1. Deduplicate overlapping root causes while preserving distinct traces. Drop or complete partial traces directly from source before challenging.
2. For any non-empty candidate set, dispatch **one immutable single-shot** fresh-context Blind Challenger per [challenger-core.md](shared/challenger-core.md) (never trickle follow-up prompts), stripping Reader narrative reasoning and confidence per [finding-template.md](shared/finding-template.md).
3. Pass structured Candidate Blocks, test and SUT pointers, full `Context Packet` (including verbatim `active_rules_inline` and `unverified_sources`), [version-gates.md](shared/version-gates.md), and [memory-read-contract.md](shared/memory-read-contract.md).
4. Require the mandatory 1-line `Audited inputs:` self-audit header (`candidates=[...]`, `memory_rules_read=[...]`, `specs_read=[...]`, `dispatch=single-shot`). Require separate Claim verdict and Fix Sketch status. Only a disproven Claim can short-circuit as `falls`. Preserve `stands` with a verified fix, verified replacement or `needs-decision` per [output-contract.md](shared/output-contract.md). Reject incompatible iOS Exit Tests, forced framework migrations and unconfigured ViewInspector advice independently of any proven regression gap. Naming alone proves no gap.

## 4. Decide, Report & Post-Review Guardrails

1. Walk surviving traces across both test and SUT files; re-check `HEAD` and `git status --short` for mid-review drift.
2. Load [output-contract.md](shared/output-contract.md) and format the report in **Russian** using the dedicated **`$swift-tests` adapted sections** (false-green tests & iOS Exit Tests blockers, async flakiness & isolation, missing invariants & test conventions, needs confirmation). Surface `unverified_sources`, `git_index_status` (`MM`/`AM` warning), lens coverage, and calibrated confidence.
3. **Post-review guardrails:**
   - **Anti-sycophancy simplification guardrail:** Before removing defensive checks after user pushback, classify each check as *(a) root contract invariant*, *(b) list element filter*, or *(c) redundant internal check* — never delete *(a)* alongside *(b)/(c)*, and verify with boundary counterexamples.
   - **Review → Follow-up Edit transition:** Remain read-only until the user explicitly requests edits in a follow-up turn. On edit transition, switch to `$swift-craft` discipline (inspect closest siblings per target package, preserve root invariants, run sibling sweep across the edit surface, run file-scoped linters, report honest `Проверено / Не проверено`).
   - **Batch Inline Learning Footer:** When follow-up discussion reveals transferable policy corrections, end with the compact Russian **Batch Inline Learning Footer** per [memory-read-contract.md](shared/memory-read-contract.md) (writes only to `~/.codex/swift-craft/<project-slug>/` and only on user confirmation).
