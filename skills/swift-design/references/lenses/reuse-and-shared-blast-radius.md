# Lens: Reuse & Shared Blast Radius (`reuse-and-shared-blast-radius`)

Enforce two-sided discipline: reuse existing mappers, models, DesignSystem tokens, and UI components instead of reinventing them, and guard shared modules against unrequested edits with wide callsite blast radius.

## Side A — Reinvented Mappers, Tokens & UI Components

Inspect newly added UI controls, modifiers, badges, cards, loaders, sheets, formatters, extensions, spacing/color/font values, and BDUI mappers/models against `Shared UI Roots` and `components-index.md`.

### Separate Data/Mapper Compatibility from Visual Renderer Compatibility
Check both layers independently before judging reuse:
- **Data / Mapper / Model layer:** Reuse existing shared BDUI mappers and sub-element models even when the shared visual renderer does not match the design. Flag local reimplementations of a shared mapper/model whose contract already covers the payload.
- **Visual Renderer / View / Token layer:** Check `DesignSystem` tokens (spacing, color, typography) and shared UI components, honoring `active_rules_inline` from [memory read contract](../shared/memory-read-contract.md) (a generic proto `int32`/`Int` field never overrides DesignSystem spacing/style token rules). Do **not** flag a local custom `View` for avoiding a shared visual renderer that adds unwanted visual chrome (background fill, padding, border) incompatible with the spec — inspect the renderer source first.

### Hard Proof Rule (Side A)
Emit a reuse finding **only** when quoting BOTH:
1. The newly added code (`path:L..L`), AND
2. The **exact existing repository path, symbol name, and signature/lines** showing it covers the requirement cleanly on `ios_min` ([version gates](../shared/version-gates.md)).

Never emit speculative advice like "check if DesignSystem already has a button".

## Side B — Shared Component Blast Radius

Triggered whenever the diff touches any file in `Shared UI Roots`, `DesignSystem`, `Core`, `Shared`, `Common`, `BDUI/Core`, or shared service/analytics clients.

1. **Mandatory repo-wide callsite grep:** Find all usages of every modified public/internal symbol, default argument, layout constant, or BDUI primitive, recording callsite count and quoting affected screens/modules.
2. **What to flag:**
   - **Screen-specific leaky flags:** Feature-coupled parameters (`isCheckoutFlow: Bool`, `hideDividerForProfile: Bool`, `customTopPaddingForBanner: CGFloat?`) polluting a shared API instead of semantic tokens or a local feature wrapper.
   - **Silent caller regressions:** Changes to defaults (padding, font, height, hit-area, animation, color, callback order, nil/empty handling, or BDUI decoding) that unexpectedly change other callers (trace at least one concrete caller).
   - **Unnecessary shared edits / breaking API churn:** Modifying a shared component outside `Task Scope Contract` when a small local wrapper or additive extension solves the task with zero blast radius.

## Proof Requirement

- Side A: `[new code: file:lines]` + `[existing analog: file:lines]` + compatibility proof.
- Side B: `[shared edit: file:lines]` + `[affected callsites: file:lines]` + `[Task Scope Contract check]` + concrete regression or local alternative.
