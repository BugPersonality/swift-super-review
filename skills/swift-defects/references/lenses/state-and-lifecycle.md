# Lens: State & Lifecycle (`state-and-lifecycle`)

Find falsifiable defects in SwiftUI state ownership, structural identity, lifecycle modifiers, environment injection, and navigation. Respect `ios_min` and Swift toolchain gates in [version gates](../shared/version-gates.md).

## 1. Baseline Defects (`[All iOS / iOS 15+]`)

1. **Unstable `ForEach` IDs & structural identity resets:**
   - Computed `var id: UUID { UUID() }` or `.id(UUID())` tears down subtrees and destroys `@State`, focus, and animations on every render.
   - `ForEach(items.indices, id: \.self)` on mutable arrays causes index-out-of-bounds crashes on deletion and misbound row state on reordering; `id: \.self` on non-unique strings/primitives causes row identity collisions.
   - Branching the same view type across `if/else` merely to toggle modifiers (`_ConditionalContent`) resets `@State`, keyboard focus, and scroll position instead of using a single view with ternary modifier arguments.
2. **`.navigationDestination` inside lazy containers `[iOS 16+]`:**
   - Placing `.navigationDestination(for:)` or `(isPresented:)` inside `List`, `LazyVStack`, `LazyVGrid`, or `ForEach` produces duplicate registrations and broken pushes — attach outside the lazy container.
3. **`.onAppear` & `.task` lifecycle bugs:**
   - `.onAppear { Task { await load() } }` without stored cancellation in `.onDisappear` leaks work and races after view dismissal.
   - `.task` re-fires on `TabView` switches and `NavigationStack` back-navigation; flag unguarded one-shot loads/mutations where re-firing corrupts state or duplicates side-effects.
   - `.task(id:)` omitting an input whose change requires reloading leaves stale content from the previous ID.
4. **Missing environment injection crashes:**
   - Non-optional `@EnvironmentObject` or `@Environment(T.self)` (`[iOS 17+]`) read inside a view reachable via `.sheet`, `.fullScreenCover`, navigation push, or `UIHostingController` without guaranteed `.environmentObject(...)`/`.environment(...)` injection along that path.

## 2. Version-Gated Defects (Verify `Project Profile` First!)

- **`[iOS 17–26]` Eager `@State` reference initialization:** Pre-iOS 27 `@State private var vm = HeavyVM()` executes `HeavyVM.init()` on every parent re-render (even when SwiftUI discards the temporary instance). Flag `Task`, timers, subscriptions, or I/O started inside such `init()`.
- **`[iOS 17+]` `withObservationTracking` one-shot `willSet`:** `onChange` fires once *before* the new value is written — reading the property synchronously inside `onChange` observes the stale value, and omitting re-registration drops future changes. Also flag `@Observable` conflicting with property wrappers missing `@ObservationIgnored`.
- **`[iOS 26+]` Liquid Glass & `FoundationModels`:** `.glassEffect()` without an explicit shape (`in:`) breaking hit-testing on padded controls; `.rotationEffect` directly on a glass leaf; missing `accessibilityReduceTransparency`/`accessibilityReduceMotion` fallback; `LanguageModelSession.respond(to:)` called without checking `SystemLanguageModel.default.availability` and handling `.unavailable(...)`.
- **`[iOS 27+]` `@State` macro & automatic iPhone resizing:** Custom `init` writing `_prop = State(initialValue: ...)` or mutating `@State` breaks the lazy `@State` macro. Hardcoding `UIScreen.main.bounds` or portrait widths breaks resizable iPhone windows (check `@Environment(\.appearsActive)` `[iOS 18+]`).

## 3. Non-Defects (Skip)

- `ObservableObject` / `@StateObject` / `NavigationView` on `ios_min: 15.0` or existing Combine modules.
- Soft-deprecated modifiers (`.foregroundColor`, `.cornerRadius`) causing no runtime failure.
- Missing adoption of `@Observable`, `@Entry`, or `ScrollPosition` when not required for correctness or disallowed by `ios_min`.
