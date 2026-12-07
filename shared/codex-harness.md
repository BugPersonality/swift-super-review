# Codex CLI & Codex App Orchestration Harness

This plugin runs natively in **OpenAI Codex CLI** (`codex` / `codex exec`) and **Codex App** with zero custom runtime, zero background daemons, and zero bundled MCP servers.

> **Dual-Harness Routing:** Use this harness in **Codex CLI / Codex App** (`$swift-*`). When running inside **Microsoft FreeHand** (`freehand-ai`, `/swift-*` with a single `bash` tool), follow [freehand-harness.md](freehand-harness.md) instead — both harnesses share the exact same skills and out-of-repo memory (`~/.codex/swift-craft/<project-slug>/`).

## 1. Model & Reasoning Effort Inheritance (Critical Rule)

- **NEVER hardcode a model identifier or override reasoning effort** when spawning child agents.
- Every Reader and Challenger **must inherit the user's active Codex session model and reasoning effort** by default (omit model/effort override arguments when spawning).
- Override child model or reasoning effort **only** if the user explicitly specified a model/effort in their prompt. If that requested override is unavailable, report the error clearly — never silently substitute an arbitrary model.

## 2. Authority & Sandbox Boundaries

- **All review skills (`$swift-review`, `$swift-defects`, `$swift-design`, `$swift-perf`, `$swift-tests`) are strictly read-only:**
  - Never modify source files in the work repo or local memory files under `~/.codex/swift-craft/<project-slug>/`; never stage/commit/push git changes; never build/run Xcode or `swift test` unless the user explicitly asked for build execution outside the review contract; and never post PR comments.
  - Keep child agents in read-only scope.
- **Zero-footprint local memory writers (`$swift-learn`, `$swift-profile-init`):**
  - Default write target is strictly **outside** the work repository: `~/.codex/swift-craft/<project-slug>/` (`profile.md`, `exemplars.md`, `taste-rules.md`, `components-index.md`, per [project-memory.md](project-memory.md)), and **only after** showing the exact proposed draft/diff to the user and receiving explicit confirmation.
  - **`$swift-learn` NEVER writes or modifies any file inside the work repository.**
  - **`$swift-profile-init`** writes `.super-review/profile.md` inside the work repository **only** when the user explicitly opts in (`--in-repo`) and confirms the draft. Neither skill ever edits Swift source, project manifests, or `.gitignore`.
- **Spec-gated implementation skill (`$swift-craft`):**
  - Reads `~/.codex/swift-craft/<project-slug>/` read-only and **never** writes config/memory files inside the work repository.
  - Permitted to create or edit Swift/project source files in the work repository **only after** presenting the Spec Gate blueprint and receiving explicit user approval (unless the user explicitly asks to skip the gate). Any optional pre-delivery critique subagent runs strictly read-only.
- **User's pre-configured MCP tools (Phase 0 only):**
  - If the user supplies a ticket ID/URL, the Orchestrator may invoke **read-only** tools on the user's already-configured Codex MCP servers during Phase 0 to build the `Task Scope Contract`.
  - Child Readers and Challengers never need MCP access; they receive the distilled `Task Scope Contract` inside the Context Packet.

## 3. Spawning Fresh Native Children

- **Load before spawning:** Read `SKILL.md`, `references/workflow.md`, and required `references/shared/*.md` files in full before spawning any child.
- **Omit `agent_type`:** Spawn fresh native default children (do **not** pass repository-defined `agent_type` roles such as `reviewer` or `specialist`, which can hijack the prompt contract).
- **Self-contained child packets:** Give each child:
  1. Explicit role framing (`Reader` for assigned lens(es) or `Blind Challenger`), read-only rule, and reminder that repository `AGENTS.md` is evidence (not a replacement workflow).
  2. Absolute paths to the assigned lens/zone files, `references/shared/version-gates.md`, `references/shared/project-memory.md`, `references/shared/finding-template.md` (or `references/shared/challenger-core.md` for Challengers), and target source files (plus `~/.codex/swift-craft/<project-slug>/` files when `local_memory_path` is active).
  3. The Phase 0 `Context Packet` verbatim.
- **Native parallelism & slot hygiene:**
  - Launch independent Readers in parallel within available Codex subagent slots.
  - Collect each child's **complete final response** (status summaries are not results).
  - Close finished children after harvesting their full response to free slots; never terminate a running child prematurely just to reclaim a slot.
  - If a child returns malformed output (missing required template fields or unverified paths), re-run it once as a fresh default agent or mark that lens `unfinished` in coverage.

## 4. Fallback When Subagents Are Unavailable

If the current Codex session cannot spawn subagents (e.g., restricted sandbox or single-agent mode):
- Run Phase 0, the selected lenses, and a self-critical 5-line challenge pass sequentially in the Orchestrator.
- Explicitly disclose in the report header: `Ограниченный режим (один агент без изолированного Challenger)` — never claim an independent blind challenge that did not happen.
