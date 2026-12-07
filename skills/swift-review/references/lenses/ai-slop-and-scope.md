# Lens: AI Slop & Scope Creep

Catch AI-generated over-engineering, speculative scaffolding, and unrequested
edits compared against the Phase 0 `Task Scope Contract` and sibling files.

## What to Check

### 1. Unrequested Scope & Drive-By Refactors
- **Out-of-scope additions (when `Task Scope Contract` exists):** extra flags,
  settings, analytics events, fallback screens, or "nice-to-have" flows not
  requested in the ticket/FFD. Quote the requirement boundary and the extra code.
- **Drive-by edits (`Task Scope Contract` or `diff-only`):** unrelated renames,
  reordered imports/methods, cosmetic rewrites of untouched functions, or
  opportunistic refactors in files outside the task's call chain. In `diff-only`
  mode, never invent business requirements — flag only provably unrelated churn.

### 2. Speculative Abstractions & Wrapper Sprawl
- **Single-implementation protocols:** `protocol FooServicing` with exactly one
  production conformance, zero test doubles/mocks in the repo, and no module
  boundary or sibling convention requiring it. Grep the repo for conformances
  and test usages before flagging.
- **Pass-through wrapper layers:** new `Manager`, `Helper`, `Factory`,
  `Coordinator`, or `Adapter` types that forward 1:1 to an existing type without
  owning state, transforming contracts, or hiding a real dependency boundary.
- **Premature genericity / future-proofing:** unused generic parameters,
  `enum` cases or `switch` branches for hypothetical future modes, dead config
  options with one constant caller.

### 3. Defensive Noise, Swallowed Errors & Concurrency Hacks
- **Error swallowing:** `try?` discarding actionable errors, empty `catch {}`,
  or silent fallback values (`?? ""`, `?? 0`, `?? []`) that mask broken domain
  or backend contracts instead of surfacing or handling the failure.
- **Impossible / redundant guards:** `guard let` or `if` checks for states
  already ruled out by the type system or validated at the caller entry point,
  creating dead fallback branches that cannot be reached.
- **Concurrency escape hatches:** `@unchecked Sendable` or
  `nonisolated(unsafe)` added on mutable state to silence compiler errors
  without an explicit synchronization primitive (`Mutex`, `OSAllocatedUnfairLock`,
  serial `DispatchQueue`) and documented invariant.
- **Redundant isolation annotations:** noisy `@MainActor` boilerplate on every
  type/member when `Project Profile` confirms
  `SWIFT_DEFAULT_ACTOR_ISOLATION = MainActor` (`[Swift 6.2+]`).

### 4. AI Boilerplate & Dead Code
- Comment narration restating obvious Swift code (`// Initialize view model`,
  `// Check if empty`), empty `// MARK: -` blocks, or unrequested `// TODO`
  placeholders.
- Orphaned private helpers, unused parameters, or duplicated mapping code left
  behind after an AI rewrite.

## Mandatory Deletion Test

Every finding emitted by this lens **must include a Deletion Test**:
1. Name the exact lines, symbol, or type (`path:L10-L42`).
2. Trace all callers and tests in the repository.
3. Prove concretely: **if deleted or inlined into its single caller, zero
   requirements in `Task Scope Contract`, zero callers, and zero tests break**
   (or state the minimal 1-line replacement).

If deleting the abstraction breaks an existing test seam, violates a documented
module contract, or contradicts sibling files in the same module, **drop the
finding**.

## Proof & Guardrails

- **Always quote:** offending diff lines, `Task Scope Contract` clause (if
  present), grep result proving single caller / zero test mocks, and sibling
  reference if claiming convention drift.
- **Do NOT flag:**
  - DI protocols that are actually mocked in tests (or required by sibling
    module architecture such as TCA `@DependencyClient` / VIPER).
  - Real defensive boundaries on external inputs (BDUI server payloads,
    deep links, persistence migrations).
  - Mechanical formatting or dead-code checks already owned by configured
    `SwiftLint` / `SwiftFormat` / `Periphery` rules.
  - Suggestions requiring APIs above `ios_min` (check
    [version gates](../shared/version-gates.md)).
