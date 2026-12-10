# Lens: Swift Tests (`XCTest` & `Swift Testing`)

Catch false-green AI checkbox tests, async/concurrency flakiness, missing high-value invariants on changed production logic, and iOS test-platform violations.

**Hard Target Lock:** Respect `Project Profile`, [version gates](../shared/version-gates.md), and the repository's existing test framework (`XCTest` vs `Swift Testing`).

## What to Check

### 1. False-Green & Brittle AI Tests
- **Mock echo & tautologies:** Stubbing a mock to return `X` and asserting `mock.called` or `result == X` without exercising real SUT branching/mapping/state transitions, or copying the SUT's own formula into `expected` instead of explicit golden literals.
- **Silent-pass branches & weak assertions:** `guard let ... else { return }` or `if case .loaded = state { ... }` missing `XCTFail`/`Issue.record`/`#require`/`XCTUnwrap`, `do/catch` missing a post-`try` failure assertion, or overly broad assertions (`(any Error).self`, `.count > 0`) that pass when the wrong error or scrambled items are returned.
- **Over-specified implementation mocks:** Asserting private helper call order/counts rather than observable outputs, state transitions, or outgoing request contracts.

### 2. Async & Concurrency Flakiness
- **Timing races & ambient state:** `Task.sleep` / `asyncAfter` waiting on unstructured background work instead of deterministic synchronization (`Task` handle, `AsyncStream`, injected `Clock`/`TestClock`, `await fulfillment(of:)`, or Swift Testing `confirmation`); unpinned `Date()`, `Locale.current`, or `TimeZone.current`.
- **Swift Testing `[Swift 6.0+]` traps:**
  - `@Test` runs **in parallel by default** even inside one `@Suite`: flag unsynchronized mutation of `UserDefaults.standard`, `URLCache.shared`, shared temp filenames, `NotificationCenter.default`, or `.shared` singletons without DI isolation or `@Suite(.serialized)`.
  - `await confirmation { confirm in ... }` **does not wait** after its closure returns — async events must finish inside the closure.
  - Using `class` instead of `struct` for `@Suite` without needing `deinit` risks state leakage across parallel tests.
- **Blocking `wait(for:timeout:)` & leaked SUT tasks:** Calling synchronous `wait(for:timeout:)` inside an `async` `XCTest` risks deadlocking Swift's cooperative pool (use `await fulfillment(of:)`); leaving SUT infinite `for await` loops or timers uncancelled across tests.

### 3. Missing Critical Coverage (When Non-Trivial Logic Changed)
Flag only concrete, high-value missing scenarios tied directly to the diff when the module has a test target:
- Error mapping, retry bounds, and `CancellationError` handling (must not render user error UI).
- BDUI contract granularity: missing required root invariant hides widget; `@LossyArray`/`compactMap` skips 1 malformed item while keeping valid items; `UNKNOWN` extra enum state degrades cleanly.
- Boundary/state transitions on newly added ViewModels, Reducers, parsers, or persistence logic.

### 4. Framework & iOS Platform Constraints (Hard Guardrails)
- **Hard Ban — Zero Exit Tests on iOS Targets:** Swift Testing Exit Tests (`#expect(processExitsWith:)`, `[Swift 6.2+]`) require `posix_spawn` and **do not run on iOS Simulator or physical iOS devices** (macOS/Linux/Windows/BSD hosts only). Flag unguarded `#expect(processExitsWith:)` in any iOS test target, and never ask for Exit Tests on iOS targets.
- **Respect repo test framework:** Never demand migrating `XCTest` to `Swift Testing` (or vice versa), and never label `XCUITest`, `measure(metrics:)`, or Objective-C test targets as legacy. On `[Swift 6.0–6.3]`, flag mixing `#expect` inside `XCTestCase` or `XCTAssert*` inside `@Test`; on `[Swift 6.4+]`, check the target's bidirectional XCTest interop mode (`limited`, `complete`, `strict`).
- **No `ViewInspector` evangelism:** Never demand adding `ViewInspector` unless it is already a project dependency.

## Proof Requirement

Quote exact test lines and corresponding SUT lines, stating either **the concrete SUT mutation that stays green** or **the exact CI interleaving causing flakiness**.
