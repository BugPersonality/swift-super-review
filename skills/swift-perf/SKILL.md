---
name: swift-perf
description: "Deep read-only audit of hot-path SwiftUI and iOS performance: body invalidation, list/image memory, main-thread stalls, persistence, and BDUI decoding."
disable-model-invocation: true
metadata:
  version: "2.0.0"
---

# Swift Performance

Deep, read-only hot-path performance and memory audit for SwiftUI, UIKit, and BDUI changes. Target verifiable frame drops (60/120 Hz hitches), `View.body` invalidation cascades, unbounded memory growth (Jetsam OOM), `@MainActor` stalls, and slow persistence or BDUI decoding — never cargo-cult micro-optimizations on cold paths.

Every finding requires a hot-path Amdahl proof (frequency/scale + exact source lines + concrete cost), strict compliance with `ios_min` and Swift flags, and survival through a single-shot blind challenge.

## Boundaries & Output Language

- **Strictly read-only during review:** Do not edit repository files, stage git changes, run builds/Instruments, or post PR comments. Runs cleanly zero-config when local memory is absent.
- **Amdahl hot-path discipline:** Reject cold-path micro-optimizations, blanket `Equatable` on `View` structs, and `InlineArray`/`Span`/`~Copyable` churn in ordinary UI or networking code.
- **Hard Target Lock:** Enforce `ios_min`, Swift toolchain, and 3-state concurrency flags (`SE-0461`/`SE-0466`) in [version gates](references/shared/version-gates.md).
- **Mandatory Russian user output (adapted perf sections):** Deliver the final report, questions, caveats, follow-up dialogue, and Batch Inline Learning Footer strictly in **Russian** (keeping Swift APIs, symbols, paths, and code snippets in English) using the dedicated **`$swift-perf` adapted report structure** in [output contract](references/shared/output-contract.md) (bottlenecks/freezes, SwiftUI invalidation/lists/media, persistence/decoding/allocations, needs Instruments/profiling).
- **Post-review transitions:**
  - *Simplification pushback:* classify every defensive check as root contract invariant, list element filter, or redundant internal check before recommending removal — preserve root invariants and verify with boundary counterexamples.
  - *Follow-up edits:* if the user explicitly asks to apply fixes in a follow-up message in the same chat, switch to `$swift-craft` coding discipline (nearby siblings per target package, sibling sweep across the edit surface, file-scoped linters, honest `Проверено / Не проверено`).
  - *Confirmed-only memory updates:* when transferable policy corrections arise in follow-up discussion, offer the Russian Batch Inline Learning Footer per [memory read contract](references/shared/memory-read-contract.md); write only inside `~/.codex/swift-craft/<project-slug>/` and only after explicit user confirmation.

## Run

If asked for usage help, explain concisely in Russian and stop; if no target is given, ask only for the target.

Load **only** the active host harness — [Codex harness](references/shared/codex-harness.md) in Codex CLI/App OR [FreeHand harness](references/shared/freehand-harness.md) in FreeHand (never both) — inheriting the session model and reasoning effort unless explicitly overridden. Follow [the workflow](references/workflow.md):

1. Run [Phase 0 profiling](references/shared/phase0-profile.md) with [memory read contract](references/shared/memory-read-contract.md) (List-First discovery + verbatim `active_rules_inline`) and [version gates](references/shared/version-gates.md).
2. Dispatch fresh-context performance readers using [finding template](references/shared/finding-template.md).
3. Run a single-shot fresh-context blind challenge via [challenger core](references/shared/challenger-core.md) enforcing Amdahl hot-path proof, target lock, and two-sided memory checks.
4. Verify surviving traces in source and deliver the calibrated Russian report per the `$swift-perf` adapted sections of [output contract](references/shared/output-contract.md).

If isolated subagents cannot run, execute a single-agent pass and disclose `Ограниченный режим (один агент без изолированного Challenger)` in the report.
