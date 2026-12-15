# Lens: Swift, SwiftUI, UIKit & BDUI Defects

Find falsifiable runtime defects: crashes, data loss, memory leaks, data races, actor reentrancy, broken View/UIKit lifecycle, and BDUI contract failures.

**Hard Target Lock:** Check `Project Profile` and [version gates](../shared/version-gates.md) first. Apply Section A everywhere; apply each Section B block **only** when `ios_min`, Swift toolchain, and build flags satisfy its gate.

## Section A — Baseline Runtime Defects (`[All iOS / iOS 15+]`)

### 1. SwiftUI Lifecycle, Structural Identity & Navigation
- **Uncancelled `.onAppear` tasks:** Unstructured `Task { ... }` started in `.onAppear` without stored handle cancellation in `.onDisappear` leaks work and races after dismissal (prefer `.task` / `.task(id:)`).
- **Unguarded one-shot `.task` & stale `.task(id:)`:** `.task` re-fires on `TabView` tab switches and `NavigationStack` pop-back; flag unguarded one-shot loads/mutations, and `.task(id:)` missing a parameter whose change requires reloading.
- **Destructive `if/else` identity & unstable `ForEach` IDs:** Branching the same view type across `if/else` merely to toggle a modifier destroys `@State`, focus, and scroll position. Flag computed `var id: UUID { UUID() }`, `.id(UUID())`, `ForEach(items.indices, id: \.self)` on mutable arrays (index-out-of-bounds crash on delete), and non-unique `id: \.self`.
- **`.navigationDestination` inside lazy containers `[iOS 16+]`:** Placing `.navigationDestination(for:)` or `(isPresented:)` inside `List`, `LazyVStack`, `LazyVGrid`, or `ForEach` breaks push registration.
- **Uninjected environment dependencies:** Reading non-optional `@EnvironmentObject` or `@Environment(T.self)` (`[iOS 17+]`) across `.sheet`, `.fullScreenCover`, or `UIHostingController` boundaries without guaranteed injection crashes at runtime.

### 2. Concurrency, Combine & Memory Safety
- **Retain cycles:** Stored `self.task = Task { ... self ... }` or infinite `for await` loops capturing `self` strongly without `[weak self]` or guaranteed external cancellation; Combine `.sink` / `.assign(to:on: self)` (strongly retains `self`, unlike `.assign(to: &$published)`); unstored `AnyCancellable` cancelling immediately.
- **Actor reentrancy (TOCTOU):** Checking state (`cache[k] == nil`, balance/limit, `isLoading`) before `await` and mutating after `await` without re-checking or coalescing in-flight tasks.
- **Broken cooperative cancellation:** Broad `catch { state = .error(error) }` or `try?` turning `CancellationError` into user error alerts or continuing mutations after cancellation; long synchronous loops in `async` missing `try Task.checkCancellation()`.
- **Unsafe Sendable bypass & main-actor violations:** `@unchecked Sendable` / `nonisolated(unsafe)` on mutable state without a verified lock/serial queue; mutating `@Published`, `UIView`, `UIViewController`, or `CALayer` off `@MainActor`; `DispatchQueue.main.sync` / recursive serial `sync` deadlocks.

### 3. UIKit Bridges & BDUI / Data Boundaries
- **UIKit bridges:** `Coordinator` retain cycle via direct method reference (`control.onTap = context.coordinator.handleTap`); synchronous `@Binding`/`@State` mutation inside `updateUIView` (directly or via delegate callbacks); stale `coordinator.parent` not updated in `updateUIView`; missing teardown of KVO, `NotificationCenter`, `CADisplayLink`, `AVPlayer` time observers, or `WKScriptMessageHandler` in `dismantleUIView` / `Coordinator.deinit`; missing `UIHostingController` child VC containment or cell-reuse state/sizing bugs.
- **BDUI contract & list granularity:**
  - Missing required **root** fields (`type`, required `heading`, critical price/CTA) must drop/hide the widget instead of silently rendering broken defaults (`?? ""`, `?? 0`).
  - For contracts allowing partial lists, individual **list elements** must fail lossily (`@LossyArray` + `compactMap`), hiding the widget only when 0 valid items remain — flag whole-widget rejection on `mapped.count != raw.count`.
  - Forward-compatible **`UNKNOWN` extra enum states** must degrade/skip while valid states remain — never equate them with missing required root fields or throw across the screen decode.
