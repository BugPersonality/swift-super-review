# Stage 3: Fresh Nested Implementation Session + Gate 3 + Direct Rework Loop

Run Stage 3 after Gate 2 (`Staged` topology) or directly after Gate 1 (`Direct` topology and post-feedback Rework).

References:
- Active host harness (load only one): [Codex harness](../shared/codex-harness.md) OR [FreeHand harness](../shared/freehand-harness.md)
- [Memory read contract](../shared/memory-read-contract.md)
- [Version gates & Hard iOS Target Lock](../shared/version-gates.md)
- [Pre-delivery audit checklist](../self-check.md)
- [Stage 4 & Step 5 handoff](verify.md)

## 1. Spawn 1 Fresh Sequential Write Subagent

Follow the active host harness to spawn **1 fresh sequential write subagent** with a clean context window (zero Stage 1 discovery clutter), inheriting the active session model and reasoning effort:

- **Strict sequential writes:** never spawn parallel write subagents (in FreeHand, run `freehand -p` synchronously without `&`).
- **Sandbox fallback:** if write-capable subagents are blocked by the sandbox, execute Stage 3 sequentially in the orchestrator and record `Ограниченный режим (без изолированных write-сабагентов)` for Step 5 handoff.
- **Self-Contained Implementation Packet:** pass only:
  1. Stage 3 write mandate + the Contract Amendment Protocol below (`~/.codex/swift-craft/` is strictly read-only; zero config/memory files in the work repo).
  2. Approved Spec Gate blueprint verbatim.
  3. Phase 0 `Context Packet` including full untruncated `active_rules_inline` per [memory-read-contract.md](../shared/memory-read-contract.md).
  4. Paths to opened Golden Exemplar(s), verified reused Data/Mapper & View symbol files, and Stage 2 scaffolded files (or target files in `Direct` mode).
  5. Paths to [version-gates.md](../shared/version-gates.md) and [self-check.md](../self-check.md).

## 2. Implementation Quality Bar

- Replace every `SWIFT_CRAFT_STUB` (or apply the localized edit in `Direct` mode) strictly within the Spec Gate, matching exemplar structure, `active_rules_inline`, `ios_min` / concurrency flags, and [self-check.md](../self-check.md).
- Reuse verified Data/Mapper and View symbols instead of reimplementing them locally; keep `View` purely declarative while `Mapper`/`ViewModel` owns formatting, mapping, and state decisions.
- Validate external data at trust boundaries (preserving BDUI list granularity: `@LossyArray` + `compactMap` + forward-compatible `UNKNOWN` extra states vs widget-level required root invariants) while trusting Swift types inside internal layers.
- Keep diffs surgical: every changed line traces directly to the Spec Gate.

## 3. Contract Amendment Protocol

Real Swift constraints (`async throws`, `Sendable`, `@MainActor`/`SE-0461`, `@LossyArray`, or verified shared mapper APIs) can emerge only during full implementation:

- **Tier 1 (allowed with mandatory report):** minimal internal/private signature or `ViewState` field adjustments inside already-approved files driven by real compiler or API facts. Stage 3 **must** report every adjustment under `Interface Amendments:` (file, change, factual reason) for Gate 3 and Stage 4 audit.
- **Tier 2 (hard stop `BLOCKED:`):** touching a protected shared file (`blast_radius_watch`), adding an unapproved file, altering a public cross-module contract, or changing an approved Spec Gate branch. Stop immediately without editing the unauthorized file and return `BLOCKED:` with concrete options to the orchestrator for user approval.

## 4. Gate 3 (Orchestrator Verification)

Before invoking Stage 4, run all three checks in the orchestrator:

1. **Write-boundary check (`git status --porcelain`):** inspect both modified tracked files and newly created untracked files. Confirm zero edits outside the approved Spec Gate and verify any `Interface Amendments:` stayed strictly Tier 1.
2. **Diff-scoped Zero-Stub check:** grep **only added lines in `git diff` plus newly created untracked files** for `SWIFT_CRAFT_STUB`, `fatalError("TODO`, and `unimplemented`. Must return **0 matches** (scoping to added lines and new files avoids catching pre-existing `TODO`s in untouched lines).
3. **File-scoped local linters (`auto_verify_tools`):** whenever both repo config and local CLI binary exist from Phase 0, run fast checks on changed `.swift` files only:
   - `.swiftlint.yml` + `swiftlint` → `swiftlint lint -- <changed_swift_files>`
   - `.swiftformat` + `swiftformat` → `swiftformat --lint <changed_swift_files>`
   - `.swift-format` + `swift-format` → `swift-format lint <changed_swift_files>`
   Fix every reported violation before proceeding to Stage 4. Never run slow full Xcode/Tuist builds unless the user explicitly requested it.

## 5. Direct Rework Loop (Post-Delivery User Feedback)

When the user responds after Step 5 with corrections, style tweaks, or MR review feedback:

1. **Never re-run Stage 2 stubs over completed code.** Rework always runs in **`Direct`** mode.
2. **Cross-check feedback against memory and `ios_min`:** verify every requested tweak against `active_rules_inline` and `ios_min` (surface any conflict explicitly rather than silently violating rules).
3. **Spawn 1 fresh Rework implementer with anti-sycophancy root-invariant protection:** before removing checks in response to simplification feedback, classify each check as:
   - *(a) Root invariant* (e.g., required top-level widget field or zero valid items),
   - *(b) Element filter* (per-item `@LossyArray` / `compactMap` tolerance),
   - *(c) Redundant internal check* (duplicating Swift type or upstream guarantees).
   Never delete a root invariant alongside redundant internal checks; verify the simplified code against boundary counterexamples (missing required root field vs single malformed list item) before finishing.
4. **Run Gate 3 checks** (write boundary, diff-scoped Zero-Stub check, file-scoped linters), then run **Stage 4 fresh read-only review and Step 5 handoff** in [verify.md](verify.md), including the Batch Inline Learning Footer for any transferable corrections.

## Done When

- Diff-scoped Zero-Stub check returns 0 matches and `git status --porcelain` stays strictly within approved files.
- Any Tier 1 `Interface Amendments:` are explicitly listed; any Tier 2 `BLOCKED:` condition paused for user approval.
- All available file-scoped linters pass cleanly; proceed to [verify.md](verify.md).
