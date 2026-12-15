# Project Profile

## Target & Toolchain
- `ios_min`: "15.0"
- `swift_language_mode`: "5"
- `swift_strict_concurrency`: "targeted"
- `swift_approachable_concurrency`: "unset_inherited"
- `swift_default_actor_isolation`: "unset_inherited"

## Architectural Zones
- `Modules/DesignSystem/**`: `design-system` — shared spacing tokens (`DSSpacing`, `.dsPadding(...)`) and core UI primitives.
- `Modules/BDUI/Shared/**`: `bdui-shared` — shared BDUI DTOs, mappers (`ActionButtonMapper`), and optional visual renderers (`ActionButtonCardView`).
- `Modules/BDUI/Widgets/**`: `bdui` — server-driven widget mappers, ViewModels, and SwiftUI views.