- **Data & persistence boundaries:** Force unwraps (`!`) or unchecked indexing on external payloads; division-by-zero producing CoreGraphics `NaN`; `DateFormatter` parsing server dates without `en_US_POSIX` and fixed `timeZone`; passing non-`Sendable` `@Model`/`ModelContext` (`[iOS 17+]`) or `NSManagedObject` across threads/actors instead of `PersistentIdentifier` / `NSManagedObjectID`.

### 4. Trace the relevant Swift invariant

Choose by code shape. Trace one ordinary input and the smallest boundary input that exercises a different path. Check independent failure paths even after finding the first bug.
- **Collections, strings and parsers:** Track owner, bounds and units of each index. Trace an empty slice, a nonzero start or a partial final batch. Compare consumed vs requested counts, forward vs backward limits and termination when the next read makes no progress. For Unicode, distinguish a byte, code unit, scalar and character.
- **Shared work and caches:** Trace lookup, registration, cancellation and completion in order, including a second subscriber arriving during teardown. Check that the entire invariant is protected, options and keys reach each lookup, and a handle can still cancel work that starts later.
- **Ownership and callbacks:** Follow the throwing path and the success path. Check which values remain initialized and who owns cleanup after a partial transfer. For protocol defaults, resolve actual dispatch before claiming recursion.

If a missing caller, overload or upstream guarantee determines the outcome, name that missing evidence. Never turn a plausible boundary input into a proven contract.

## Section B — Version-Gated Defects (Verify `Project Profile` First!)

- **`[iOS 17–26]` (`@Observable` + `@State`):** `@State private var vm = HeavyVM()` executes `HeavyVM.init()` eagerly on every parent re-render (pre-iOS 27 `@State` macro) — flag `Task`, timers, or I/O in such `init()`. Also flag `withObservationTracking` reading synchronously inside one-shot `willSet` `onChange`, and `@Observable` conflicting with property wrappers missing `@ObservationIgnored`.
- **`[Swift 6.2+]` (`SE-0461` / `SE-0466`):** When `SWIFT_APPROACHABLE_CONCURRENCY = explicit_on`, `nonisolated async` inherits caller isolation (`nonisolated(nonsending)`); flag heavy CPU/decoding/IO `nonisolated async` called from `@MainActor` without `@concurrent`. Check `SWIFT_DEFAULT_ACTOR_ISOLATION` independently — never flag missing `@MainActor` when default isolation is `MainActor`.
- **`[iOS 26+]`:** `Task.immediate` (`SE-0472`) synchronous reentrancy before first `await`; Liquid Glass `.glassEffect()` missing explicit shape (`in:`), `.rotationEffect` on glass leaf, missing `accessibilityReduceTransparency`/`accessibilityReduceMotion` fallback, or `.tabBarMinimizeBehavior` overlap; `LanguageModelSession` called without checking `SystemLanguageModel.default.availability`.
- **`[iOS 27+ / Swift 6.4+]`:** Custom `init` writing `_prop = State(initialValue:)` breaking the `@State` macro; `UIScreen.main.bounds` / hardcoded portrait widths breaking resizable iPhone windows; fire-and-forget `defer { Task { await close() } }` where `async defer` (`SE-0493`) is required for teardown ordering.

## Proof Requirement

Every finding must trace: **trigger → exact quoted code path (`file:line`) → concrete runtime failure**, verified against `Project Profile` (`ios_min`, Swift flags) and [memory read contract](../shared/memory-read-contract.md).
