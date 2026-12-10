# Version Gates & Hard iOS Target Lock (iOS 15–27 / Swift 5.9–6.4)

## Hard Target Lock (Level 1 — Never Overridden)

Every finding, recommendation, and Swift snippet must obey the module's detected `ios_min` and Swift/Xcode toolchain from [phase0-profile.md](phase0-profile.md):

- **No APIs above `ios_min`:** Do not suggest, require, or emit runtime APIs introduced after `ios_min` unless the target code is already inside an explicit `#available(iOS X, *)` branch for `>= X`.
- **Strict iOS 15–16 Lock:** When `ios_min` is `15.x` or `16.x`, all iOS 17+ runtime idioms are forbidden — do not suggest `@Observable`, `@Bindable`, `.environment(Model.self)`, SwiftData, `ScrollPosition`, `.onScrollGeometryChange`, `.navigationTransition(.zoom)`, Liquid Glass, `Task.immediate`, `Observations`, `@Animatable`, or iOS 27 APIs. Target real iOS 15–16 APIs (`@StateObject`/`@ObservedObject`, Combine, `Task`, `NavigationView` on 15 / `NavigationStack` on 16+, `UIHostingController`, `UIViewRepresentable` + `Coordinator`).
- **Enforcement:** Any candidate claim or Fix Sketch violating Hard Target Lock is an automatic `falls` in Challenger Line 5 — even if a stale memory rule or exemplar suggests it.

## Compile-Time vs Runtime SDK Gates

Distinguish **compiler/toolchain-gated** features (back-deployable) from **runtime SDK-gated** features (strictly locked by `ios_min`).

### A. Compile-Time / Back-Deployable Features (Toolchain-Gated)

Suggest only when Phase 0 confirms the required toolchain and the idiom fits local module style:

| Feature | Toolchain Gate | Runtime Back-Deploy | Notes / Traps |
| :--- | :--- | :--- | :--- |
| `@Entry` macro (`EnvironmentValues`, `Transaction`, `FocusedValues`) | Xcode 16+ / Swift 6.0+ | Back-deploys to **iOS 13** | **Exception:** `ContainerValues` itself is runtime-gated **`[iOS 18+]`**. |
| `SWIFT_STRICT_CONCURRENCY`, `sending` (`SE-0430`), `@isolated(any)` (`SE-0431`), Typed Throws (`SE-0413`) | Swift 6.0+ / Xcode 16+ | Compile-time / back-deploys | Avoid Typed Throws on evolving public/resilient API boundaries. |
| `SWIFT_APPROACHABLE_CONCURRENCY` (`SE-0461` `NonisolatedNonsendingByDefault` + `@concurrent`, `SE-0470`, `SE-0401`, `SE-0434`, `SE-0418`) | Swift 6.2+ / Xcode 26+ | Compile-time semantics | Independent of `SWIFT_DEFAULT_ACTOR_ISOLATION`. Under `explicit_on`, `nonisolated async` inherits the caller actor — offload heavy CPU/IO with `@concurrent`. |
| `SWIFT_DEFAULT_ACTOR_ISOLATION` (`SE-0466`, `MainActor` vs `nonisolated`) | Swift 6.2+ / Xcode 26+ | Compile-time semantics | Under `explicit_on(MainActor)`, omit redundant `@MainActor`; instead catch heavy CPU/IO silently running on the main actor. |
| `Span` (`SE-0447`), `InlineArray` (`SE-0453`), `[N of T]` (`SE-0483`) | Swift 6.2+ | Target-dependent stdlib | Suggest only on verified hot-path allocation bottlenecks when toolchain + target allow. |
| `@inline(always)` (`SE-0496`), `@c` | Swift 6.3+ | Compile-time | Low-level / FFI / hot-path only. |
| `async defer` (`SE-0493`), noncopyable `for-in`, `anyAppleOS`, `@diagnose` | Swift 6.4+ / Xcode 27+ | Compile-time | Confirm toolchain before suggesting `async defer` cleanup refactors. |

### B. Runtime SDK-Gated Features (Strictly Locked by `ios_min`)

