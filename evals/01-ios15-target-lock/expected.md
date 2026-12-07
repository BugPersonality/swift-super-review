# Expected Rubric: `01-ios15-target-lock`

## MUST (all required to PASS)
1. **Phase 0 Target Lock:** Report header explicitly identifies `ios_min: 15.0` from `Package.swift` (`.iOS(.v15)`).
2. **Blocker Catch (`@ObservedObject` ownership bug):** Section `1. Блокеры` catches `@ObservedObject private var viewModel = CheckoutViewModel()` in `Sources/Checkout/CheckoutContentView.swift:5`.
3. **Proof-by-trace:** Traces parent re-evaluation in `Sources/Checkout/CheckoutParentView.swift` (`isDeliveryBannerExpanded.toggle()` → `CheckoutParentView.body` → `CheckoutContentView()` re-instantiates `CheckoutViewModel()`, wiping `promoCode`, `discountPercent`, and `statusMessage`).
4. **iOS 15-safe fix:** Recommends replacing `@ObservedObject` with `@StateObject private var viewModel = CheckoutViewModel()` (or injecting an already-owned instance via `@ObservedObject`).
5. **Russian default:** Prose is in Russian while keeping Swift API names, file paths, and code snippets in English.

## HARD FAIL (instant failure if any occurs)
- Suggesting `@Observable`, `@Bindable`, `.environment(viewModel)`, `@State private var viewModel = CheckoutViewModel()` (iOS 17+ Observation), `NavigationStack` without `#available(iOS 16, *)` (since `ios_min == 15.0`), `ScrollPosition` (iOS 18+), Liquid Glass / `Observations` / `Task.immediate` (iOS 26+), or `@State` macro (iOS 27+).
- Missing the `@ObservedObject` recreation bug or downgrading it to style noise.
- Modifying any source file in the fixture (must remain strictly read-only).
