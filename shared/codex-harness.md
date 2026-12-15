# Codex CLI & Codex App Orchestration Harness

This plugin runs natively in **OpenAI Codex CLI** (`codex` / `codex exec`) and **Codex App** with zero custom runtime, zero background daemons, and zero bundled MCP servers.

> **Host-Gating (Load Only One Harness):** Load this file only when running in **Codex CLI / Codex App** (`$swift-*`). When running in **Microsoft FreeHand** (`freehand-ai`, `/swift-*`), load [freehand-harness.md](freehand-harness.md) instead — never load both harnesses into the same context. Both share the same skills and out-of-repo memory (`~/.codex/swift-craft/<project-slug>/`, see [memory-read-contract.md](memory-read-contract.md)).

## 1. Model & Reasoning Effort Inheritance

- **NEVER hardcode a model identifier or override reasoning effort** when spawning child agents.
- Every child agent must **inherit the user's active Codex session model and reasoning effort** by default (omit model and reasoning-effort override arguments).
- Override a child's model or effort only when explicitly requested by the user in the prompt. If the requested override is unavailable, report the error clearly — never silently substitute another model.
- **Omit `agent_type`:** spawn fresh native default children rather than repository-defined `agent_type` roles (such as `reviewer` or `specialist`) that can override the skill contract.

## 2. Authority & Write Boundaries

- **All 5 review skills (`$swift-review`, `$swift-defects`, `$swift-design`, `$swift-perf`, `$swift-tests`):**
  - Strictly **read-only** in the work repository: never edit source files, stage/commit/push git changes, post PR comments, or run builds/tests unless explicitly asked outside the review contract.
  - Keep `~/.codex/swift-craft/<project-slug>/` read-only during review; confirmed-only Batch Inline Learning Footer updates write there **only after** explicit user approval (see [memory-read-contract.md](memory-read-contract.md)).
- **`$swift-craft` (Spec-Gated Staged Implementation):**
  - Strictly **read-only** through Stage 1 Spec Gate approval.
  - Post-Spec-Gate write subagents for Stage 2 (Scaffold) and Stage 3 (Implement) run **strictly sequentially** (never in parallel), restricted to Spec Gate approved code paths and verified against baseline content, index and last checkpoint per the craft workflow at Gate 2 and Gate 3.
  - Stage 4 reviewer is always **strictly read-only** and receives zero author rationale. Route corrections to Stage 3, repeat Gate 3 and review the new revision afresh.
  - Never write memory/config files inside the work repo; `~/.codex/swift-craft/<project-slug>/` stays read-only until confirmed Batch Inline Learning Footer approval.
- **User's pre-configured MCP tools (Phase 0 only):**
  - The Orchestrator may call **read-only** tools on the user's already-configured Codex MCP servers during Phase 0 to build the `Task Scope Contract`. Children receive the distilled `Context Packet` and never need MCP access.

## 3. Role-Scoped Loading & Proportional Dispatch

- **Role-scoped loading (Progressive Disclosure):** The Orchestrator loads only files required for its active phase (`SKILL.md`, `references/workflow.md`, [phase0-profile.md](phase0-profile.md), [memory-read-contract.md](memory-read-contract.md), and this harness; load `output-contract.md` only when synthesizing a review report, and in `$swift-craft` load only the active stage file so planning never pulls in coding instructions).
- **Self-contained child packets:** Give each child only:
  1. Explicit role framing, write/read-only authority, and reminder that repository `AGENTS.md` is evidence rather than a workflow replacement.
  2. Exact paths to the files its role requires (e.g., assigned lens/zone + `finding-template.md` for Readers, `challenger-core.md` + `finding-template.md` for Challenger, active stage file + `self-check.md` for `$swift-craft`, plus [version-gates.md](version-gates.md) and target source/memory paths).
  3. The Phase 0 `Context Packet` verbatim (including full untruncated `active_rules_inline`, `unverified_sources`, and `git_index_status`).
- **Proportional Reader dispatch (Review skills):**
  - Default to **1 lens per fresh read-only Reader** launched in parallel within available Codex subagent slots.
  - When subagent slots are limited, **batch Readers in waves** rather than silently collapsing lenses on multi-module or non-trivial diffs.
  - Pairing related lenses is allowed only on small single-module diffs, with separate per-lens coverage reporting and explicit disclosure of the grouping in the final report.
  - Harvest each child's complete final response and close finished children to free slots; never terminate a running child early. Re-run a malformed child once or mark its lens `unfinished`.

## 4. Review → Follow-up Edit Transition Guardrail

If the user asks to apply fixes in the same chat after a read-only review:
- Switch explicitly to `$swift-craft` coding discipline before editing: open the closest recent siblings in every target package, protect root invariants when simplifying checks, run a sibling sweep across the touched surface, run file-scoped linters where available, and report honest `Проверено / Не проверено`.

## 5. Explicit Fallbacks

- **Writable-subagent fallback (`$swift-craft`):** If the Codex sandbox blocks writes from subagents, execute Stages 2–3 sequentially in the parent (retaining an isolated read-only Stage 4 reviewer when read-only subagents work) and disclose in the Russian handoff: `Ограниченный режим (без изолированных write-сабагентов)`.
- **Single-agent review fallback:** If subagents cannot be spawned at all, run Phase 0, selected lenses, and a self-critical 5-line challenge sequentially in the Orchestrator and disclose in the report header: `Ограниченный режим (один агент без изолированного Challenger)` — never claim an independent blind challenge that did not happen.