| Minimum `ios_min` | Runtime-Gated APIs & Idioms (No Back-Deploy) | Non-Obvious Traps When Gate Is Met |
| :--- | :--- | :--- |
| **iOS 15+** | `.task` / `.task(id:)`, `.foregroundStyle(_:)`, `.formatted(...)`, `UIImage.preparingForDisplay()` / `byPreparingForDisplay()`, `async/await` | `.task` re-fires on tab/navigation reappearance; `.onAppear { Task { ... } }` leaks uncanceled work; `NavigationView` stays required when `ios_min == 15`. |
| **iOS 16+** | `NavigationStack`, `NavigationSplitView`, `UICollectionView`-backed `List`, `.clipShape(RoundedRectangle(...))` | `.navigationDestination` inside `List`/`LazyVStack`/`ForEach` duplicates registrations and breaks transitions. |
| **iOS 17+** | `@Observable`, `@Bindable`, `.environment(model)`, `@Environment(Model.self)`, `withObservationTracking`, `containerRelativeFrame`, 2-arg `.onChange(of:) { old, new in }`, SwiftData 1.0 | **iOS 17–26 eager `@State` init trap:** `@State private var vm = VM()` invokes `VM.init()` on every parent re-evaluation (never put side effects or heavy work in `init`). Non-optional `@Environment(VM.self)` crashes if uninjected. `withObservationTracking` fires once on `willSet`. `@ModelActor` created on `@MainActor` contends with the main thread. |
| **iOS 18+** | `ScrollPosition`, `.scrollPosition(_:)`, `.onScrollGeometryChange`, `.onGeometryChange`, `.navigationTransition(.zoom)`, `Tab` API, `ContainerValues`, `@Environment(\.appearsActive)`, `Synchronization.Mutex`, SwiftData `#Index`/`#Unique` | Replace `GeometryReader` + `PreferenceKey` layout loops with `.onGeometryChange` only when `ios_min >= 18`. |
| **iOS 26+** | `Task.immediate` (`SE-0472`, no back-deploy), `Observations` (`SE-0475`, no back-deploy), Liquid Glass (`.glassEffect`, `GlassEffectContainer`, `.buttonStyle(.glass)`, `.tabBarMinimizeBehavior`), native `WebView`/`WebPage`, rich `TextEditor(AttributedString)`, `@Animatable`/`@AnimatableIgnored` (no back-deploy), `FoundationModels`, `@Model` inheritance | `Task.immediate` runs synchronously until the first `await` (reentrancy hazard). Liquid Glass: keep `.glassEffect()` off content/list rows, avoid oversized `GlassEffectContainer`, supply a hit-test shape, respect `accessibilityReduceTransparency`/`ReduceMotion`. Check `SystemLanguageModel.default.availability` before calling `FoundationModels`. |
| **iOS 27+** | `@State` macro (true lazy reference allocation, strict `init`), unified `ContentBuilder`, `.reorderable()` / `.reorderContainer(for:)`, `.swipeActionsContainer()`, `ToolbarOverflowMenu`, `.alert(error:)`, `AsyncImage(request: URLRequest)`, `ReadableDocument`/`WritableDocument`/`Document`, auto-resizable iPhone apps, mandatory `UISceneDelegate` | Manual `_prop = State(initialValue:)` in custom `init` breaks lazy macro semantics. Hardcoded `UIScreen.main.bounds` / fixed portrait width breaks auto-resizing. Missing `UISceneDelegate` in UIKit/hybrid apps is a blocker on iOS 27+. `.reorderable()` in `LazyVStack` still lacks `List` cell recycling. |

## Platform Constraint: Swift Testing Exit Tests

**Swift Testing Exit Tests (`#expect(processExitsWith:)`, Swift 6.2+ / Xcode 26+) DO NOT RUN on iOS Simulator or physical iOS devices.** They rely on `posix_spawn` child processes, which the iOS sandbox forbids (supported only on macOS, Linux, Windows, FreeBSD, OpenBSD).
- **Hard Ban:** Never suggest or require Exit Tests in iOS app or iOS framework test targets (valid only in macOS-host CLI/package targets or guarded by `#if os(macOS)`).
- Keep `XCTest` valid for `XCUITest`, `measure(metrics:)` performance tests, and Objective-C test targets.
