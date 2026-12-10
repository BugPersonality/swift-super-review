# Project Taste Rules (Active Memory for Eval 05)

## [swiftui-view]

### DesignSystem spacing tokens over raw numeric paddings
- **Scope:** `bdui · SwiftUI layout spacing from server payloads`
- **Rule:** Map server-provided spacing fields to DesignSystem tokens (`DSSpacing` + `.dsPadding(...)`) instead of raw `.padding(CGFloat(...))`.
- **Boundary:** A generic `Int32`/`Int` field in proto does NOT authorize raw `.padding(CGFloat(...))` unless a confirmed product spec, Figma spec, or verified backend payload explicitly requires non-token pixel values.
- **Anchor:** `Modules/BDUI/Widgets/HelpList/HelpListWidgetView.swift`
- **Metadata:** `added: 2026-04`

```swift
VStack(alignment: .leading, spacing: DSSpacing.m.rawValue) {
    content
}
.dsPadding(.top, .m)
.dsPadding(.horizontal, .m)
```
