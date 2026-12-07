# Project Profile

## Target & Toolchain
- `ios_min`: "15.0"
- `swift_language_mode`: "5"
- `swift_strict_concurrency`: "targeted"
- `swift_approachable_concurrency`: "unset_inherited"
- `swift_default_actor_isolation`: "unset_inherited"

## Architectural Zones
- `Modules/BDUI/**`: `bdui` — pure server-driven widget renderers (`Model -> View + onAction`), zero screen-specific branching or business calculations.
- `Modules/Features/Orders/**`: `native-swiftui` — MVVM (`ObservableObject` + `@StateObject`/`@ObservedObject`); View renders formatted `ViewModel` state only, no `NumberFormatter` / business math / `URLSession` in `View`.

## Linters (Do Not Duplicate)
- `.swiftlint.yml` enforces `line_length` and `force_unwrapping`.
