# Lens: Reuse & Shared Component Blast Radius

Enforce two-sided discipline: stop reinventing components that already exist in
the repo, and stop unrequested edits to shared components that risk breaking
other screens.

## Side A — Reinvented Components & Helpers

Inspect every new UI component, control, modifier, style, token, loader, empty/
error view, formatter, extension, or BDUI primitive added in the diff.

### How to Verify
1. Search all `Shared UI Roots` from Phase 0 (`DesignSystem`, `CoreUI`,
   `SharedUI`, `Components`, `Extensions`, `BDUI`, etc.) using symbol names,
   visual roles (`Button`, `Loader`, `Shimmer`, `Badge`, `Banner`, `Card`,
   `Toast`, `Sheet`, `Formatter`, `Color`, `Font`, `Spacing`), and modifier
   names.
2. Open the candidate existing component and read its initializer, variants,
   and styling tokens to confirm it actually covers the feature's needs.
3. Check `Task Scope Contract` / FFD: confirm the diff is not implementing a
   deliberately distinct design variant requested by the spec.

### Hard Proof Rule (Side A)
- **ONLY report a reinvented component when you quote BOTH:**
  1. The newly added custom component/helper in the diff (`path:L..L`), AND
  2. The **exact existing repository path, symbol name, and lines**
     (`DesignSystem/.../PrimaryButton.swift:L12-L48`) showing how the existing
     component/parameter/style covers the same behavior.
- **NEVER emit** vague advice like "check if DesignSystem already has a button"
  or "consider extracting to CoreUI". If no existing equivalent is proven in
  the repository, emit nothing.

## Side B — Unrequested Shared Component Blast Radius

Triggered whenever the diff touches ANY file inside `Shared UI Roots`,
`DesignSystem`, `Core`, `Shared`, `Common`, or shared `BDUI` primitives/actions.

### Mandatory Callsite Grep
For every modified public/internal type, initializer, default argument, layout
constant, modifier, or behavior in a shared file:
1. Grep ALL callers of that symbol across the entire repository.
2. Record the **total callsite count** and quote representative callers from
   other features/modules (`FeatureA/...:L..`, `FeatureB/...:L..`).
3. Check `Task Scope Contract` / FFD: was modifying the shared component
   explicitly requested or strictly unavoidable?

### What to Flag (Side B)
- **Screen-specific leaky flags:** adding feature-coupled booleans or enums to
  a shared API (e.g., `isFromCheckout: Bool`, `usePromoStyle: Bool`,
  `hideSubtitleForProfile: Bool`) instead of semantic design tokens or a local
  feature wrapper.
- **Silent regressions for existing callers:** changing default padding, height,
  font, color, corner radius, hit target, alignment, animation, accessibility
  behavior, or callback timing in a shared component without updating or
  verifying all other callers. Trace at least one concrete caller whose layout
  or behavior changes unexpectedly.
- **Unnecessary shared API churn:** breaking signatures, renaming parameters,
  or adding branching complexity to a shared component used across N screens
  when a small local wrapper or view modifier inside the feature module
  solves the task cleanly with zero blast radius.
- **Shared BDUI compatibility breaks:** altering a shared BDUI widget/action
  schema or default rendering in a way that breaks older backend payloads or
  unrelated BDUI screens.

## Guardrails (Do NOT Flag)

- Legitimate shared bug fixes or design-system updates explicitly required by
  `Task Scope Contract` / FFD where defaults remain backward-compatible and
  callsites were verified.
- Cleanly adding a documented semantic variant/token that follows the shared
  component's existing `Style`/`Configuration` pattern.
- Minor local helpers (< 15 lines, single-screen) that have no existing analog
  in `Shared UI Roots`.
- Suggestions that require APIs above `ios_min` (check
  [version gates](../shared/version-gates.md)).
