---
name: swift-craft
description: "Spec-gated Swift, SwiftUI, BDUI, and UIKit implementation with adaptive staged clean sessions."
disable-model-invocation: true
metadata:
  version: "2.0.0"
---

# Swift Craft

Spec-gated, exemplar-driven implementation for Swift, SwiftUI, BDUI, and UIKit. Uses adaptive clean nested sessions (`Staged` for new multi-layer features/screens/widgets from scratch; `Direct` for bugfixes, localized edits, and rework) so discovery clutter never leaks into implementation or verification.

## Entry & Output Language

- **Task (required):** feature description, bugfix request, or implementation prompt. If the user asks for usage help, explain `$swift-craft <задача / тикет / FFD>` and stop.
- **Optional inputs:** FFD/spec path, ticket ID/URL (read once in Stage 1 via the user's pre-configured read-only MCP server — never mutate tickets or bundle MCP), topology override (`staged` / `direct`), or target module hint.
- **Mandatory Russian user output:** write all user-facing prose (Spec Gate, questions, caveats, handoff, Batch Inline Learning Footer) strictly in **Russian** unless the user explicitly asks for another language. Keep Swift identifiers, symbols, file paths, and code snippets in English.

## Guardrails

- **Follow the project first:** For every planned role, inspect real local implementations and consumers, apply the relevant `$swift-learn` memory and reuse compatible symbols before inventing a type, helper or UI. Carry the decisions through independent review, including Direct edits.
- **Hard Spec Gate Lock:** create or edit application code only after presenting the zero-code Russian Spec Gate ([spec-gate-template.md](references/spec-gate-template.md)) and receiving explicit user approval.
- **Zero-Footprint Local Memory:** read personal and project memory strictly from `~/.codex/swift-craft/<project-slug>/` via [memory-read-contract.md](references/shared/memory-read-contract.md). Never create, edit, or `.gitignore` config or memory files inside the work repository. Write to `~/.codex/swift-craft/<project-slug>/` only after explicit user confirmation in the Batch Inline Learning Footer or `$swift-learn`.
- **Hard iOS Target Lock (`ios_min`):** obey the target module's detected `ios_min`, Swift concurrency flags, and the iOS Exit Tests ban per [version-gates.md](references/shared/version-gates.md).
- **Blast-Radius Lock:** keep protected shared modules (`DesignSystem`, `SharedUI`, `BDUI/Core`) and unrelated files untouched unless explicitly approved in the Spec Gate.

## Run

Follow the thin stage router in [workflow.md](references/workflow.md). During Stage 1 planning, load only `stages/plan.md` and `spec-gate-template.md` so later coding instructions never rush planning.
