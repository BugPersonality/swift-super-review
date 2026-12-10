# Lens: Assertion & Mutation Strength (`assertion-and-mutation-strength`)

Apply mutation thinking to changed tests and production logic: if a condition is inverted, a root guard dropped, mapped fields swapped, an error swallowed, or a list element dropped, does the PR's test suite fail?

## 1. Silent-Pass & Weak Assertions

1. **Silent-pass branches:**
   - `guard let result = value else { return }` or `if case .loaded(let items) = state { XCTAssertEqual(...) }` without `XCTFail(...)` / `Issue.record(...)` / `#require` / `XCTUnwrap` in the unexpected branch — an unexpected state exits **PASS**.
   - `try? await sut.load()` in a test without asserting the error/outcome when an unexpected throw should fail the test.
   - `do { try sut.run() } catch { /* expected */ }` missing `XCTFail("Expected error")` after `try` — if `sut.run()` stops throwing, the test stays green.
2. **Overly broad assertions:**
   - `XCTAssertNotNil(error)` or `#expect(throws: (any Error).self)` when a specific error case matters (e.g., `DecodingError` passing a test meant to verify `AuthError.unauthorized`).
   - Checking only `items.count == 2` or `!items.isEmpty` when ordering, IDs, or mapped field values carry the contract.
   - Verifying analytics or network calls solely via `callCount == 1` without checking event name, parameters, or ordering (e.g., click analytics fired before navigation).

## 2. High-Value Uncovered Diff Branches

When non-trivial logic changed and the module has a test target, flag concrete missing invariants tied directly to the diff:
- **BDUI & decoding boundaries:** missing required root field hides the widget; `@LossyArray` + `compactMap` skips 1 malformed list item without dropping valid siblings; forward-compatible `UNKNOWN` extra enum state degrades cleanly.
- **Async & domain edges:** error mapping, retry limits, `CancellationError` not transitioning UI to `.error`, boundary numeric/currency inputs (`0`, negative values, `Decimal` rounding).
- **Explicit `Task Scope Contract` rules:** a core requirement from the FFD/ticket covered only on the happy path.

## 3. Non-Defects (Skip)

- Purely declarative SwiftUI layout views without business logic.
- Trivial DTO/model initializers.
- Modules without a configured test target (note once as a confirmation item if high-risk rather than blocking).
