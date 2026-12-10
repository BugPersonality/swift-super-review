# Distillation Rubric (`$swift-learn`)

Quality bar for every `$swift-learn` mode (`bootstrap`, `from-diff`, `from-mr`, `note`, `compact`, `rebuild`). Memory exists to make generated Swift code simpler, cleaner, and aligned with real team MR gates — never noisier or overfitted to one ticket.

Use alongside [project-memory.md](shared/project-memory.md), [version-gates.md](shared/version-gates.md), and [memory-templates.md](../assets/memory-templates.md).

## 1. The 3rd-Widget Test

Run every candidate change, MR remark, or note through this filter before proposing a new rule:

1. **Check existing memory first:** scan all existing entries in `taste-rules.md` and `gotchas.md` across every tag. If a rule already expresses the principle but failed to fire because its `Scope` was too narrow (e.g., locked to specific filenames) or its `Boundary` left a loophole, propose **widening or clarifying that existing rule** rather than creating a duplicate.
2. **Discard one-off task contracts and noise:** drop anything that will not transfer cleanly to future work:
   - Single-ticket business contracts (e.g., "PromoBanner requires non-empty `title`", specific copy, feature flags, promo URLs, one-off layout numbers). Those belong in the task plan, never in permanent memory.
   - Generic repository overviews or obvious conventions immediately visible in any sibling file.
   - Mechanical formatting and rules already enforced by `.swiftlint.yml`, `.swiftformat`, `.swift-format`, or `.editorconfig`.
   - Ordinary typos, missing imports, or one-off compile fixes.
   - Rules that push speculative defensive clutter (`guard`/`if` fallbacks for impossible internal states, 1-impl protocols, wrapper sprawl). Validate strictly at system boundaries (external API/BDUI JSON, deep links, raw user input, migrations); inside application layers, trust Swift types.
   - Anything violating `ios_min` or platform constraints in [version-gates.md](shared/version-gates.md).
3. **Generalize incident → transferable principle (`Из правки → Принцип`):** lift the concrete edit into an architectural principle that will fire cleanly on a **3rd unseen widget or feature in another package with completely different filenames**. Never hardcode today's widget or screen name into `Scope` or `Rule`.
4. **Show transparent Russian abstraction diff (`Из правки → Принцип`):** before saving, show how each concrete edit was lifted into a reusable principle alongside a brief line listing discarded one-off items, so the user can approve or tighten the generalization in seconds.

## 2. Abstract Semantic Rule Format

Preserve the 5 backward-compatible filenames in `~/.codex/swift-craft/<project-slug>/` (`profile.md`, `taste-rules.md`, `exemplars.md`, `components-index.md`, `gotchas.md`) and assign each rule in `taste-rules.md` to exactly one of the 9 canonical tags:

`[dto]` · `[bdui-widget]` · `[swiftui-view]` · `[uikit-hybrid]` · `[architecture]` · `[reuse]` · `[scope]` · `[naming]` · `[tests]`

Structure every rule with semantic intent rather than filename allowlists:

- **`Scope:`** semantic architectural zone + code role (e.g., `bdui · widget DTO→ViewState mappers`, `bdui · SwiftUI layout spacing from server payloads`, `bdui · clickable widget ViewModels / action handlers`). Never write a filename allowlist; cite a concrete module path only as a rare exception for an isolated legacy module.
- **`Rule:`** positive target + engineering why in one clear directive.
- **`Boundary:`** when NOT to apply and what overrides. Use `Boundary` both to protect other zones (e.g., native SwiftUI/UIKit modules) and to close real loopholes — explicitly state that a generic numeric type in a proto/DTO schema (`int32`/`Int`) never overrides DesignSystem spacing/style token rules unless an explicit product spec or confirmed backend payload requires raw values.
- **`Anchor:`** *(optional)* one live repo file or symbol as an illustration — illustrative only, never a matching filter.
- **Positive Swift snippet** *(optional)*: concise, idiomatic Swift code obeying `ios_min` ([version-gates.md](shared/version-gates.md)). **Hard ban:** keep Swift snippets strictly positive-only — never embed negative/forbidden code or commented-out anti-patterns inside fenced Swift blocks.
- **`Pitfall:`** *(optional)* one concise prose line **only** when a failure mode is non-obvious from `Rule` + `Boundary` (e.g., `mapped.count == raw.count` hiding an entire widget when a single lossy list item fails). Omit when `Rule` + `Boundary` already make the target unambiguous.
- **Metadata:** `added: YYYY-MM`, plus `source: MR #...` whenever distilled from team review.

