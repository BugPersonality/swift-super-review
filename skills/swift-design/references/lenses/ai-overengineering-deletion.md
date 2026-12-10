# Lens: AI Overengineering & Deletion Test (`ai-overengineering-deletion`)

Catch AI-generated architectural bloat, unrequested scope, redundant internal guards, and speculative abstractions unjustified by `Task Scope Contract`, active memory (`active_rules_inline`), or real repo callsites.

## 1. Mandatory Deletion Test

For every newly introduced protocol, wrapper, factory, manager, config flag, helper file, or defensive branch, verify:
> **If this code is deleted or inlined into its single caller right now, which concrete `Task Scope Contract` requirement, real caller, root invariant, or test breaks?**

If nothing concrete breaks (beyond hypothetical future reuse), emit a finding with the minimal deletion/inlining fix.

## 2. Over-Engineering & Scope Patterns

1. **Single-implementation protocols & pass-through wrappers:**
   - New protocols (`protocol FooServicing`, `protocol FooMapperProtocol`) with one production conformance, zero test mocks in the repo, and no module boundary or sibling convention requiring them.
   - Pass-through `Coordinator` / `Interactor` / `Adapter` / `UseCase` / `Helper` layers forwarding 1:1 without owning state, transforming contracts, or hiding a real dependency boundary.
2. **Model & DTO over-complication:**
   - Splitting a compact payload or state into sprawling top-level DTOs, nested wrapper structs, or redundant state enums when closest siblings or `active_rules_inline` / `exemplars.md` use a compact shape (e.g., 1 root `Response` + `private extension`).
3. **Unrequested scope & drive-by churn:**
   - Features, feature flags, analytics, caching, retries, or fallback flows absent from `Task Scope Contract`. In `diff-only` mode, flag only provably dead code or unrelated drive-by rewrites without inventing requirements.
   - Narrating comments, empty `// MARK:` blocks, unrequested `// TODO` placeholders, and orphaned helpers left after iterative edits.
4. **System Boundary Rule (protect real boundaries, cut internal slop):**
   - *Keep genuine system-boundary checks:* required widget/contract root invariants (missing required root fields like `type` or `heading` → drop/hide widget), external API/BDUI decoding boundaries, deep links, and persistence migrations.
   - *Flag redundant internal guards & destructive over-checking:* duplicate `if`/`guard`/nil/`isEmpty` checks inside internal layers (`View`, `ViewModel`, `Mapper`) for invariants already guaranteed by Swift types or upstream validation; destructive whole-widget bailouts (`guard mapped.count == raw.count else { return nil }`) that contradict lossy element filtering (`@LossyArray` + `compactMap`) or treat forward-compatible `UNKNOWN` extra enum states as missing required root fields; and silent error swallowing (`try?`, empty `catch {}`, `return ""`).
5. **Type-system hacks:**
   - Rushed `@unchecked Sendable`, `AnyView`, or `as?` casts papering over a signature or data-shape issue one level up.

## 3. Proof & Anti-Dogmatism

- Cite: (1) offending symbol/lines, (2) repo grep proving single implementation/caller and zero test mocks, (3) `Task Scope Contract` or sibling/exemplar reference, and (4) the minimal simplification.
- Keep protocols genuinely mocked in tests or required by module dependency boundaries, real external root invariants, and established sibling patterns confirmed by `Zone Map` / [memory read contract](../shared/memory-read-contract.md) / [version gates](../shared/version-gates.md).
