---
name: swift-design
description: "Deep read-only audit of Swift architecture, AI over-engineering, component reuse, shared blast radius, and View/module boundaries."
disable-model-invocation: true
metadata:
  version: "2.0.0"
---

# Swift Design

Deep, read-only architecture and simplicity audit for heterogeneous Swift repositories combining BDUI, native SwiftUI (MV, MVVM, TCA, VIPER, Clean), and UIKit hybrid modules. Catch AI over-engineering (Deletion Test), reinvented mappers/tokens/components, unrequested shared blast radius, View boundary violations, and module-zone drift — calibrated strictly to each module's actual architecture, `ios_min`, and optional zero-footprint local memory (`~/.codex/swift-craft/<project-slug>/`).

## Boundaries & Output Language

- **Strictly read-only during review:** Do not edit repository files, stage git changes, run builds/tests, or post PR comments. Runs cleanly zero-config when local memory is absent.
- **Zero architectural evangelism:** Evaluate every touched directory against its own zone, active semantic memory rules, and closest recent siblings — never impose an alien architecture from another module.
- **Hard Target Lock:** Respect `ios_min`, Swift toolchain, and concurrency flags in [version gates](references/shared/version-gates.md).
- **Mandatory Russian user output:** Deliver the final report, questions, caveats, follow-up dialogue, and Batch Inline Learning Footer strictly in **Russian** (keeping Swift APIs, symbols, paths, and code snippets in English) unless the user requests another language, per [output contract](references/shared/output-contract.md).
- **Post-review transitions:**
  - *Simplification pushback:* classify every defensive check as root contract invariant, list element filter, or redundant internal check before recommending removal — preserve root invariants and verify with boundary counterexamples.
  - *Follow-up edits:* if the user explicitly asks to apply changes in a follow-up message in the same chat, switch to `$swift-craft` coding discipline (nearby siblings per target package, sibling sweep across the edit surface, file-scoped linters, honest `Проверено / Не проверено`).
  - *Confirmed-only memory updates:* when transferable policy corrections arise in follow-up discussion, offer the Russian Batch Inline Learning Footer per [memory read contract](references/shared/memory-read-contract.md); write only inside `~/.codex/swift-craft/<project-slug>/` and only after explicit user confirmation.

## Run

If asked for usage help, explain concisely in Russian and stop; if no target is given, ask only for the target.

Load **only** the active host harness — [Codex harness](references/shared/codex-harness.md) in Codex CLI/App OR [FreeHand harness](references/shared/freehand-harness.md) in FreeHand (never both) — inheriting the session model and reasoning effort unless explicitly overridden. Follow [the workflow](references/workflow.md):

1. Run [Phase 0 profiling](references/shared/phase0-profile.md) with [memory read contract](references/shared/memory-read-contract.md) (List-First discovery + verbatim `active_rules_inline`) and [version gates](references/shared/version-gates.md).
2. Dispatch fresh-context design readers using [finding template](references/shared/finding-template.md).
3. Run a single-shot fresh-context blind challenge via [challenger core](references/shared/challenger-core.md) on every non-empty candidate set.
4. Verify surviving traces in source and deliver the calibrated Russian report per [output contract](references/shared/output-contract.md).

If isolated subagents cannot run, execute a single-agent pass and disclose `Ограниченный режим (один агент без изолированного Challenger)` in the report.
