---
name: swift-learn
description: "Distills personal Swift, SwiftUI, UIKit hybrid, and BDUI conventions, exemplars, and MR rules into out-of-repo local memory."
disable-model-invocation: true
metadata:
  version: "2.0.0"
---

# Swift Learn (`$swift-learn`)

Distills personal Swift, SwiftUI, UIKit hybrid, and BDUI conventions, live exemplars, reusable components, and recurring MR review gates into zero-footprint local project memory so `$swift-craft` writes idiomatic code on the first pass and review skills enforce real team standards without noise.

## Hard Guardrails

- **Zero-footprint write boundary:** write **only** inside `~/.codex/swift-craft/<project-slug>/` (`profile.md`, `taste-rules.md`, `exemplars.md`, `components-index.md`, `gotchas.md`), resolved per [project-memory.md](references/shared/project-memory.md). Keep the work repository strictly read-only — never create, edit, stage, or delete code, configs, `.gitignore`, `.super-review/`, or run builds/tests.
- **Explicit confirmation gate:** always show the exact Russian draft, abstraction diff, or migration report first and write **only** explicitly approved entries (`да / правки / отмена`).
- **Target lock & positive snippets:** every rule and Swift snippet obeys the detected `ios_min` and Swift toolchain from [phase0-profile.md](references/shared/phase0-profile.md) and [version-gates.md](references/shared/version-gates.md). Keep Swift code blocks strictly positive-only — never embed multi-line bad-code examples or commented-out anti-patterns.
- **Mandatory Russian user output:** present all drafts, diffs, migration reports, questions, and dialogue strictly in **Russian** (keeping Swift symbols, file paths, schema field names, and code snippets in English) unless the user explicitly asks for another language.

## Modes

| Mode | Invocation | Outcome |
| :--- | :--- | :--- |
| **`from-diff`** *(default)* | `$swift-learn` / `$swift-learn from-diff [range]` | Generalizes manual post-AI edits into transferable rules, widened scopes, components, or exemplars. |
| **`from-mr`** | `$swift-learn from-mr [links / IDs / text]` | Mines accepted, recurring MR/PR review comments with `source: MR #...` provenance. |
| **`bootstrap`** | `$swift-learn bootstrap [author]` | Seeds initial memory strictly from the user's own git history and verified `shared_ui_roots`. |
| **`note`** | `$swift-learn note ...` / `$swift-learn запомни ...` | Fast-path capture of an explicit preference into a semantic rule or gotcha. |
| **`compact`** | `$swift-learn compact` | Verifies live paths, flags filename-allowlist rules, merges duplicates, revokes stale entries, and escalates chronic violations. |
| **`rebuild`** | `$swift-learn rebuild` | Audits all existing memory, re-researches user commits and live repo, strips legacy noise/dead paths, and consolidates cleanly into the semantic format. |

## Execution

1. If the user asks for help, briefly explain the 6 modes and zero-footprint guarantee in Russian, then stop.
2. Follow [workflow.md](references/workflow.md) to resolve `~/.codex/swift-craft/<project-slug>/` via List-First discovery, confirm `ios_min` and linters via [phase0-profile.md](references/shared/phase0-profile.md) and [version-gates.md](references/shared/version-gates.md), and load **only** the single selected mode file under `references/modes/`.
3. Filter, widen existing rules first, and generalize candidates per [distillation-rubric.md](references/distillation-rubric.md); format memory files per [memory-templates.md](assets/memory-templates.md).
4. Present the Russian preview/diff and wait for explicit confirmation before writing anything inside `~/.codex/swift-craft/<project-slug>/`.
