# Local Memory Templates (`~/.codex/swift-craft/<project-slug>/`)

Canonical starter structures for `bootstrap`, `rebuild`, and incremental updates (`from-diff`, `from-mr`, `note`, `compact`).

> **Zero-footprint & language note:** write all files strictly outside the work repository in `~/.codex/swift-craft/<project-slug>/` and only after explicit user confirmation. Keep schema keys (`Scope`, `Rule`, `Boundary`, `Anchor`, `Pitfall`, `added`, `source`) and Swift symbols/snippets in English; write rule prose and user-facing drafts in **Russian** unless the user works in another language. If `profile.md` is missing during `bootstrap` or `rebuild`, draft it from the facts in [phase0-profile.md](../references/shared/phase0-profile.md) (matching `$swift-profile-init`).

---

## 1. `exemplars.md`

```markdown
# Golden Exemplars — <project-name>

> Live reference files in the work repository. `$swift-craft` opens matching exemplars before writing code; review skills check structure and local idioms against them. Verify paths with `$swift-learn compact` or `rebuild`.

## BDUI (`[bdui-widget]`)
- **`Modules/BDUI/Widgets/PromoBanner/PromoBannerWidgetView.swift`** — `[bdui-widget]`, `[swiftui-view]`
  - Reference BDUI widget: stable backend ID, pure view rendering with `private extension` subviews, DesignSystem spacing tokens.
  - Unknown actions and list elements degrade gracefully without collapsing the root widget.

## DTO & Mapping (`[dto]`)
- **`Features/Profile/Data/ProfileResponse.swift`** — `[dto]`
  - Single root `ProfileResponse: Decodable` with nested models in `private extension`; mapping lives in `ProfileMapper`, not `init(from:)`.

## Native SwiftUI (`[swiftui-view]`, `[architecture]`)
- **`Features/Profile/Presentation/ProfileScreenView.swift`** — `[swiftui-view]`, `[architecture]`
  - Consistent `// MARK:` ordering, state owned by `ViewModel`, formatting kept outside `body`, DesignSystem components reused directly.

## UIKit Hybrid (`[uikit-hybrid]`)
- **`LegacyUIKit/Checkout/CheckoutHostingController.swift`** — `[uikit-hybrid]`
  - Clean `UIHostingController` / `UIViewRepresentable` lifecycle, `weak` delegates, zero retain cycles.

## Tests (`[tests]`)
- **`Features/Profile/Tests/ProfileViewModelTests.swift`** — `[tests]`
  - Behavioral tests against real state transitions and lightweight stubs without iOS Exit Tests.
```

---

## 2. `taste-rules.md`

````markdown
# Personal Taste Rules — <project-name>

- **Target Lock (`ios_min`):** `<X.Y>` *(every Swift snippet strictly obeys `ios_min`)*
- **Schema:** semantic `Scope` + positive `Rule` + explicit `Boundary` + optional illustrative `Anchor` / positive-only Swift snippet / 1-line `Pitfall` + `added: YYYY-MM` (and `source: MR #...` for team review gates).
- **Loading:** skills match rules semantically by architectural zone and code role, then load full untruncated rule text into `active_rules_inline`.

---

## [dto]

### One root Response with nested models in `private extension`
- **Scope:** `networking & bdui · Decodable API/widget response DTOs`
- **Rule:** Declare one root `struct ...Response: Decodable` and group nested sub-models in a `private extension` so payload types stay co-located without polluting module scope.
- **Boundary:** Applies to feature-scoped responses; promote a sub-model to top-level only when shared across multiple endpoints or packages.
- **Anchor:** `Features/Profile/Data/ProfileResponse.swift`
```swift
struct CatalogResponse: Decodable {
    let title: String
    let items: [Item]
}

private extension CatalogResponse {
    struct Item: Decodable { let id: String; let price: Decimal }
}
```
- **added:** `2026-12` · **source:** `MR #412`

---

## [bdui-widget]

### Evaluate shared Mapper/Data reuse separately from View/Renderer reuse
- **Scope:** `bdui · widget DTO→ViewState mappers`
- **Rule:** Reuse shared BDUI sub-element mappers and data models whenever the server contract matches, evaluating mapper/model compatibility independently of visual renderer compatibility.
- **Boundary:** Still reuse the shared mapper/model when a custom View layout prevents using the shared renderer; write a local mapper only when the server contract cannot map into the shared model. Does not apply to non-BDUI modules.
- **Anchor:** `Modules/BDUI/Widgets/PromoBanner/PromoBannerWidgetMapper.swift`
- **added:** `2026-12`

### Map server spacing fields to DesignSystem tokens
- **Scope:** `bdui · SwiftUI layout spacing from server payloads`
- **Rule:** Map server-driven padding and spacing fields through DesignSystem token helpers (e.g., `.dsPadding(...)`) so widget spacing follows the design system.
- **Boundary:** A generic `int32`/`Int` field in proto/DTO never permits raw `.padding(CGFloat(...))`; use raw values only when an explicit product spec, Figma, or confirmed backend payload mandates arbitrary pixel offsets.
- **Anchor:** `Modules/BDUI/Widgets/PromoBanner/PromoBannerWidgetView.swift`
- **added:** `2026-12`

