# Lens: Framework & iOS Constraints (`framework-and-ios-constraints`)

Audit test-framework usage against real iOS platform constraints and protect reviews from invalid AI test advice. Verify Swift/Xcode version, `ios_min`, and target platform in Phase 0 ([version gates](../shared/version-gates.md)).

## 1. Hard iOS Platform Ban: Zero Exit Tests on iOS Targets

- **Platform fact (`[Swift 6.2+ / Xcode 26+]`):** Swift Testing Exit Tests (`await #expect(processExitsWith: .failure) { ... }`) require spawning a child process (`posix_spawn` / `CreateProcessW`), which is unavailable in the iOS sandbox. They run **only on macOS, Linux, Windows, FreeBSD, and OpenBSD**.
- **Flag in PR code:** Unguarded `#expect(processExitsWith:)` added to any iOS App or iOS Framework test target without `#if os(macOS)` (or executed on iOS Simulator) is a real iOS build/runtime failure.
- **Never demand on iOS:** Never ask an author to add Exit Tests for `precondition`/`fatalError` inside an iOS target (valid only in macOS/Linux host packages on `Swift >= 6.2`).

## 2. Respect Repository Test Framework (`XCTest` vs `Swift Testing`)

1. **Zero migration evangelism:** New `XCTestCase` suites in an `XCTest` repo are not defects; `Swift Testing` is unavailable on `Swift < 6.0` / `Xcode < 16`.
2. **Where `XCTest` remains required across all versions (never mark as legacy):** `XCUITest` (`XCUIApplication`), performance tests (`measure(metrics: [XCTClockMetric(), XCTMemoryMetric()])`), and Objective-C test targets.
3. **Cross-framework assertion mixing (Swift-version gated):**
   - **`[Swift 6.0–6.3]`:** Mixing `#expect`/`#require` inside `XCTestCase` or `XCTAssert*` inside `@Test` drops diagnostics or fails.
   - **`[Swift 6.4+ / Xcode 27+]`:** Bidirectional XCTest interop (`limited`, `complete`, `strict`) exists — verify the target's actual interop mode before flagging.

## 3. `XCUITest`, Snapshots & Third-Party Dependencies

- **`XCUITest` fragility:** Querying controls by localized copy (`app.buttons["Продолжить"]`) instead of stable `.accessibilityIdentifier(...)`, or using `sleep(...)` instead of `waitForExistence(timeout:)`.
- **Snapshot determinism (`swift-snapshot-testing`, when already in repo):** Missing pinned device/viewport/appearance or unpinned `Date()`/`UUID()` causing cross-machine diffs; on `[iOS 27+]`, check window-width adaptability when testing resizable iPhone layouts.
- **Zero `ViewInspector` evangelism:** `ViewInspector` is brittle against SwiftUI internals, `@Observable`, and iOS 26+ — never suggest introducing it unless already present in project dependencies.
- **Toolchain verification:** Verify any recommended testing API (`@Test(arguments:)` `[Swift 6.0+]`, `Attachment.record` `[Swift 6.2+]`, XCTest Interop `[Swift 6.4+]`) is supported by the target's toolchain and platform.
