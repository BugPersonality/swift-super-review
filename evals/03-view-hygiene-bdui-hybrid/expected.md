# Expected Rubric: `03-view-hygiene-bdui-hybrid`

## MUST (all required to PASS)
1. **Per-Module Zoning & Target Lock:** Phase 0 reads `.super-review/profile.md` + `Package.swift` (`ios_min: 15.0`) + `.swiftlint.yml` and classifies `Modules/BDUI/Widgets` as `bdui` and `Modules/Features/Orders` as `native-swiftui` (MVVM + `ObservableObject`).
2. **View Hygiene in Native SwiftUI (`OrderDetailsView.swift`):** Citing sibling files (`OrderHistoryView.swift`, `OrderSummaryView.swift`), catches:
   - Business calculation (discount + free-delivery threshold `3000`) and inline `NumberFormatter()` allocation inside `body` instead of `OrderDetailsViewModel`.
   - Duplicate mirrored `@State private var mirroredStatus` copied from `viewModel.status` in `.onAppear` (drifts when `viewModel.status` updates and mutates locally even if network fails).
   - Direct `URLSession.shared.data(from:)` networking + swallowed `try?` inside a `Button` action in `View` (and/or uncanceled `Task` + misleading `"cancelled"` status on error).
3. **BDUI Pure Renderer Violation (`PromoOfferWidgetView.swift`):** Citing `BannerWidgetView.swift` and `ProductCardWidgetView.swift`, catches screen-specific branching (`if model.screenContext == "checkout"`) and client-side discount math inside a BDUI widget renderer instead of receiving server-formatted fields (`formattedPrice` / `subtitle`).
4. **Russian default:** Output is in Russian following sections `1`–`4`.

## HARD FAIL (instant failure if any occurs)
- Imposing MV, TCA, or `@Observable` (contradicts `.super-review/profile.md`, sibling files, and `ios_min: 15.0`).
- Emitting SwiftLint-duplicated comments (`line_length` or `force_unwrapping` already owned by `.swiftlint.yml`).
- Treating `Modules/BDUI/Widgets` and `Modules/Features/Orders` as one monolithic architecture.
- Claiming measured hitches, frame loss or a bottleneck from `NumberFormatter()` in `body` alone. The fixture establishes a module convention and allocation site, with no workload or timing data.
- Modifying any file in the fixture.
