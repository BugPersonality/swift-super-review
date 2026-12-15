# Lens: Reuse & Shared Component Blast Radius

Enforce two-sided reuse discipline: reuse existing data/mapper models, tokens, and UI components instead of reinventing them, and guard shared modules against unrequested edits that risk regressions across other screens.

## Side A — Reinvented Mappers, Models, Tokens & UI Components

Inspect every newly added UI component, modifier, style, spacing/color/font token, formatter, extension, BDUI mapper, or sub-element model.

### Split Compatibility Check (Data/Mapper vs Visual Renderer)
Audit **Data / Mapper / Model** reuse separately from **Visual Renderer / View** reuse:
- **Data / Mapper / Model layer:** Reuse shared BDUI mappers and sub-element models (e.g., button, text, badge mappers) even when the shared visual renderer does not fit the target layout. Flag local reimplementations of an existing shared mapper/model whose contract already covers the payload.
- **Visual Renderer / View / Token layer:** Check `Shared UI Roots` and `components-index.md` for existing UI controls, modifiers, and DesignSystem spacing/color/font tokens (honoring `active_rules_inline` from [memory read contract](../shared/memory-read-contract.md) — a generic proto `int32`/`Int` field never overrides DesignSystem token rules). Do **not** flag a local custom `View` for avoiding a shared visual renderer that adds unwanted visual styling (background fill, container chrome, padding) incompatible with the spec — verify the renderer's source first.

### Hard Proof Rule (Side A)
Emit a reuse finding **only** when quoting BOTH:
1. The new code in the diff (`path:L..L`), AND
2. The **exact existing repository path, symbol name, and lines** proving the existing mapper, token, or component covers the requirement cleanly on `ios_min`. Include the verified initializer or method signature with argument labels and relevant option values in the report.

Emit nothing if no verified in-repo equivalent exists (never suggest speculative "check if DesignSystem has one" advice).

## Side B — Unrequested Shared Component Blast Radius

Runs whenever the diff modifies any file under `Shared UI Roots`, `DesignSystem`, `Core`, `Shared`, `Common`, or shared `BDUI` primitives/actions.

### Mandatory Callsite Grep
For every modified public/internal type, initializer, default argument, layout constant, modifier, or BDUI primitive:
1. Grep all callers across the repository, recording total callsite count and quoting affected callers from other features/modules.
2. Check `Task Scope Contract` to confirm whether editing the shared module was requested or unavoidable.

### What to Flag (Side B)
- **Screen-specific leaky flags:** Feature-coupled booleans/enums added to a shared API (`isFromCheckout: Bool`, `usePromoStyle: Bool`) instead of semantic design tokens or a local feature wrapper.
- **Silent caller regressions:** Changes to default spacing, sizing, typography, hit targets, animations, accessibility, callback order, or nil/empty handling that silently alter existing callers (trace at least one concrete affected caller).
- **Unnecessary shared API churn:** Breaking signatures or branching complexity in a widely used shared component when a small local wrapper/modifier solves the feature with zero blast radius.
- **Shared BDUI compatibility breaks:** Changes to shared BDUI widget/action schemas or default rendering that break older backend payloads or unrelated screens.

## Guardrails

- Accept explicitly scoped shared fixes or additive semantic tokens that preserve backward compatibility across callsites.
- Respect [version gates](../shared/version-gates.md) (`ios_min`) for every proposed replacement.
