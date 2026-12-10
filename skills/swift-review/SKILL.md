---
name: swift-review
description: "Unified read-only review of Swift, SwiftUI, UIKit, and BDUI diffs for defects, AI bloat, component reuse, and module style."
disable-model-invocation: true
metadata:
  version: "2.0.0"
---

# Swift Review

Unified, read-only Swift / SwiftUI / UIKit / BDUI code review calibrated to the repository's actual deployment target (`ios_min`), Swift concurrency flags, active linters, per-module architecture (`bdui`, `native-swiftui`, `uikit-hybrid`), and optional zero-footprint local memory (`~/.codex/swift-craft/<project-slug>/`).

Every reported finding must be falsifiable by source trace (exact file/line quotes, verified component or sibling paths, caller grep, or active memory rules) and survive an independent single-shot blind challenge.

## Boundaries & Output Language

- **Strictly read-only during review:** Do not edit repository files, stage git changes, run builds/tests, or post PR comments. Zero-config mode runs cleanly when local memory is absent.
- **Hard Target Lock:** Respect `ios_min`, toolchain, concurrency flags, and the iOS Exit Tests ban in [version gates](references/shared/version-gates.md).
- **Mandatory Russian user output:** Deliver the final report, questions, caveats, follow-up discussion, and Batch Inline Learning Footer strictly in **Russian** (keeping Swift APIs, symbols, paths, and code snippets in English) unless the user explicitly asks for another language, per [output contract](references/shared/output-contract.md).
- **Post-review transitions:**
  - *Simplification pushback:* classify every defensive check as root contract invariant, list element filter, or redundant internal check before recommending removal — preserve root invariants and verify with boundary counterexamples.
  - *Follow-up edits:* if the user explicitly requests code edits in a follow-up message in the same chat, switch to `$swift-craft` coding discipline (nearby siblings per target package, sibling sweep across the edit surface, file-scoped linters, honest `Проверено / Не проверено`).
  - *Confirmed-only memory updates:* when transferable policy corrections arise in follow-up discussion, offer the Russian Batch Inline Learning Footer per [memory read contract](references/shared/memory-read-contract.md); write only inside `~/.codex/swift-craft/<project-slug>/` and only after explicit user confirmation.

## Inputs

- **Target (required):** PR, branch diff, commit range, or local changes. If asked for usage help, explain concisely in Russian and stop; if no target can be inferred, ask only for the target.
- **Ticket / FFD / Spec (optional):** Read once via the user's already-connected read-only MCP tool or local file to build `Task Scope Contract`. Without either, run in `diff-only` mode without inventing business requirements.
- **`focus:` (optional):** Narrow lenses to `defects`, `design`, `perf`, `tests`, or `ai-slop` while keeping Phase 0 and the Blind Challenger active.

## Run

Load **only** the active host harness — [Codex harness](references/shared/codex-harness.md) in Codex CLI/App OR [FreeHand harness](references/shared/freehand-harness.md) in FreeHand (never both) — inheriting the active session model and reasoning effort unless explicitly overridden. Follow [the workflow](references/workflow.md):

1. Execute [Phase 0 profiling](references/shared/phase0-profile.md) with [memory read contract](references/shared/memory-read-contract.md) (List-First discovery + full untruncated `active_rules_inline`) and [version gates](references/shared/version-gates.md).
2. Dispatch fresh-context readers with assigned lenses, matching zone overlays, and [finding template](references/shared/finding-template.md).
3. Run a single-shot fresh-context blind challenge via [challenger core](references/shared/challenger-core.md) on every non-empty candidate set.
4. Verify surviving traces in source and deliver the calibrated Russian report per [output contract](references/shared/output-contract.md).

If isolated subagents cannot run in the current environment, execute a single-agent pass and disclose `Ограниченный режим (один агент без изолированного Challenger)` in the report.
