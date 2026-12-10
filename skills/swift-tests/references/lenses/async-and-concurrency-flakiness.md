# Lens: Async & Concurrency Flakiness (`async-and-concurrency-flakiness`)

Find concrete nondeterminism mechanisms in async and concurrent tests that pass locally on fast hardware but fail intermittently on loaded CI runners.

## 1. Timing Races & Ambient Environment Coupling

- **`Task.sleep` / `asyncAfter` synchronization:** Waiting arbitrary durations (`Task.sleep(for: .milliseconds(100))`, `nanoseconds:`, `DispatchQueue.main.asyncAfter`) hoping an unstructured `Task` or Combine pipeline finishes before asserting. Require deterministic synchronization: awaiting an explicit `Task` handle or `async` method, observing `AsyncStream` / Combine / `Observations` (`[iOS 26+]`), injecting a `Clock` / `TestClock` (when `swift-clocks` is in the repo), or using `await fulfillment(of:)` / Swift Testing `confirmation`.
- **Unpinned `Date()` / `Locale.current` / `TimeZone.current`:** Formatting, TTL, or deadline tests relying on ambient clock, locale, or timezone fail across CI runners and date/DST boundaries.

## 2. Swift Testing Parallel Execution Traps (`[Swift 6.0+]`)

1. **Shared mutable global state:** Swift Testing runs `@Test` functions **in parallel by default**, even inside one `@Suite`. Flag unsynchronized reads/writes to `UserDefaults.standard`, `URLCache.shared`, fixed filenames in `FileManager.default.temporaryDirectory`, `NotificationCenter.default`, global `URLProtocol`, or `.shared` singletons without isolated DI or `@Suite(.serialized)`.
2. **`confirmation` scope trap:** Unlike `XCTestExpectation(timeout:)`, `await confirmation(expectedCount: N) { confirm in ... }` **does not wait** after its closure exits. Firing an unawaited `Task` or callback that triggers after the closure returns flakes or fails with 0 confirmations.
3. **`class` vs `struct` `@Suite`:** `struct` gives each `@Test` a fresh instance; mutable `class` suites without a concrete `deinit` requirement risk cross-test state leakage under parallel execution.

## 3. Leaked SUT Tasks & `XCTest` Cooperative-Pool Deadlocks

- **Uncancelled SUT background loops:** A SUT starting an infinite `for await` stream, `Timer`, or reconnect loop in `init()`/`start()` without teardown cancellation leaks into subsequent tests and mutates shared mocks/resources.
- **Synchronous `wait(for:timeout:)` inside `async` `XCTest`:** Blocking `wait(for: [exp], timeout: 1)` inside `func testFoo() async` blocks a Swift Concurrency cooperative thread and risks deadlock — use `await fulfillment(of: [exp], timeout: 1)`.

## 4. Proof Requirement

Cite: (1) exact racy line (`Task.sleep`, global singleton, `confirmation`, blocking `wait`), (2) concrete CI interleaving that triggers failure, and (3) deterministic fix compatible with the repo's dependencies and `ios_min` ([version gates](../shared/version-gates.md)).
