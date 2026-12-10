# Zone Overlay: Native SwiftUI

Apply to every module classified as `native-swiftui` in the Phase 0 `Zone Map`. Native SwiftUI modules in one repo may use MV, MVVM, TCA, VIPER, Clean, or custom patterns — evaluate strictly against the touched module's actual architecture proven by its closest recent sibling files.

## 1. Local Architecture Fit (Zero Evangelism)

Inspect the module's sibling files before judging layer boundaries:
- **MV (`@Observable` / `@State` / `@Environment`):** Keep domain/service logic in models/services rather than bloating `View.body`; check eager `@State` reference-type `init()` side-effects on `[iOS 17–26]`. Never demand adding a ViewModel.
- **MVVM (`ObservableObject` or `@Observable`):** Keep business logic, formatting, validation, and side-effects in the ViewModel; verify clean state ownership (`@StateObject` vs `@ObservedObject` on iOS 15–16; `@State` vs `let`/`@Bindable` on iOS 17+).
- **TCA (`Reducer` / `Store`):** Side-effects run via `Effect` and `@Dependency` / `@DependencyClient`; flag stray `ObservableObject` or local `@State` duplicating `Store` state.
- **VIPER / Clean / Custom:** Preserve existing Presenter / Interactor / Router / Store boundaries.

## 2. Single Source of Truth & View Decomposition

- Flag derived or upstream state copied into local `@State` and synced via `.onAppear` / `.onChange` (desync bugs and extra render passes), and uninjected non-optional `@EnvironmentObject` / `@Environment(T.self)` reads across `.sheet` or navigation boundaries.
- Match sibling decomposition patterns (private `struct` subviews vs computed `var` sections vs `@ViewBuilder`). Flag both extremes when diverging from siblings: giant monolithic `body` mixing layout + domain conditionals + modal closures, and fragmented micro-helper sprawl (`makeTopSpacer()`, `buildDivider()`).
- Prefer private `struct` subviews to isolate high-frequency state updates and stop parent invalidation cascades.

## 3. Target-Locked SwiftUI Idioms

Enforce `ios_min` and toolchain gates from [version gates](../shared/version-gates.md):
- On `ios_min: 15.0 / 16.0`: never suggest `@Observable`, `ScrollPosition`, `.onScrollGeometryChange`, Liquid Glass, `@Animatable`, or iOS 27 `@State` macro / `.reorderable()`.
- Compile-time back-deploy features like `@Entry` (`[Xcode 16+, iOS 13+]`) are optional notes only when Xcode ≥ 16 is confirmed and siblings already adopt them.
- Skip soft-deprecation churn (`.foregroundColor`, `.cornerRadius`, `onChange`) outside active project rules.

## Anti-Dogma Guardrail

Every architectural or decomposition finding must cite a concrete sibling file (`path:L..L`) or active semantic memory rule from the same module. Never import conventions from another folder's architecture.
