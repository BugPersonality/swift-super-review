# Stage 3: Fresh Nested Implementation Session + Gate 3 + Direct Rework Loop

Run Stage 3 after Gate 2 (`Staged` topology) or directly after Gate 1 (`Direct` topology and post-feedback Rework).

References:
- Active host harness (load only one): [Codex harness](../shared/codex-harness.md) OR [FreeHand harness](../shared/freehand-harness.md)
- [Memory read contract](../shared/memory-read-contract.md)
- [Version gates & Hard iOS Target Lock](../shared/version-gates.md)
- [Pre-delivery audit checklist](../self-check.md)
- [Stage 4 & Step 5 handoff](verify.md)

Follow the [write boundary](../workflow.md) before dispatch and at every checkpoint, including fallback. Include preimages and permitted hunks in the worker mandate.

## 1. Spawn 1 Fresh Sequential Write Subagent

Follow the active host harness to spawn **1 fresh sequential write subagent** with a clean context window (zero Stage 1 discovery clutter), inheriting the active session model and reasoning effort:

- **Strict sequential writes:** never spawn parallel write subagents (in FreeHand, run `freehand -p` synchronously without `&`).
- **Sandbox fallback:** if write-capable subagents are blocked by the sandbox, execute Stage 3 sequentially in the orchestrator and record `Ограниченный режим (без изолированных write-сабагентов)` for Step 5 handoff.
- **Self-Contained Implementation Packet:** pass only:
  1. Stage 3 write mandate including relevant failure evidence from [correction cycles](../workflow.md) and the Contract Amendment Protocol below (`~/.codex/swift-craft/` is strictly read-only; zero config/memory files in the work repo).
  2. Approved Spec Gate blueprint verbatim.
  3. Phase 0 `Context Packet` including `project_patterns` and full untruncated `active_rules_inline` per [memory-read-contract.md](../shared/memory-read-contract.md).
  4. Paths to opened Golden Exemplar(s), verified reused Data/Mapper & View symbol files, and Stage 2 scaffolded files (or target files in `Direct` mode).
  5. Paths to [version-gates.md](../shared/version-gates.md) and [self-check.md](../self-check.md).

## 2. Implementation Quality Bar

- Replace every `SWIFT_CRAFT_STUB` (or apply the localized edit in `Direct` mode) strictly within the Spec Gate, matching exemplar structure, `active_rules_inline`, `ios_min` / concurrency flags, and [self-check.md](../self-check.md).
- Reopen each role's example, consumer and symbol from `project_patterns` before editing, even in Direct mode. Reuse verified APIs and follow the module's actual ownership of state, mapping and formatting. Keep the View declarative within that architecture. Never introduce a layer just to match a different module.
- For an unplanned helper or component, search analogous call sites, the target module, extensions, shared roots and existing imports by behavior and signature. Prefer existing composition. Record any concrete incompatibility before introducing a local alternative, within the approved scope.
- Validate external data at trust boundaries (preserving BDUI list granularity: `@LossyArray` + `compactMap` + forward-compatible `UNKNOWN` extra states vs widget-level required root invariants) while trusting Swift types inside internal layers.
- Fix the cause across affected callers, contracts and tests within the Spec Gate. Remove superseded paths in scope. Escalate missing scope under Tier 2. Never silence the failure or weaken a check to pass.

## 3. Contract Amendment Protocol

Real Swift constraints (`async throws`, `Sendable`, `@MainActor`/`SE-0461`, `@LossyArray`, or verified shared mapper APIs) can emerge only during full implementation:

- **Tier 1 (allowed with mandatory report):** minimal internal/private signature or `ViewState` field adjustments inside already-approved files driven by real compiler or API facts. Stage 3 **must** report every adjustment under `Interface Amendments:` (file, change, factual reason) for Gate 3 and Stage 4 audit.
- **Tier 2 (hard stop `BLOCKED:`):** touching a protected shared file (`blast_radius_watch`), adding an unapproved file, altering a public cross-module contract, or changing an approved Spec Gate branch. Stop immediately without editing the unauthorized file and return `BLOCKED:` with concrete options to the orchestrator for user approval.

