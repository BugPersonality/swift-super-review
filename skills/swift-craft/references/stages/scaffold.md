# Stage 2: Fresh Nested Scaffold Session + Gate 2 (`Staged` Only)

Run Stage 2 **only** when the approved Spec Gate selected **`Staged`** topology. Never run Stage 2 on `Direct` edits or post-feedback Rework.

References:
- Active host harness (load only one): [Codex harness](../shared/codex-harness.md) OR [FreeHand harness](../shared/freehand-harness.md)
- [Memory read contract](../shared/memory-read-contract.md)
- [Version gates & Hard iOS Target Lock](../shared/version-gates.md)

## 1. Spawn 1 Fresh Sequential Write Subagent

Follow the active host harness to spawn **1 fresh sequential write subagent** with a clean context window (no Stage 1 discovery clutter), inheriting the active session model and reasoning effort:

- **Strict sequential writes:** never spawn parallel write subagents (in FreeHand, invoke headless `freehand -p` synchronously without `&`).
- **Sandbox fallback:** if write-capable subagents are unavailable or blocked by the sandbox, run Stage 2 sequentially in the orchestrator (preserving Stage 4 read-only review if available) and record `Ограниченный режим (без изолированных write-сабагентов)` for Step 5 handoff.
- **Self-Contained Scaffold Packet:** pass only:
  1. Stage 2 write boundary (only files listed under «Создаём / меняем» in the approved Spec Gate; protected shared files and `~/.codex/swift-craft/` are strictly read-only; zero config/memory files in the work repo).
  2. Approved Spec Gate blueprint verbatim.
  3. Phase 0 `Context Packet` including full untruncated `active_rules_inline` per [memory-read-contract.md](../shared/memory-read-contract.md).
  4. Exact paths to opened Golden Exemplar(s) and verified reused Data/Mapper & View symbol files.
  5. Path to [version-gates.md](../shared/version-gates.md).

## 2. Scaffold Authoring Contract

Instruct the Stage 2 subagent to establish the exact structural skeleton without premature implementation:

- **Concrete types by exemplar (no 1-impl protocol slop):** create the real concrete types (`struct`, `final class`, `enum`), stored properties, DI initializers, nested DTO extensions (`private extension`), and widget/module registrations matching the opened Golden Exemplar. Introduce a protocol only when required by the exemplar, a real cross-module boundary, or a genuine test seam.
- **Target & memory compliance:** obey `ios_min`, detected Swift concurrency settings, and `active_rules_inline` on every declaration, property wrapper, and signature.
- **Unified Grepable Stub Marker (`SWIFT_CRAFT_STUB`):** leave all unimplemented function bodies and SwiftUI views strictly as grepable stubs using these exact forms:
  - Value-returning functions: `fatalError("SWIFT_CRAFT_STUB: <1-line contract>")`
  - `some View` body / view builders: `EmptyView() /* SWIFT_CRAFT_STUB: <1-line UI contract> */` *(because `fatalError()` returns `Never`, which does not conform to `View`)*
  - `Void` methods: `/* SWIFT_CRAFT_STUB: <1-line behavior> */`
- Do not write real business logic or placeholder dummy logic in Stage 2; Stage 3 owns implementation in its own fresh session.

## 3. Gate 2 (Orchestrator Verification)

Before loading Stage 3, verify the scaffold output in the orchestrator:

1. **Write-boundary check (`git status --porcelain`):** inspect both modified tracked files and newly created untracked files. Confirm every touched or created path is approved in the Spec Gate and zero protected shared files or repo config/memory files were touched. Revert or resolve any out-of-scope edits before continuing.
2. **Structural spot-check:** verify concrete type declarations, DI signatures, reused imports/symbols, and registrations match the approved Spec Gate and exemplar. Optionally run `swiftc -parse <created_swift_files>` when `swiftc` is available locally.
3. **Do NOT run `swiftlint` on Stage 2 stubs:** linting stubs creates false positives (`unused_parameter`, `todo`, empty blocks) and pressures Stage 2 into writing dummy code. File-scoped linters run at Gate 3.

## Done When

- Approved concrete types, signatures, and registrations exist with `SWIFT_CRAFT_STUB` markers.
- `git status --porcelain` confirms zero unapproved or protected-file modifications.
- Gate 2 spot-check passes cleanly; proceed to `implement.md`.
