# Lens: Module & Zone Coherence (`module-zone-coherence`)

Verify that changes fit the **real architecture of each touched zone** and preserve module dependency boundaries in heterogeneous iOS codebases (coexisting BDUI, native SwiftUI MV/MVVM/TCA/VIPER, and legacy UIKit).

## 1. Per-Zone Conformance (Zero Architectural Evangelism)

Resolve each file's zone from Phase 0 `Zone Map` and active semantic rules in [memory read contract](../shared/memory-read-contract.md), judging it strictly against its own zone:

- **`bdui` zone:**
  - Preserve the module's `DTO/Schema → Mapper/Parser → ViewModel/State → Widget View` flow and widget/action registration.
  - Keep screen-specific domain types out of shared `BDUI/Core` or `BDUIComponents`.
  - Route actions and navigation through the existing `ActionHandler` / `Router` rather than global singletons or direct UIKit controller calls from a widget.
- **`native-swiftui` zone (MV / MVVM / TCA / VIPER / Clean):**
  - *MVVM:* keep domain logic out of `View`; avoid introducing parallel TCA-style reducers.
  - *TCA:* run side-effects via `Effect` and `@Dependency`; avoid stray `ObservableObject`s or singletons bypassing `Store`.
  - *MV:* avoid artificial single-screen `ViewModel` wrappers contradicting sibling screens.
  - Never criticize the module's chosen architecture itself.
- **`uikit-hybrid` zone:**
  - Respect the existing `Coordinator` / `Router` / `UINavigationController` graph; flag nested `NavigationStack` inside `UINavigationController` producing double navigation bars or split ownership.

## 2. Module Boundaries & Dependency Direction

1. **UI framework leakage into lower layers:** Importing `SwiftUI` or `UIKit` inside `Domain`, `CoreModels`, `Networking`, or `Analytics` solely for `Color`, `CGFloat`, or `UIImage` instead of platform-agnostic tokens/models.
2. **Unplanned feature-to-feature imports:** `FeatureB` directly importing `FeatureA` instead of using a shared interface/contract/router per `Package.swift`, `Project.swift`, or `ARCHITECTURE.md`.
3. **Excessive `public` API surface:** Marking internal helpers, DTOs, or implementation details `public` without an external module caller.
4. **Hidden `.shared` singletons:** Calling global singletons directly inside business logic in a module that injects dependencies via `init`, DI container, `@Dependency`, or `@Environment`.

## 3. Proof Requirement

Cite: (1) offending file and lines, (2) confirmed module zone (`profile.md`, `active_rules_inline`, `Package.swift`/`Project.swift`, or concrete sibling files), and (3) the violated boundary plus the minimal fix within the module's current architecture and `ios_min` ([version gates](../shared/version-gates.md)).