### Forward-compatible unknown fallback at BDUI decoding boundaries
- **Scope:** `bdui · server widget and action decoders`
- **Rule:** Decode unknown backend widget types and actions into a safe `case unknown` fallback at the external decoding boundary so new server capabilities never break older app builds.
- **Boundary:** Applies strictly at external BDUI decoding boundaries; do not propagate speculative defensive fallbacks through internal View/ViewModel layers.
```swift
enum WidgetAction: Decodable {
    case openURL(URL)
    case unknown

    init(from decoder: Decoder) throws {
        let container = try decoder.singleValueContainer()
        if let url = try? container.decode(URL.self) { self = .openURL(url) }
        else { self = .unknown }
    }
}
```
- **Pitfall:** Checking `mapped.count == raw.count` on lossy server arrays collapses the entire widget when one element is skipped.
- **added:** `2026-12`

---

## [swiftui-view]

### Keep `View.body` purely declarative with prepared `ViewState`
- **Scope:** `swiftui · screen and widget Views`
- **Rule:** Prepare formatted strings, flags, and derived values in `ViewModel` / `ViewState` and extract subviews into `private extension` with `// MARK:` so `body` stays fast to read and diff.
- **Boundary:** Pure leaf formatting wrappers without business logic may format inline when local siblings do the same.
```swift
struct SummaryCardView: View {
    let state: SummaryCardState
    let onAction: () -> Void

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            headerView
            actionButton
        }
    }
}
```
- **added:** `2026-12`

---

## [uikit-hybrid]

*(Populate only when the repository contains UIKit / `UIHostingController` / `UIViewRepresentable` hybrid modules.)*

---

## [architecture]

### Fire click analytics before invoking navigation actions
- **Scope:** `bdui · clickable widget ViewModels and action handlers`
- **Rule:** Dispatch click analytics strictly before triggering navigation or route handlers so screen dismissal or route handoff never drops the metric.
- **Boundary:** Applies to BDUI widgets and action handlers with server-driven navigation; native SwiftUI/UIKit screens follow their module's established analytics pipeline.
- **added:** `2026-12`

---

## [reuse]

### Check `components-index.md` and `DesignSystem` before writing custom controls
- **Scope:** `all UI modules · reusable controls, badges, loaders, and modifiers`
- **Rule:** Reuse existing `DesignSystem`, `SharedUI`, and `BDUI/Core` components directly or via thin feature-local wrappers instead of duplicating controls.
- **Boundary:** Keep screen-specific behavior in the feature module rather than adding one-off boolean flags to shared component APIs unless the task explicitly requires changing the shared component.
- **added:** `2026-12`

---

## [scope]

### Direct concrete types without single-implementation protocols
- **Scope:** `feature & widget modules · internal mappers, helpers, and services`
- **Rule:** Write direct `struct` / `final class` types and trust Swift's type system across internal layers; introduce a protocol only for a real second implementation, cross-module boundary, or test I/O seam.
- **Boundary:** Follow an established module template when sibling files genuinely require a DI protocol for unit test substitution.
- **added:** `2026-12`

---

## [naming]

*(Capture durable naming and `// MARK:` conventions not already enforced by `.swiftlint.yml`.)*

---

## [tests]

*(Capture unit/snapshot test conventions, stub styles, and async verification patterns compatible with iOS test targets.)*
````

---

## 3. `components-index.md`

```markdown
# Reusable Components Index — <project-name>

> One line per verified reusable component in `shared_ui_roots`. `$swift-craft` checks this catalog before designing new UI; review skills use it to catch reinvented controls. Open the cited file to verify APIs before reusing.

## DesignSystem
- `DSButton` — `Modules/DesignSystem/Buttons/DSButton.swift` — DesignSystem consumers · primary/secondary button with loading state and style tokens.
- `DSBadgeView` — `Modules/DesignSystem/Badges/DSBadgeView.swift` — status/discount badge using system typography and semantic colors.
- `DSShimmerModifier` — `Modules/DesignSystem/Modifiers/DSShimmerModifier.swift` — standard skeleton loading modifier.

## SharedUI & Extensions
- `AsyncImageCard` — `Modules/SharedUI/Media/AsyncImageCard.swift` — cached remote image view with placeholder and error fallback.
- `CurrencyFormatting` — `Modules/SharedUI/Formatting/CurrencyFormatting.swift` — unified currency formatter (call from `ViewModel`/`Mapper`).

## BDUI Core
- `BDUIActionDispatcher` — `Modules/BDUI/Core/BDUIActionDispatcher.swift` — central dispatcher for server actions and analytics.
- `BDUIContainerView` — `Modules/BDUI/Core/BDUIContainerView.swift` — shared widget container spacing/background (high blast radius).
```

---

## 4. `gotchas.md` (Optional)

```markdown
# Project Gotchas & MR Traps — <project-name>

> Non-inferable project traps and recurring MR blockers that sibling files and linters do not make obvious. Keep entries lean and revoke resolved traps in `$swift-learn compact` or `rebuild`.

- **Scope:** `bdui · new widget registration` · **Rule:** Register the widget with its stable backend ID to preserve identity. **Boundary:** Applies to registry-backed widgets only. · `added: 2026-12` · `source: MR #389`
- **Scope:** `checkout · SwiftUI presentation layer` · **Rule:** Rely on the coordinator's non-empty `cartId` guarantee to avoid duplicate guards. **Boundary:** Validate other entry points at their own boundaries. · `added: 2026-12` · `source: MR #418`
```
