# Zone Overlay: Native SwiftUI

Apply to every module classified as `native-swiftui` in the Phase 0 `Zone Map`.
Native SwiftUI modules in the same repository may use different architectures
(MV, MVVM, TCA, VIPER, Clean, or custom) — **adapt strictly to the touched
module's actual pattern**, proven by its 3–5 sibling files.

## Zone-Specific Checks

### 1. Respect Local Module Architecture (Zero Evangelism)
Inspect the sibling files listed in `Zone Map` before judging layer boundaries:
- **MV (`@Observable` / `@State` / `@Environment`):** do NOT demand adding a
  ViewModel. Verify domain/service logic stays in model/service types rather
  than bloating `View.body`, and check `@State` reference-type `init()`
  side-effects on `[iOS 17–26]`.
- **MVVM (`ObservableObject` or `@Observable` ViewModel):** verify business
  logic, data formatting, validation, and side-effects live in the ViewModel
  (not `View.body`), and verify clean ownership (`@StateObject` vs
  `@ObservedObject` on iOS 15–16; `@State` vs `let`/`@Bindable` on iOS 17+).
- **TCA (`Reducer` / `Store`):** verify side-effects run exclusively via
  `Effect`, dependencies via `@Dependency` / `@DependencyClient`, and no stray
  `ObservableObject` or duplicate local `@State` mirrors `Store` state.
- **VIPER / Clean / Custom:** preserve the module's existing Presenter /
  Interactor / Router / Store boundaries verbatim.

### 2. State Ownership & Single Source of Truth
- Every mutable value must have one clear owner.
- Flag derived state copied into local `@State` and synchronized via
  `.onAppear` / `.onChange` (desync bugs and extra render passes).
- Flag `@ObservedObject var vm = VM()` inline instantiation (recreates VM on
  every parent re-render) and uninjected `@EnvironmentObject` /
  `@Environment(T.self)` reads that crash at runtime.

### 3. View Decomposition & Style Parity
- Match sibling files' extraction pattern (private `struct` subviews vs
  computed `var` sections vs `@ViewBuilder` helpers).
- Flag both extremes when diverging from siblings: giant monolithic `body`
  mixing layout + domain conditionals + modal closures, AND fragmented
  micro-method sprawl (`makeTopSpacer()`, `buildDivider()`).
- Prefer private `struct` subviews when isolating high-frequency state updates
  to stop parent `body` invalidation cascades.

### 4. Target-Locked SwiftUI Idioms
- Enforce `ios_min` from `Project Profile` and
  [version gates](../shared/version-gates.md):
  - On `ios_min: 15.0 / 16.0`: NEVER suggest `@Observable`, `ScrollPosition`,
    `.onScrollGeometryChange`, Liquid Glass, `@Animatable`, or iOS 27 `@State`
    macro / `.reorderable()`.
  - Compile-time back-deploy features like `@Entry` (`[Xcode 16+, iOS 13+]`)
    may be mentioned ONLY when Xcode ≥ 16 is confirmed AND sibling files
    already adopt it (never as a blocker).
  - Do NOT generate soft-deprecation churn (`.foregroundColor`,
    `.cornerRadius`, `onChange`) on untouched code or outside active rules.

## Anti-Dogma Guardrail

Every architectural or decomposition remark must quote at least one sibling
file (`path:L..L`) from the same module proving the local pattern. Never import
rules from a different folder's architecture.
