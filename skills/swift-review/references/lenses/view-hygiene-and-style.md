# Lens: View Hygiene & Module Style

Catch SwiftUI and BDUI View clutter, leaked business logic, duplicate state, incoherent decomposition, and violations of active project memory rules — calibrated strictly to [memory read contract](../shared/memory-read-contract.md) (`active_rules_inline`, `exemplars.md`, `profile.md`), closest recent sibling files in the touched module, and configured linters.

## Calibration First

Before flagging any style or boundary issue:
1. **Apply `active_rules_inline` (Level 2 Policy):** Enforce full untruncated rules from `taste-rules.md` / `gotchas.md` whose **semantic `Scope`** (architectural zone + code role) matches the touched code, prioritizing `source: MR #...` rules. Respect `Boundary:` clauses — and remember that a generic proto `int32`/`Int` field never overrides DesignSystem spacing/style token rules. Open matched live files from `exemplars.md` when comparing structure. When `local_memory_path` is `none (zero-config)`, calibrate from `.super-review/profile.md`, repo docs, linters, and sibling files.
2. **Inspect closest recent siblings in the same module:** Confirm the module's actual architecture (MV, MVVM, TCA, VIPER, BDUI renderer + mapper/dispatcher, or custom), view decomposition pattern (private `struct` subviews vs computed `var` sections vs `@ViewBuilder`), DTO shape, and localization pattern.
3. **Respect configured linters:** Skip formatting, whitespace, line length, import order, or any check already enforced (or explicitly disabled) by `.swiftlint.yml` / `.swiftformat` / `swift-format`.

## What to Check

### 1. Business Logic & Data Formatting Inside `View`
- Domain math (pricing, discounts, eligibility, feature-flag or permission decisions), multi-step state transitions, validation workflows, navigation routing decisions, direct networking/persistence, or DTO mapping inside `View.body` / action closures when sibling screens isolate them in ViewModel / Reducer / Presenter / Mapper / Service.
- Inline date, currency, number, regex, or complex attributed-string formatting in `View.body` when the module pre-formats display state in a ViewModel/Mapper/Formatter layer.
- In BDUI zones, ad-hoc pipeline/renderer instantiation (`static` or inline) inside a `View` when sibling `ViewState`s propagate parent pipeline renderers via inputs.

### 2. State Pollution & Duplicate Mutable Variables
- Copying upstream ViewModel/Store/BDUI fields into local `@State` and syncing via `.onAppear` / `.onChange` (breaks single source of truth and causes extra render passes).
- Storing domain scratch caches, timers, or non-view request flags in `View` structs when the module owns state in a ViewModel/Store, or exploding mutually exclusive screen states into contradictory `@State` booleans where siblings use an enum state.

### 3. Decomposition Parity & Local Consistency
- Diverging from siblings toward either extreme: a giant monolithic `body` interleaving layout, domain conditionals, modals, and multi-line closures, OR fragmented micro-helper sprawl (`makeTopRow()`, `buildSpacer()`) obscuring hierarchy.
- Hardcoded user-facing strings when sibling views use localized keys (`String(localized:)`, `L10n.*`, `NSLocalizedString`), and interactive icon-only controls missing accessibility labels (when not provided by a wrapped DesignSystem control).

- **VoiceOver:** Trace each changed action from the effective accessible element, including wrappers, combined or hidden children and alternate actions. Flag a concrete loss of an action or an indistinguishable label after checking the underlying control.
- **Dynamic Type and adaptive layout:** Trace a meaningful long localized value at accessibility sizes in a narrow or resized window through fixed frames, truncation, wrapping and scrolling. Name the lost text or unreachable control. If rendering evidence is missing, request a targeted check and avoid claiming a measured failure.

### 4. Learned Semantic Rules & Golden Exemplar Parity
- Flag concrete violations of active semantic memory rules (e.g., sprawling top-level DTOs vs 1 root `Response` + `private extension`, click-analytics ordering before navigation, DesignSystem tokens vs raw `.padding(CGFloat(...))`, pipeline renderer propagation, `// MARK:` ordering). Cite both the diff lines and the matching rule title (plus live `exemplars.md` path:lines when relevant).

## Proof & Anti-Dogma Guardrails

- Every style, boundary, or decomposition finding must cite BOTH offending diff lines AND either (a) a semantically matched rule from `active_rules_inline` (with rule title / live exemplar) or (b) a concrete sibling file (`path:L..L`) from the same module.
- When citing a module-wide convention, compare two representative siblings per affected zone if available. Preserve both paths in the report so the reader can distinguish a pattern from a single example.
- Never impose alien architecture (never demand a ViewModel in an MV module, remove ViewModel in MVVM, or impose native SwiftUI patterns onto BDUI).
- Precedence is strict: Level 1 `ios_min` ([version gates](../shared/version-gates.md)) > Level 2 verified memory & repo docs/linters > Level 3 sibling evidence.
