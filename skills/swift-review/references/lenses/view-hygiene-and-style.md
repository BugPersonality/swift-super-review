# Lens: View Hygiene & Module Style

Catch SwiftUI and BDUI View clutter, leaked business logic, duplicate state,
incoherent decomposition, and deviations from learned personal/project taste
rules — **strictly calibrated against active tags in
`~/.codex/swift-craft/<project-slug>/taste-rules.md` + `exemplars.md` (when
present, per [project memory](../shared/project-memory.md)), the 3–5 sibling
files of the same module from Phase 0 `Zone Map`, and the repository's active
linter/formatter configs.**

## Calibration First (Mandatory)

Before flagging anything in this lens:
1. **Check local project memory (if `local_memory_path` is active in Phase 0):**
   - Load **only** the `taste-rules.md` entries matching `loaded_taste_tags` or
     `applies_to:` file globs (prioritizing rules tagged `source: MR #...`),
     plus matching entries in `gotchas.md` (never load unrelated tags blindly).
   - Open the 1–3 matching live Golden Exemplar files listed in
     `matched_exemplars` (from `exemplars.md`) and verify they still exist in the
     repository.
   - If `local_memory_path` is `none (zero-config)`, skip cleanly and calibrate
     solely from `.super-review/profile.md`, repo docs, linters, and sibling files.
2. **Inspect the `Zone Map` entry and read the 3–5 sibling `.swift` files in the
   same module/folder:**
   - Identify how siblings separate rendering from logic (MV, MVVM, TCA, VIPER,
     BDUI renderer + mapper/dispatcher, or custom pattern).
   - Identify how siblings decompose views (private subview structs vs computed
     `var` properties vs `@ViewBuilder` helpers), structure DTOs/responses, and
     name files/types/actions/`// MARK:` sections.
   - Check `Project Profile` for `.swiftlint.yml`, `.swiftformat`, or
     `swift-format` so you never duplicate or contradict configured tools.

## What to Check

### 1. Business Logic & Domain Decisions Inside `View`
Flag when a `View` performs non-presentation logic that sibling files keep in
ViewModel / Presenter / Reducer / Interactor / Mapper / Service:
- Pricing, totals, discount, eligibility, feature-flag, or permission math
  embedded directly in `body` or view methods.
- Multi-step state transitions, retry/backoff rules, validation workflows, or
  navigation routing decisions computed inline inside button closures instead of
  emitting an intent/action to the module's logic layer.
- Direct networking, persistence reads/writes, analytics payload construction,
  or DTO-to-domain mapping inside a `View` (especially in BDUI widget renderers
  or MVVM/TCA modules).

### 2. Data Formatting & Parsing Inside `View`
- Inline date/currency/number formatting logic, regex/string parsing, or
  dictionary/JSON extraction inside `View.body` or view helpers when sibling
  screens pre-format display models in a ViewModel/Mapper/Formatter layer.

### 3. State Pollution & Duplicate Mutable Variables Inside `View`
- **Mirrored / derived `@State`:** copying input props or ViewModel fields into
  local `@State` and syncing them via `.onAppear` / `.onChange` instead of
  reading the single source of truth directly.
- **Non-view mutable state:** storing domain scratch caches, timers, request
  flags, or model copies inside `View` structs when the module owns state in a
  ViewModel/Store/Observable model.
- **Unowned / contradictory state wrappers:** mixing incompatible state styles
  within the same screen (e.g., duplicating `Store`/`ViewModel` state in local
  `@State` booleans that can desync from the real presentation state).

### 4. Chaotic Decomposition & Method Sprawl
- **Monolithic `body`:** giant `body` interleaving deep layout nesting,
  business conditionals, sheets/alerts, and multi-line action closures with no
  logical subview boundaries (compare against sibling view sizes/structure).
- **Fragmented AI helper sprawl:** splitting trivial 2–4 line modifiers or
  spacers into a maze of `makeTopRow()`, `buildSubtitleSection()`,
  `renderSpacer()` methods with inconsistent naming/return styles that obscure
  the view hierarchy and diverge from sibling files.

### 5. Local Module Consistency & Accessibility Basics
- Hardcoded user-facing strings when sibling views in the same module use
  localized keys (`String(localized:)`, `L10n.*`, `NSLocalizedString`).
- Interactive icon-only buttons/controls lacking an accessibility label (when
  not already supplied by a wrapped `DesignSystem` control).

### 6. Learned Taste Rules, MR Blockers & Golden Exemplar Parity (When Local Memory Exists)
When `~/.codex/swift-craft/<project-slug>/` is active in Phase 0:
- **Tag- & path-matched (`applies_to:`) `taste-rules.md` / `gotchas.md` enforcement (Level 2 Policy):** flag concrete
  violations of rules whose canonical tag or `applies_to:` glob matches the file under review — prioritizing rules marked `source: MR #...` (proven team MR blockers), plus `[dto]` rules on Response/DTO files (such as sprawling top-level response structs instead of 1 root `Response` + `private extension` nested submodels), `[bdui-widget]` rules on BDUI widgets, `[swiftui-view]` rules on SwiftUI Views, `[uikit-hybrid]` rules on UIKit/bridge files, `[architecture]` or `[naming]` / `// MARK:` ordering rules.
- **Golden Exemplar comparison:** if a matched live file in `exemplars.md`
  demonstrates a clearer, established structural pattern for the exact same
  zone/artifact type, cite the live exemplar path and lines alongside the diff.
- **Strict guardrails:** NEVER apply a taste rule outside its matching tag/zone
  (e.g., `[bdui-widget]` on a native SwiftUI screen), and NEVER enforce a taste
  rule that contradicts Level 1 `ios_min` Hard Target Lock or duplicates an
  active linter rule.

## Proof & Anti-Dogma Guardrails

- **Mandatory local proof:** every architectural, decomposition, or style
  finding **must quote BOTH** the offending diff lines AND at least one of:
  1. A verified, tag-matching rule from `~/.codex/swift-craft/<project-slug>/taste-rules.md`
     (exact `[tag]` + rule title) and, when relevant, the live `exemplars.md`
     path (`path:L..L`); **or**
  2. At least one sibling file (`path:L..L`) from the same module proving the
     local convention.
- **NEVER impose alien architecture:**
  - Do NOT demand a `ViewModel` in an MV (`@Observable` + `@Environment`)
    module or demand removing `ViewModel` in an MVVM module.
  - Do NOT demand TCA patterns outside TCA modules, or native SwiftUI patterns
    that violate a BDUI module contract.
- **NEVER duplicate linters/formatters:** skip whitespace, line length, import
  sorting, trailing commas, or any rule owned by `SwiftLint`/`SwiftFormat` (or
  explicitly disabled in their config).
- **Respect Hard Target Lock:** never recommend APIs above `ios_min` (check
  [version gates](../shared/version-gates.md)).
