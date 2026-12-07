# Lens: Swift Tests (`XCTest` & `Swift Testing`)

Catch fake AI "checkbox tests", async/concurrency flakiness, missing edge-case
coverage on new non-trivial logic, and framework/platform constraint violations.

**HARD TARGET LOCK:** Check `Project Profile` and
[version gates](../shared/version-gates.md). Respect the repository's existing
test framework (`XCTest` vs `Swift Testing`).

## What to Check

### 1. AI "Checkbox Tests" (Zero Regression Signal)
- **Mock-verifying tautologies:** tests where the arrange step stubs a mock to
  return `X`, calls a trivial pass-through (or calls the mock directly), and
  asserts `result == X` without exercising any real branching, mapping, state
  machine, or invariant of the SUT.
- **Vacuous / weak assertions:** `#expect(true)`, `XCTAssertNotNil(sut)`,
  `XCTAssertTrue(items.count >= 0)`, or asserting only `.count > 0` without
  verifying the actual transformed output, state transition, or error kind.
- **Implementation-mirroring brittle mocks:** asserting exact private helper
  call counts/order instead of observable outputs or state invariants, so any
  safe refactor breaks the test while real bugs pass.
- **Trivial compiler-guaranteed tests:** tests only checking Swift memberwise
  `struct` initializers or enum raw values while leaving new business logic,
  error paths, cancellation, or BDUI unknown-type fallback completely untested.

### 2. Async & Concurrency Flakiness
- **`Task.sleep` / `sleep` timing races:** using
  `try await Task.sleep(for: .milliseconds(100))` (or `nanoseconds:`) hoping an
  unstructured `Task` in a ViewModel/actor finishes before the assertion. Flag
  and suggest deterministic synchronization: injected clock (`TestClock` /
  `Clock`), awaiting an explicit `Task` handle, `AsyncStream`,
  `XCTestExpectation` + `fulfillment(of:)`, or Swift Testing `confirmation`.
- **Swift Testing `confirmation` scope bug (`[Swift 6.0+]`):** unlike
  `XCTestExpectation(timeout:)`, `await confirmation { confirm in ... }` does
  **not** wait after its closure returns — the async event being confirmed must
  complete *inside* the closure.
- **Shared mutable state under parallel execution:** Swift Testing runs `@Test`
  methods **in parallel by default** (even inside the same `@Suite`). Flag
  tests mutating `UserDefaults.standard`, `URLCache.shared`, global singletons,
  environment variables, or shared files without isolated DI or
  `@Suite(.serialized)`.
- **`class` vs `struct` in `@Suite` (`[Swift 6.0+]`):** using `class` for a
  Swift Testing `@Suite` without needing `deinit` risks accidental state sharing
  between tests (`struct` gives a fresh instance per `@Test`).
- **Leaked SUT background tasks:** tests starting an infinite `Task`, timer,
  Combine subscription, or observation loop inside the SUT without teardown or
  cancellation, leaking into subsequent tests.

### 3. Missing Critical Test Cases (When Non-Trivial Logic Changed)
Flag only concrete, high-value missing scenarios tied directly to the diff:
- Error/failure mapping, cancellation (`CancellationError`), or retry bounds on
  new async flows.
- Unknown widget/action fallback and missing optional fields on new BDUI
  decoders/mappers.
- Boundary/state-transition edge cases in newly introduced ViewModels,
  Reducers, parsers, or persistence logic.

### 4. Framework & iOS Platform Constraints (Hard Rules)
- **Respect the repo's test framework:** inspect `Project Profile` and sibling
  test files. NEVER demand migrating `XCTest` suites to `Swift Testing` (or vice
  versa). NEVER label `XCTest` as legacy for `XCUITest`, performance
  `measure(metrics:)`, or Objective-C test targets.
- **HARD BAN — NO Exit Tests on iOS Targets:** Swift Testing Exit Tests
  (`#expect(processExitsWith:)`, `[Swift 6.2+]`) require child-process spawning
  (`posix_spawn`) and **DO NOT WORK on iOS Simulator or physical iOS devices**
  (supported only on macOS, Linux, Windows, FreeBSD, OpenBSD). **NEVER suggest
  or require Exit Tests in any iOS app or iOS framework test target** (valid
  only in macOS-host packages or guarded `#if os(macOS)`).
- **No ViewInspector evangelism:** never demand adding `ViewInspector` if it is
  not already a project dependency; prefer unit tests on VM/Reducer/Mapper +
  existing snapshot/UI test stack.
- **`[Swift 6.4+]` interop:** recognize bidirectional XCTest interop modes
  (`limited`, `complete`, `strict`) only when the repo toolchain is Swift 6.4+.

## Proof Requirement

Quote the exact test lines (or untested complex diff lines) and explain the
concrete failure mode: *what bug passes undetected* or *exact timing/parallel
race causing CI flakiness*.
