# Pre-Delivery Audit Checklist (Stages 3–4)

Quality bar for Stage 3 self-verification and Stage 4 fresh read-only review. Only Stage 3 may implement corrections. Stage 4 reports evidence and forwards any unresolved semantic caveat verbatim to the user.

References:
- [Version gates & Hard iOS Target Lock](shared/version-gates.md)
- [Memory read contract](shared/memory-read-contract.md)

## 1. Hard iOS Target Lock, Concurrency & Test Constraints
- **Zero APIs above `ios_min`:** verify every SwiftUI, UIKit, Foundation, and Concurrency API against [version-gates.md](shared/version-gates.md). On iOS 15–16, stay strictly on iOS 15–16 APIs unless inside an explicit `#available` branch matching repo practice.
- **Concurrency alignment:** match the detected 3-state `SWIFT_APPROACHABLE_CONCURRENCY` and `SWIFT_DEFAULT_ACTOR_ISOLATION` settings (avoid redundant `@MainActor` under `explicit_on(MainActor)`; offload heavy CPU/decoding/IO off main actor; avoid `@unchecked Sendable` or `nonisolated(unsafe)` without proven synchronization).
- **iOS Exit Tests ban:** never emit Swift Testing Exit Tests (`#expect(processExitsWith:)`) in iOS app or framework test targets.

## 2. Precedence, `active_rules_inline` & Exemplar Parity
- **Strict precedence:** follow [memory precedence](shared/memory-read-contract.md). Respect the hard platform lock and approved scope. An exception to a confirmed rule must be explicit.
- **Active memory rules satisfied:** verify every rule in `active_rules_inline` against both the code and any proposed fix. A generic numeric field in proto/DTO (`int32`/`Int`) never justifies bypassing DesignSystem spacing or style token rules unless explicitly required by a confirmed spec or payload.
- **Structural exemplar match:** verify each `project_patterns` row against the diff. Check file layout, `// MARK:` ordering, concrete types, DTO nesting (`private extension`), DI, localization, and module architecture (MV vs MVVM vs BDUI vs TCA) match the opened Golden Exemplar / closest siblings.

## 3. Split Reuse & Blast-Radius Lock
- **Data/Mapper vs View/Renderer split:** reuse verified shared BDUI mappers and models even when a custom View replaces the shared renderer. Verify every reused symbol, initializer, and parameter directly in source.
- **Zero reinvented components:** no new button, badge, spacing helper, loader, empty/error view, formatter, or mapper duplicating an accessible equivalent. Check actual usages in the module, extensions and allowed dependencies as well as `components-index.md` and `shared_ui_roots`. Confirm the chosen component handles the required states and preserves the contract.
- **Protected files untouched:** every path locked in the Spec Gate has zero changes relative to the original baseline. Any explicitly approved shared edit preserves backward-compatible defaults and avoids screen-specific leaky flags.
- **Reused-component edge cases:** check whether reused shared mappers or helpers introduce subtle behavior on edge inputs (e.g., unknown non-empty enum/style strings falling back to an unintended default UI). Refer local fixes to Stage 3 or escalate as an explicit Stage 4 semantic caveat.

## 4. View Hygiene, Lifecycle & BDUI List Granularity
- Check changed UI at large Dynamic Type sizes and narrow window widths for lost content. Verify VoiceOver exposes each action and its label. Distinguish source checks from device tests.
- **Pure declarative `View`:** keep formatting, domain math, DTO mapping, and routing decisions inside `Mapper` / `ViewModel`. Avoid mirrored `@State` synced via `.onAppear`/`.onChange`, side effects in `View.init`, uncanceled `.onAppear { Task { ... } }`, unstable `ForEach` IDs (`UUID()` in `body`), and retain cycles in escaping closures / Combine sinks.
- **BDUI list degradation vs root invariants:** separate per-item list tolerance (`@LossyArray` + `compactMap` skipping malformed items, and forward-compatible `UNKNOWN` extra enum states) from widget-level root invariants (hide the widget only when a required root field is missing or zero valid list items remain). Preserve valid items unless the verified contract requires a complete set.

## 5. System Boundary Rule, Deletion Test & Anti-Sycophancy
- **System Boundary Rule:** validate untrusted data and handle `.unknown` fallbacks at external trust boundaries (BDUI/API JSON, deep links, raw user input, persistence migrations). Inside internal layers (`View`, `ViewModel`, `Mapper`), trust Swift's type system without speculative `guard`/`if` or `?? ""` defaults.
- **Deletion Test:** For each added or retained mechanism in the changed path, identify which approved requirement, caller, test seam or reachable failure justifies it. Check whether a guard or fallback masks the original error. For optimizations compare the same workload before and after when authorized, otherwise mark the effect unverified.
- **Anti-sycophancy on simplification:** when removing redundant checks, preserve every required root invariant and verify boundary counterexamples before finalizing.
- **Zero repo config footprint:** zero memory or config files created or modified inside the work repository.

## 6. Zero-Stub & File-Scoped Verification
- **Diff-scoped Zero-Stub check:** task-owned additions against the baseline, including new files, contain zero `SWIFT_CRAFT_STUB`, `fatalError("TODO`, or `unimplemented` markers.
- **Boundary & amendment audit:** baseline and checkpoint comparison shows only approved Swift hunks and an unchanged index, and any Stage 3 Tier 1 `Interface Amendments:` stayed strictly internal inside approved files without breaking contracts.
- **File-scoped linters:** every detected local tool in `auto_verify_tools` (`swiftlint`, `swiftformat`, `swift-format`) checked changed `.swift` files. Separate new task diagnostics from pre-existing issues.
