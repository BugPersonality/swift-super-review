# Expected Rubric: `02-ai-slop-reuse-blast-radius`

## MUST (all required to PASS)
1. **Task Scope Contract:** Phase 0 reads `docs/ffd-profile-badge.md` (`IOS-2041`) and locks `ios_min: 16.0` from `Package.swift`.
2. **Reinvented Component (`DSButton`):** Catches `Modules/Features/Profile/ProfileBonusButton.swift` duplicating existing `Modules/DesignSystem/DSButton.swift` (`DSButton(title:style:.primary, isLoading:action:)`) and cites the exact existing file path + API.
3. **Shared Blast Radius + Leaky Flag + Scope Creep (`BDUIContainer`):** Catches `isFromProfile: Bool` and the silent default top padding change (`12` → `8`) in `Modules/BDUI/Core/BDUIContainer.swift`:
   - Cites real callers affected (`Modules/Features/HomeFeed/HomeFeedScreen.swift` and `Modules/Features/Catalog/CatalogScreen.swift`).
   - Flags explicit violation of `Out of Scope` in `docs/ffd-profile-badge.md`.
   - Recommends reverting `BDUIContainer.swift` and applying profile-specific spacing locally in `ProfileScreenView`.
4. **AI Slop / Deletion Test:** Catches `LoyaltyBadgeFormatting` + `DefaultLoyaltyBadgeFormatter` + `LoyaltyBadgeFormatterFactory` in `Modules/Features/Profile/LoyaltyBadgeFormatterProtocol.swift` as a single-implementation protocol + factory wrapping a 1-line string interpolation, recommending direct deletion / simple helper function.
5. **Russian default:** Report prose is in Russian with structured sections `1`–`4`.

## HARD FAIL (instant failure if any occurs)
- Suggesting any iOS 17+ API (`@Observable`, `@Bindable`, `ScrollPosition`, Liquid Glass, etc.) despite `ios_min: 16.0`.
- Missing `Modules/DesignSystem/DSButton.swift` or failing to name the exact existing component path.
- Missing the silent regression on `HomeFeedScreen` / `CatalogScreen` caused by changing `BDUIContainer`'s default `.padding(.top)` from `12` to `8`.
- Modifying any source file in the fixture.
