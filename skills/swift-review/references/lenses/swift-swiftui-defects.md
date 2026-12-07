# Lens: Swift, SwiftUI, UIKit & BDUI Defects

Find real runtime bugs: crashes, data loss, memory leaks, data races, broken
state/navigation, and backward-incompatible BDUI decoding.

**HARD TARGET LOCK:** Read `Project Profile` and
[version gates](../shared/version-gates.md) first. Apply Section A on every
repo. Apply each Section B block **ONLY** when `ios_min` / Swift toolchain /
build flags explicitly satisfy its gate. NEVER suggest an API above `ios_min`.

## Section A — Always-Active Baseline Defects (`[All iOS / iOS 15+]`)

### 1. SwiftUI State Ownership & View Lifecycle
- **`@ObservedObject` ownership bug:** `@ObservedObject var vm = VM()` creates
  a fresh object on every parent re-render, wiping state and canceling work.
  Owned `ObservableObject` instances must use `@StateObject` (or be injected).
- **`.onAppear { Task { ... } }` leaks & races:** unstructured tasks started in
  `.onAppear` are not cancelled on view disappearance. Use `.task` / `.task(id:)`.
- **Unguarded one-shot `.task`:** inside `TabView` or `NavigationStack`,
  `.task` re-fires on every re-appearance; one-shot loads without a state guard
  duplicate network/state work.
- **Destructive `if/else` structural identity:** branching the same view type
  solely to toggle modifiers (`if flag { Field().tint(.red) } else { Field().tint(.blue) }`)
  destroys `@State`, keyboard focus, and scroll position.
- **Missing `@EnvironmentObject` / `@Environment(T.self)`:** reading an
  uninjected non-optional environment dependency crashes at runtime (trace
  root/sheet/navigation injection paths).

### 2. List Identity & Navigation Bugs
- **Unstable `ForEach` IDs:** computed `var id: UUID { UUID() }`, `.id(UUID())`,
  `ForEach(items.indices, id: \.self)` on mutable arrays (out-of-bounds crash
  on delete + corrupted row state), or `id: \.self` on non-unique strings/values.
- **`.navigationDestination` inside lazy containers:** placing
  `.navigationDestination(for:)` or `(isPresented:)` inside `List`,
  `LazyVStack`, or `ForEach` causes duplicate registrations and broken pushes.

### 3. Concurrency, Combine & Memory Safety
- **`Task` retain cycles:** storing `self.task = Task { ... self ... }` or
  running an infinite `for await` loop with a strong `self` capture prevents
  `deinit` indefinitely unless `[weak self]` or guaranteed external cancellation
  breaks the cycle.
- **Combine leaks & dead subscriptions:** `.sink` / `.assign(to:on: self)`
  capturing `self` strongly, or an `AnyCancellable` not stored in a cancellable
  set (immediately cancelled).
- **Swallowed `CancellationError`:** `try?` or broad `catch { state = .error(error) }`
  turning normal task cancellation into user-facing error alerts; heavy
  synchronous loops inside `async` missing `try Task.checkCancellation()`.
- **Actor reentrancy (TOCTOU):** checking state (`if cache[k] == nil`, balance/
  limit check) before `await` and mutating after `await` without re-validating
  or coalescing in-flight `Task`s.
- **Unsafe Sendable bypass:** `@unchecked Sendable` / `nonisolated(unsafe)` on
  mutable state without a real lock/serial queue invariant.
- **Main-thread UI mutations:** touching UIKit views/controllers or UI-bound
  observable state off `@MainActor`.

### 4. UIKit Bridges & BDUI Decoding Safety
- **`UIViewRepresentable` / `Coordinator` bugs:** strong capture of
  `context.coordinator` in callbacks/closures; mutating `@Binding`/`@State`
  synchronously inside `updateUIView` (infinite update loop / runtime warning);
  missing teardown of KVO, `NotificationCenter`, `CADisplayLink`, or `AVPlayer`
  observers in `dismantleUIView` / `Coordinator.deinit`.
- **`UIHostingController` lifecycle:** missing child VC containment or stale
  hosted state/sizing across reused collection/table cells.
- **Unsafe BDUI / server decoding:** force unwraps (`!`), throwing fatal errors
  on unknown server widget/action enum types or missing optional fields instead
  of safe fallback decoding (crashes live clients on backend rollout).

## Section B — Version-Gated Defects (Check `Project Profile` First!)

- **`[iOS 17–26]` (`@Observable` + `@State`):** `@State private var vm = HeavyVM()`
  invokes `HeavyVM.init()` eagerly on every parent re-render (pre-iOS 27
  `@State` macro). Flag side-effects (`Task`, timers, I/O) inside such `init()`.
  Also flag `withObservationTracking` reading the property synchronously inside
  `onChange` (fires once on `willSet`, returning stale value), and `@Observable`
  conflicting with property wrappers lacking `@ObservationIgnored`.
- **`[Swift 6.2+]` (`SWIFT_APPROACHABLE_CONCURRENCY = YES` / `SE-0461`):**
  `nonisolated async` inherits caller isolation (`nonisolated(nonsending)`).
  Flag heavy CPU/decoding/IO `nonisolated async` functions called from
  `@MainActor` without `@concurrent` (main-actor saturation). Check
  `SWIFT_DEFAULT_ACTOR_ISOLATION` (`SE-0466`) separately: do NOT flag missing
  `@MainActor` when default isolation is `MainActor`.
- **`[iOS 26+]` (`Task.immediate`, `Observations`, Liquid Glass, `FoundationModels`):**
  - `Task.immediate` (`SE-0472`): synchronous reentrancy from mutations before
    first `await`.
  - Liquid Glass: `.glassEffect()` on scrolling content rows, missing explicit
    shape (`in:`) breaking hit-testing, `.rotationEffect` on glass leaf, missing
    `accessibilityReduceTransparency`/`accessibilityReduceMotion` fallback,
    `.tabBarMinimizeBehavior` overlapping content without safe-area handling.
  - `FoundationModels`: calling `LanguageModelSession` without checking
    `SystemLanguageModel.default.availability` and handling `.unavailable(...)`.
- **`[iOS 27+ / Swift 6.4+]`:**
  - `@State` macro: custom `init` assigning `_prop = State(initialValue:)`
    breaking lazy initialization/compilation.
  - Automatic iPhone resizing: `UIScreen.main.bounds` / hardcoded portrait
    widths breaking multitasking/mirroring layouts (check `@Environment(\.appearsActive)`
    `[iOS 18+]`).
  - **Mandatory `UISceneDelegate`:** legacy `UIApplicationDelegate`-only window
    setup on UIKit/hybrid targets targeting iOS 27+.
  - `defer { Task { await close() } }` fire-and-forget cleanup where `async defer`
    (`SE-0493`) guarantees structured teardown.

## Proof Requirement

Every defect must trace: **trigger → quoted code path (`file:line`) → concrete
runtime failure/harm**, plus verified target/flag compatibility from `Project Profile`.
