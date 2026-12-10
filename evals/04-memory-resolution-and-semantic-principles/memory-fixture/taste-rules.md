# Project Taste Rules (Sample Local Memory Snapshot)

<!--
Resolved via List-First discovery from ~/.codex/swift-craft/<BASE>-<HASH6>/taste-rules.md
(worktree-safe via `git rev-parse --git-common-dir` SHA-256 when 2+ folders match).
All rules use semantic Scope matching (3rd-Widget Test): Anchors cite unrelated earlier widgets
and must NOT act as filename allowlists blocking `LoyaltyOfferWidget*`.
-->

## [swiftui-view]

### DesignSystem spacing tokens over raw numeric paddings
- **Scope:** `bdui · SwiftUI layout spacing from server payloads`
- **Rule:** Map server-provided spacing values to DesignSystem tokens via `DSSpacing` and `.dsPadding(...)` so widget spacing stays consistent with the design system grid.
- **Boundary:** A generic `Int32`/`Int` field in proto or DTO does NOT authorize raw `.padding(CGFloat(...))`; raw numeric padding is allowed only when a confirmed product spec, Figma spec, or verified backend contract explicitly mandates non-token pixel spacing.
- **Anchor:** `Modules/BDUI/Widgets/PromoBanner/PromoBannerWidgetView.swift`
- **Metadata:** `added: 2026-04`, `source: MR #412`

```swift
VStack(alignment: .leading, spacing: DSSpacing.s.rawValue) {
    content
}
.dsPadding(.vertical, DSSpacing.from(serverValue: dto.spacing))
.dsPadding(.horizontal, .l)
```

## [reuse]

### Split Data/Mapper reuse from Visual Renderer reuse
- **Scope:** `bdui · widget DTO→ViewState mappers`
- **Rule:** Reuse shared BDUI mappers and sub-element models (such as `ActionButtonMapper` and `ActionButtonModel`), evaluating Data/Mapper compatibility independently from Visual Renderer compatibility.
- **Boundary:** Keep reusing the shared mapper and model even when the shared visual renderer (`ActionButtonCardView`) does not fit the widget's visual layout (for example, unwanted card background or shadow). Write a local mapper only when the server contract cannot be expressed by the shared model. Applies to BDUI modules, not native SwiftUI screens.
- **Anchor:** `Modules/BDUI/Widgets/CatalogStrip/CatalogStripWidgetMapper.swift`
- **Metadata:** `added: 2026-04`, `source: MR #419`

```swift
let ctaButton = ActionButtonMapper.map(dto.ctaButton)
```

## [bdui-widget]

### Track click analytics before invoking navigation or action routing
- **Scope:** `bdui · clickable widget ViewModels / action handlers`
- **Rule:** Emit click analytics (`analytics.trackClick(...)`) before invoking navigation or deeplink routing (`router.open(...)`) so immediate screen transitions or widget dismissal cannot drop click telemetry.
- **Boundary:** Applies to BDUI widgets executing server-defined actions; native SwiftUI/UIKit screens follow their local module telemetry convention.
- **Anchor:** `Modules/BDUI/Widgets/OrderBanner/OrderBannerWidgetViewModel.swift`
- **Pitfall:** Calling `router.open(deeplink:)` before `analytics.trackClick(event:)` risks losing click telemetry when routing immediately tears down the host screen.
- **Metadata:** `added: 2026-04`, `source: MR #398`

```swift
public func didTapCTA() {
    guard let ctaButton = state.ctaButton else { return }
    analytics.trackClick(event: state.clickEvent)
    router.open(deeplink: ctaButton.deeplink)
}
```