## 4. Gate 3 (Orchestrator Verification)

Before invoking Stage 4, run these checks in the orchestrator:

1. **Write-boundary check:** compare the baseline and last checkpoint per [workflow.md](../workflow.md). Stop on unexplained drift. Verify any amendments against the approved scope.
2. **Diff-scoped Zero-Stub check:** grep **only additions in the cumulative task-only diff against the original baseline, including new files** for `SWIFT_CRAFT_STUB`, `fatalError("TODO`, and `unimplemented`. Must return **0 matches** (scoping to added lines and new files avoids catching pre-existing `TODO`s in untouched lines).
3. **File-scoped local linters (`auto_verify_tools`):** whenever both repo config and local CLI binary exist from Phase 0, run fast checks on changed `.swift` files only:
   - `.swiftlint.yml` + `swiftlint` → `swiftlint lint -- <changed_swift_files>`
   - `.swiftformat` + `swiftformat` → `swiftformat --lint <changed_swift_files>`
   - `.swift-format` + `swift-format` → `swift-format lint <changed_swift_files>`
   Return only newly introduced violations to the Stage 3 implementer for surgical fixes, then repeat Gate 3. Report existing or unrelated diagnostics separately. Never autoformat whole files or write linter caches in the repo. Never run slow full Xcode/Tuist builds unless the user explicitly requested it.

4. **Acceptance evidence:** Compare the actual diff to `project_patterns` and the applicable rules. Trace planned reuse to the real call sites. Send unresolved duplication or convention drift back to the implementer. For every approved behavior, map the relevant condition to a concrete input, expected result and actual source path or test result. Include the closest boundary that should behave differently (e.g. empty vs partially valid, equal sort keys, cancellation before vs after suspension). Verify visibility, argument labels, isolation and availability of every reused API in the consuming target. Report an unresolved dependency explicitly. Never invent a signature.
5. **Targeted verification:** If the user authorized a build or tests, run the smallest applicable target with the project's toolchain, configuration and SDK. Keep temporary products outside the working tree, avoid dependency changes and recheck the write boundary after the command. Capture the command, outcome and any missing tool or SDK. Parsing, source tracing and host-only tests cannot establish an iOS build. A new compile or test failure returns to Stage 3, then repeat Gate 3. Report blocked verification separately.

## 5. Direct Rework Loop (Post-Delivery User Feedback)

When the user responds after Step 5 with corrections, style tweaks, or MR review feedback:

1. Check feedback against current behavior and the approved contract. Respect explicit product choices. If the full request is already satisfied, show the evidence and stop. For remaining changes, confirm scope or obtain new approval and capture a fresh baseline. **Never re-run Stage 2 stubs over completed code.** Rework always runs in **`Direct`** mode.
2. **Refresh `project_patterns` for affected roles:** check current project memory, siblings and APIs again. Re-match `Scope` and `Boundary` for new roles and preserve the original task's explicit exceptions. Verify feedback against `active_rules_inline` and `ios_min`. Escalate a new conflict before editing.
3. **Spawn 1 fresh Rework implementer with anti-sycophancy root-invariant protection:** before removing checks in response to simplification feedback, classify each check as:
   - *(a) Root invariant* (e.g., required top-level widget field or zero valid items),
   - *(b) Element filter* (per-item `@LossyArray` / `compactMap` tolerance),
   - *(c) Redundant internal check* (duplicating Swift type or upstream guarantees).
   Never delete a root invariant alongside redundant internal checks; verify the simplified code against boundary counterexamples (missing required root field vs single malformed list item) before finishing.
4. **Run Gate 3 checks** (write boundary, diff-scoped Zero-Stub check, file-scoped linters), then run **Stage 4 fresh read-only review and Step 5 handoff** in [verify.md](verify.md), including the Batch Inline Learning Footer for any transferable corrections.

## Done When

- Diff-scoped Zero-Stub check returns 0 matches and baseline comparison shows only approved hunks.
- Any Tier 1 `Interface Amendments:` are explicitly listed; any Tier 2 `BLOCKED:` condition paused for user approval.
- No new task-owned linter violations remain; proceed to [verify.md](verify.md).
