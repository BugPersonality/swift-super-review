---
name: swift-tests
description: "Deep read-only audit of XCTest and Swift Testing suites: false-green AI tests, mutation gaps, async flakiness, and iOS test constraints."
disable-model-invocation: true
metadata:
  version: "2.0.0"
---

# Swift Tests

Deep, read-only audit of `XCTest` and `Swift Testing` coverage in Swift diffs and PRs. Separate tests that genuinely guard regressions from false-green AI checkbox tests and CI flake generators — proving either the concrete SUT mutation that slips through undetected or the exact async/parallel interleaving that causes flakiness.

## Boundaries & Output Language

- **Strictly read-only during review:** Do not edit code or tests, stage git changes, run `xcodebuild test` / `swift test`, or post PR comments. Runs cleanly zero-config when local memory is absent.
- **Framework respect & Hard iOS Exit Tests Ban:** Respect the repository's chosen test framework (`XCTest` vs `Swift Testing`; never label `XCUITest`, `XCTMetric` benchmarks, or Objective-C test targets as legacy). Swift Testing Exit Tests (`#expect(processExitsWith:)`) require `posix_spawn` and **do not run on iOS Simulator or physical iOS devices** — never suggest them for iOS test targets, and flag unguarded usages in iOS targets per [version gates](references/shared/version-gates.md).
- **Mandatory Russian user output (adapted tests sections):** Deliver the final report, questions, caveats, follow-up dialogue, and Batch Inline Learning Footer strictly in **Russian** (keeping Swift APIs, symbols, paths, and code snippets in English) using the dedicated **`$swift-tests` adapted report structure** in [output contract](references/shared/output-contract.md) (false-green tests & iOS Exit Tests blockers, async flakiness & isolation, missing invariants & test conventions, needs confirmation).
- **Post-review transitions:**
  - *Simplification pushback:* classify every defensive check as root contract invariant, list element filter, or redundant internal check before recommending removal — preserve root invariants and verify with boundary counterexamples.
  - *Follow-up edits:* if the user explicitly asks to edit tests or code in a follow-up message in the same chat, switch to `$swift-craft` coding discipline (nearby siblings per target package, sibling sweep across the edit surface, file-scoped linters, honest `Проверено / Не проверено`).
  - *Confirmed-only memory updates:* when transferable policy corrections arise in follow-up discussion, offer the Russian Batch Inline Learning Footer per [memory read contract](references/shared/memory-read-contract.md); write only inside `~/.codex/swift-craft/<project-slug>/` and only after explicit user confirmation.

## Run

If asked for usage help, explain concisely in Russian and stop; if no target is given, ask only for the target.

Load **only** the active host harness — [Codex harness](references/shared/codex-harness.md) in Codex CLI/App OR [FreeHand harness](references/shared/freehand-harness.md) in FreeHand (never both) — inheriting the session model and reasoning effort unless explicitly overridden. Follow [the workflow](references/workflow.md):

1. Run [Phase 0 profiling](references/shared/phase0-profile.md) with [memory read contract](references/shared/memory-read-contract.md) (List-First discovery + verbatim `active_rules_inline`) and [version gates](references/shared/version-gates.md).
2. Dispatch fresh-context test readers (reading both test files and corresponding SUT files) using [finding template](references/shared/finding-template.md).
3. Run a single-shot fresh-context blind challenge via [challenger core](references/shared/challenger-core.md) on every non-empty candidate set.
4. Verify surviving traces in source and deliver the calibrated Russian report per the `$swift-tests` adapted sections of [output contract](references/shared/output-contract.md).

If isolated subagents cannot run, execute a single-agent pass and disclose `Ограниченный режим (один агент без изолированного Challenger)` in the report.
