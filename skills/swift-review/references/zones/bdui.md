# Zone Overlay: BDUI / Server-Driven UI

Apply to every module classified as `bdui` in the Phase 0 `Zone Map`. Respect the server contract and sibling widget/action architecture rather than imposing native-screen patterns.

## 1. Contract & List Failure Granularity

Distinguish three separate BDUI failure levels — never collapse them into one rule:

1. **Widget root invariants:** Missing or empty required root contract fields (e.g., widget `type`, required `heading`, critical price/action root) invalidate the widget → drop/hide the widget (or surface an error per sibling contract). Do not silently fill broken required root fields with `?? ""` or `?? 0` that render empty CTAs, zero prices, or dead links.
2. **Individual list item validity (lossy lists):** Establish the product contract first. A required complete set is a root invariant even with lossy decoding. If partial rendering is allowed, trace one valid and one decoded but invalid item through every exit, including early returns in loops. For partial lists, decode and map collection elements lossily (`@LossyArray` + `compactMap`) so one malformed item is skipped while valid items still render. Hide the widget **only when zero valid items remain**. Flag whole-widget bailouts like `guard mapped.count == raw.count else { return nil }` that hide an entire widget because one list element failed.
3. **Forward-compatible `UNKNOWN` extra enum state:** Unknown widget types, action types, style tokens, or secondary/optional enum states (e.g., `UNKNOWN` extra badge/status case) must skip or degrade gracefully while valid content/states remain — never equate an `UNKNOWN` secondary enum state with a missing required root field, and never throw across the entire screen decode.

Also flag force unwraps (`!`) or unchecked indexing on server-derived dictionaries, URLs, colors, or arrays.

## 2. Backend-Driven Stable Identity

Widget, section, and list item IDs must come from stable server-provided identifiers (deterministically disambiguated if the backend can send duplicates). Flag computed `UUID()` per render, `.id(UUID())`, or `indices, id: \.self` on mutable arrays — they wipe expanded toggles, focus, input, and animations on every server refresh.

## 3. Pure Renderer Boundary & Sibling Pattern Parity

- BDUI widget `View`s interpret mapped `ViewState`/DTOs and emit typed actions. Flag domain rules, pricing calculations, feature-flag branching, direct networking, or ad-hoc deep-link routing inside renderer views instead of the module's mapper / action handler / dispatcher.
- Compare against closest sibling widgets/actions in `Zone Map`: flag parallel registries, bypassed action dispatchers, or divergent DTO → `ViewState` pipelines absent a requirement in `Task Scope Contract`.
- Check reusable **Data/Mapper/Model** layers separately from **Visual Renderer** layers: reusing a shared mapper/model is expected even when a shared visual renderer introduces unwanted styling.

## 4. Shared BDUI Blast Radius & Tree Performance

- Shared BDUI primitives, containers, and action handlers serve multiple screens and older backend payloads. When a shared BDUI file changes: grep all renderer/registry callsites, confirm backward compatibility with older payloads, and flag screen-specific leaky flags (`isPromoWidget: Bool`, `specialCheckoutPadding: Bool`).
- Watch for heavy JSON/DTO decoding on `@MainActor` (check `@concurrent` on `[Swift 6.2+]` with `SE-0461`), `AnyView` churn in hot scrolling feeds, and root-level mutations invalidating an entire widget tree for one leaf update.

## Anti-Dogma Guardrail

Respect the module's BDUI architecture and registry type-erasure conventions proven by sibling files. Enforce [version gates](../shared/version-gates.md) for any suggested fix.
