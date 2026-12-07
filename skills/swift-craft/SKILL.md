---
name: swift-craft
description: "Spec-gated, exemplar-driven Swift, SwiftUI, BDUI, and UIKit implementation skill that writes scoped code in your project's and personal learned style without AI inventions, reinvented components, or target-version drift."
disable-model-invocation: true
metadata:
  version: "1.4.0"
---

# Swift Craft

**Spec-gated, exemplar-driven implementation for Swift, SwiftUI, BDUI, and UIKit in Codex.**
Writes application code that looks like your own codebase — anchored to real Golden Exemplars,
existing `DesignSystem` / `SharedUI` / `BDUI/Core` components, your out-of-repo personal taste
rules, and the module's exact `ios_min` deployment target.

## Entry Contract

- **Task (required):** feature description, bugfix request, or implementation prompt. If the user
  asks for help, explain usage (`$swift-craft <задача / тикет / FFD>`) and stop.
- **Ticket ID / URL (optional):** read once during Step 0 via the user's already-configured
  read-only Codex MCP server (zero bundled MCP server; never mutates tickets or posts comments).
- **FFD / Spec file path (optional):** read directly in Step 0 to build the `Task Scope Contract`.
- **Overrides (optional):** explicit skip-gate instruction (e.g., `skip-gate` / «без гейта»),
  target module hint, or language override.
- **Language:** Default interaction, Spec Gate, and handoff language is **Russian** (keep Swift
  identifiers, symbols, file paths, and code in English) unless the user explicitly asks for
  another language.

## Strict Authority & Zero-Footprint Rules

- **Spec-Gate Lock:** Write or edit application code **ONLY after** showing the compact Spec Gate
  ([spec-gate-template.md](references/spec-gate-template.md)) and receiving explicit user approval
  («ок» / tweaks), unless the user explicitly asked to skip the gate in their prompt.
- **Zero-Footprint Local Memory:** Read personal/project memory strictly from
  `~/.codex/swift-craft/<project-slug>/` per
  [project memory](references/shared/project-memory.md). **NEVER** create, modify, or `.gitignore`
  any config or memory files inside the work repository.
- **Hard iOS Target Lock:** Never emit runtime APIs above the module's detected `ios_min` per
  [version gates](references/shared/version-gates.md).
- **Zero Unrequested Blast Radius:** Never edit shared modules (`DesignSystem`, `SharedUI`,
  `BDUI/Core`) or perform drive-by refactors on unrelated lines unless explicitly approved in the
  Spec Gate.

## Run

Execute the 5-step pipeline in [the workflow](references/workflow.md):

1. **Step 0 — Phase 0 & Memory Load:** Lock `ios_min`, Swift concurrency flags, build system,
   `shared_ui_roots`, and `Task Scope Contract` via [Phase 0](references/shared/phase0-profile.md),
   and read `~/.codex/swift-craft/<project-slug>/` via
   [project memory](references/shared/project-memory.md) if present.
2. **Step 1 — Read-Before-Write:** Open at least 1 matching Golden Exemplar (or 2–3 closest
   sibling files), load only matching tags from `taste-rules.md`, and grep `shared_ui_roots` /
   `components-index.md` for reusable components before designing.
3. **Step 2 — Anti-Invention Spec Gate:** Present a 10–15 line Russian blueprint using
   [spec-gate-template.md](references/spec-gate-template.md), **stop**, and wait for user approval.
4. **Step 3 — Scoped Implementation:** Write code strictly within the approved Spec Gate, matching
   the opened exemplar, active `taste-rules.md`, and [version gates](references/shared/version-gates.md).
5. **Step 4 — Mandatory Auto-Verify, Isolated De-Slop / Code-Simplifier & Self-Check:** Automatically run detected fast file-scoped linters/formatters (`auto_verify_tools` from Phase 0 — zero manual setup), enforce the **System Boundary Rule** (trust Swift types inside internal layers) and **Exemplar Complexity-Parity**, run an isolated fresh-context **De-Slop / Code-Simplifier** pass (strictly deleting/simplifying without adding checks, beating Self-Conditioning on diffs `> ~50` LOC or multi-file edits), and audit against [self-check.md](references/self-check.md). Fix every verified issue before delivery.
6. **Step 5 — Handoff & Inline Compound Hook:** Report a concise Russian summary of created/changed files, reused components, and auto-verify results. If the user responds with follow-up style or MR corrections, apply the fix AND propose a 1-line ACE micro-delta to save into `~/.codex/swift-craft/<project-slug>/` per [project memory](references/shared/project-memory.md) (only on user approval; never edit config/memory files in the work repo).