### Examples

````markdown
### One root Response with nested models in `private extension`
- **Scope:** `networking & bdui · Decodable API/widget response DTOs`
- **Rule:** Declare one root `struct ...Response: Decodable` and group nested sub-models in a `private extension` to keep the module namespace clean and co-locate payload types.
- **Boundary:** Applies to feature-scoped responses; promote a model to top-level only when reused across multiple endpoints or packages.
- **Anchor:** `Features/Profile/Data/ProfileResponse.swift`
```swift
struct ProfileResponse: Decodable {
    let header: Header
    let badges: [Badge]
}

private extension ProfileResponse {
    struct Header: Decodable { let title: String }
    struct Badge: Decodable { let id: String; let text: String }
}
```
- **added:** `2026-12` · **source:** `MR #412`
````

````markdown
### Map server spacing fields to DesignSystem tokens
- **Scope:** `bdui · SwiftUI layout spacing from server payloads`
- **Rule:** Map server-driven padding and spacing fields to DesignSystem token helpers (e.g., `.dsPadding(...)` / `DSSpacing`) so widget rhythm stays aligned with the design system.
- **Boundary:** A generic `int32`/`Int` field in proto/DTO never permits raw `.padding(CGFloat(...))`; use raw values only when an explicit product spec, Figma, or confirmed backend payload mandates arbitrary pixel offsets. Does not apply outside DesignSystem-backed views.
- **Anchor:** `Modules/BDUI/Widgets/PromoBanner/PromoBannerWidgetView.swift`
- **added:** `2026-12`
````

## 3. Incremental Patch Discipline & Cross-Tag Coherence

- **Incremental patches by default:** in `from-diff`, `from-mr`, and `note`, apply surgical additions, merges, or targeted replacements to `taste-rules.md` and `gotchas.md` — never silently drop previously confirmed rules or `source: MR #...` provenance. Full rewrites happen only in explicit `rebuild` with a transparent Russian migration report.
- **Cross-tag conflict check:** before proposing any rule, inspect **all** tags in `taste-rules.md` and `gotchas.md` for contradictions across zones. Merge overlapping rules, replace superseded preferences openly, or disambiguate via `Scope` / `Boundary`.
- **Keep tags lean:** treat stale, overfitted, or friction-inducing rules like dead code. When a tag grows crowded or rules overlap, consolidate or revoke low-value entries rather than piling on new lines.

## 4. Escalation Ladder (Chronically Violated Rules)

When generated code repeatedly breaks an active rule, escalate in order:

1. **Positive snippet + tighter `Boundary`:** replace vague prose with a concrete positive Swift snippet (obeying `ios_min`) and explicitly close the loophole in `Boundary`.
2. **Golden Exemplar `Anchor:`:** add the user's cleanest live repo file to `exemplars.md` and reference it in the rule's `Anchor:` so `$swift-craft` opens a real exemplar before editing.
3. **Deterministic linter handoff:** for syntactic or mechanical rules (banned modifiers, forbidden calls, naming patterns), output a ready-to-paste `.swiftlint.yml` `custom_rules` snippet in chat for the user to adopt manually (**never edit `.swiftlint.yml` inside the work repo**), then remove the prose duplicate during `compact`.
