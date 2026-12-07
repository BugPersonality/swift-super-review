# Zone Overlay: BDUI / Server-Driven UI

Apply to every module classified as `bdui` in the Phase 0 `Zone Map`. Respect
the module's server contract and sibling widget/action architecture — never
force generic native-app patterns onto BDUI layers.

## Zone-Specific Checks

### 1. Forward-Compatible Decoding & Safe Fallbacks
- **Unknown widgets/actions/enums:** decoding a new backend widget type, action
  type, style token, or enum case must fall back safely (e.g., `.unknown`,
  skipped element, or no-op action with non-fatal logging) instead of throwing
  and failing the entire screen decode.
- **No silent corruption on required fields:** fallback safety applies to
  unknown/extensible schema extensions — do NOT silently swallow missing
  critical fields on known schemas with meaningless defaults (`?? 0`, `?? ""`)
  that display broken prices, empty CTAs, or wrong links.
- **Zero force unwraps (`!`)** on server-derived dictionaries, URLs, colors, or
  array indices.

### 2. Backend-Driven Stable Identity
- Widget, section, and list item IDs must derive from **stable server-provided
  identifiers** (with deterministic disambiguation if backend can send
  duplicates).
- Flag computed `UUID()` per render, `.id(UUID())`, or mutable array indices
  (`indices, id: \.self`) — they destroy widget state (expanded toggles, text
  input, timers, animations) on every server refresh or partial update.

### 3. Zero Business Logic in BDUI Renderer Views
- BDUI renderer/widget `View`s are pure visual interpreters of server-provided
  view models/DTOs plus typed action emitters.
- Flag domain rules, pricing calculations, feature-flag branching, direct
  network requests, or ad-hoc deep-link routing embedded inside a BDUI widget
  `View` instead of the module's mapper / action handler / dispatcher layer.

### 4. Preserve Existing Mapper, Registry & Action Pattern
- Compare against the 3–5 sibling widgets/actions listed in `Zone Map`.
- Flag new widgets or actions that invent a parallel registry, bypass the
  existing action dispatcher, or diverge from sibling DTO → ViewState mapping
  conventions without a requirement in `Task Scope Contract`.

### 5. Cross-Screen Shared BDUI Blast Radius
- Shared BDUI primitives, styles, layout containers, and action handlers render
  across **multiple backend-driven screens and older backend payload versions**.
- Whenever a shared BDUI file changes:
  1. Grep all renderer/registry usages in the repo.
  2. Verify backward compatibility with existing payload fields and defaults.
  3. Flag screen-specific leaky flags (`isPromoWidget: Bool`,
     `specialCheckoutPadding: Bool`) added to shared BDUI components.

### 6. BDUI Tree Performance
- Watch for heavy JSON/DTO-to-widget decoding on `@MainActor` (must run off
  main thread; check `@concurrent` on `[Swift 6.2+]`), excessive `AnyView`
  churn inside scrolling BDUI lists, and root-level state mutations redrawing
  the entire widget tree when only one leaf widget changes.

## Anti-Dogma Guardrail

Do NOT recommend replacing the BDUI architecture with native screens, nor
demand removing BDUI type-erasure required by the module's existing widget
registry (verify siblings first). Respect [version gates](../shared/version-gates.md).
