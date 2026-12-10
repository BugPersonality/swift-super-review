# Lens: AI Slop & Scope Creep

Catch AI-generated over-engineering, unrequested scope, redundant internal guards, and speculative scaffolding compared against `Task Scope Contract`, active memory (`active_rules_inline`), and closest sibling files.

## What to Check

### 1. Unrequested Scope & Drive-By Refactors
- **Out-of-scope additions (when `Task Scope Contract` exists):** Extra flags, analytics events, settings, fallback screens, or speculative flows absent from the ticket/FFD. Cite the scope boundary alongside the extra code.
- **Drive-by edits (`Task Scope Contract` or `diff-only`):** Unrelated renames, reordered declarations, cosmetic rewrites of untouched functions, or refactors outside the task's call chain. In `diff-only` mode, flag only provably unrelated churn without inventing business requirements.

### 2. Model & DTO Over-Complication and Speculative Abstractions
- **Model & DTO over-complication:** Splitting a compact payload or state into sprawling top-level `Response`/DTO structs, nested wrapper types, redundant `enum` state machines, or extra intermediate layers when sibling files or `active_rules_inline` / `exemplars.md` use a compact shape (e.g., 1 root `Response` + `private extension`).
- **Single-implementation protocols:** A new protocol with one production conformance, zero test mocks in the repo, and no module boundary or sibling convention requiring it (verify via repo grep).
- **Pass-through wrapper layers:** New `Manager`, `Helper`, `Factory`, `Coordinator`, or `Adapter` types forwarding 1:1 without owning state, transforming contracts, or hiding a real dependency boundary.
- **Premature genericity:** Unused generic parameters, hypothetical `enum` cases, or config options with a single constant caller.

### 3. System Boundary Rule, Complexity Parity & Concurrency Hacks
- **System Boundary Rule (protect real boundaries, cut internal slop):**
  - *Keep real system-boundary checks:* required widget/contract root invariants (missing required root fields like `type` or `heading` → drop/hide widget), external API/BDUI decoding boundaries, deep links, and persistence migrations.
  - *Flag redundant internal checks & destructive over-checking:* speculative `if`/`guard`/nil/`isEmpty` checks inside internal layers (`View`, `ViewModel`, `Mapper`, internal models) for invariants already guaranteed by Swift types or upstream validation, AND destructive whole-widget count-equality bailouts (`guard mapped.count == raw.count else { return nil }`) that contradict lossy element filtering (`@LossyArray` + `compactMap`) or treat forward-compatible `UNKNOWN` extra enum states as fatal widget errors.
- **Complexity parity breach vs siblings/exemplar:** A routine widget, screen, or DTO introducing noticeably more branching or model indirection than the closest sibling or Golden Exemplar for equivalent requirements. Quote both the sibling/exemplar and the diff.
- **Error swallowing:** `try?`, empty `catch {}`, or silent fallbacks (`?? ""`, `?? 0`, `?? []`) masking broken required root contracts or actionable failures.
- **Unjustified concurrency escape hatches:** `@unchecked Sendable` or `nonisolated(unsafe)` on mutable state without a proven synchronization primitive (`Mutex`, `OSAllocatedUnfairLock`, serial `DispatchQueue`) and documented invariant.
- **Redundant isolation noise:** Repeated `@MainActor` annotations when `Project Profile` confirms `SWIFT_DEFAULT_ACTOR_ISOLATION = MainActor` (`[Swift 6.2+]`).
- **AI boilerplate & dead code:** Obvious narrating comments, empty `// MARK:` sections, unrequested `// TODO` placeholders, and orphaned private helpers left from iterative generation.

## Mandatory Deletion Test

Every finding from this lens must pass a falsifiable **Deletion Test**:
1. Name the exact symbol or line range (`path:L..L`).
2. Verify all callers and test usages via repo grep.
3. Show concretely that deleting or inlining it breaks zero `Task Scope Contract` requirements, zero callers, zero root invariants, and zero tests (or provide the minimal replacement).

Drop the candidate if deleting it breaks a real test seam, a required root boundary, or a documented sibling convention.

## Guardrails

- Keep DI protocols actually mocked in tests or required by module boundaries / sibling architecture (e.g., TCA `@DependencyClient`, VIPER).
- Protect genuine external-input root invariants (BDUI root contracts, deep links, persistence migrations).
- Skip mechanical dead-code/formatting rules already owned by configured `SwiftLint`, `SwiftFormat`, or `Periphery`.
- Respect [version gates](../shared/version-gates.md) (`ios_min`) and [memory read contract](../shared/memory-read-contract.md).
