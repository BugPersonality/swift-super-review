# Lens: View Layer Boundaries (`view-layer-boundaries`)

Catch polluted presentation layers (`SwiftUI View`, BDUI renderers, UIKit `UIView`): leaked business logic, inline data formatting/mapping, duplicated state, incoherent decomposition, and deviations from active semantic memory rules.

**Calibration first:** Enforce `active_rules_inline` and matched live `exemplars.md` from [memory read contract](../shared/memory-read-contract.md) (prioritizing `source: MR #...` rules; generic proto `int32`/`Int` never overrides DesignSystem token rules), and inspect closest recent sibling files in the touched module plus active linter configs.

## 1. Business Logic, Formatting & Dependency Propagation Inside `View`

- Direct networking, persistence reads/writes, domain math (discounts, eligibility, permissions, feature-flag rules), or complex DTO → UI mapping inside `body`, `init`, or button closures when sibling screens isolate them in `ViewModel` / `Store` / `Reducer` / `Presenter` / `Mapper`.
- **BDUI renderer boundary:** BDUI views render mapped `ViewState` and emit typed actions. Flag screen-specific business branching (`if screenId == "checkout"`), hardcoded rules, or `static`/ad-hoc renderer instantiation inside a `View` when sibling `ViewState`s pass pipeline renderers from parent ViewModels.
- Inline date, currency, pluralization, or complex attributed-string assembly inside `body` when siblings format display strings in a ViewModel/Mapper/Formatter layer.

## 2. State Pollution & Duplicate Source of Truth

- Copying `ViewModel`/`Store`/BDUI fields into local `@State` and manually syncing via `.onChange` / `.onAppear` (creates desync bugs and extra render passes).
- Storing derived values as mutable `@State` instead of `let` / computed properties / `ViewState` fields, or scattering mutually exclusive screen states across contradictory `@State` booleans (`isLoading`, `isError`, `showEmpty`, `showRetry`) where siblings use a single enum state.

## 3. Decomposition Parity

- **Monolithic `body`:** Deep nesting interleaving layout, domain conditionals, modals, and event handlers where sibling views separate named subviews or `@ViewBuilder` sections.
- **Fragmented micro-helper sprawl:** Splitting simple layouts into a maze of trivial `makeTitle()` / `spacerView` helpers or passing 7+ parameters to a private method instead of a compact `private struct` subview (which also bounds SwiftUI invalidation).

- For changed controls, verify VoiceOver still exposes each action and label, including wrapped controls and loading states. Trace Dynamic Type and long localized text through narrow or resized layouts. Report concrete content loss or blocked interactions. Request runtime confirmation when source evidence is insufficient.

## 4. Non-Defects (Skip)

- Formatting, whitespace, line length, and import sorting owned by configured `SwiftFormat` / `swift-format` / `SwiftLint`.
- Ephemeral UI-only `@State` (focus, accordion expansion, press animation, local scroll state) even in strict MVVM/TCA modules.
- Direct calls to `@Observable` services inside `View` in a module confirmed to use MV architecture.
- Suggestions violating `ios_min` in [version gates](../shared/version-gates.md).
