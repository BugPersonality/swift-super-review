# Pre-Delivery Self-Check (Step 4)

Run every gate below against your actual `git diff` and newly created files **before** handing
off to the user. Fix any real failure in code immediately — never deliver known violations with
an apology.

References:
- [Version gates & Hard iOS Target Lock](shared/version-gates.md)
- [Project memory contract](shared/project-memory.md)
- [Codex orchestration harness](shared/codex-harness.md)
- [Spec Gate template](spec-gate-template.md)

## 1. Hard iOS Target Lock & Concurrency Safety
- [ ] **Zero APIs above `ios_min`:** verify every SwiftUI/UIKit/Foundation/Concurrency API against
  [version gates](shared/version-gates.md) (when `ios_min` is `15.x`–`16.x`: zero `@Observable`,
  `@Bindable`, `.environment(Model.self)`, SwiftData, `ScrollPosition`, `.onScrollGeometryChange`,
  `.navigationTransition(.zoom)`, Liquid Glass, `Task.immediate`, `Observations`, `@Animatable`,
  or iOS 27 APIs unless inside an explicit `#available` branch matching repo practice).
- [ ] **Concurrency flag alignment:** matches detected `SWIFT_APPROACHABLE_CONCURRENCY` and
  `SWIFT_DEFAULT_ACTOR_ISOLATION` (no noisy redundant `@MainActor` if `explicit_on(MainActor)`;
  no heavy CPU/decoding/IO left silently on `@MainActor`; no `@unchecked Sendable` or
  `nonisolated(unsafe)` without proven synchronization).
- [ ] **iOS test target lock:** zero Swift Testing Exit Tests (`#expect(processExitsWith:)`) in
  any iOS test target.

## 2. Learned Style (`taste-rules.md`) & Golden Exemplar Match
- [ ] **Active `taste-rules.md` verified:** every loaded `❌ / ✅` rule for the task's canonical
  tags (`[dto]`, `[bdui-widget]`, `[swiftui-view]`, `[uikit-hybrid]`, `[architecture]`, `[reuse]`,
  `[scope]`, `[naming]`, `[tests]`) is satisfied line-for-line (with `ios_min` taking priority if
  a conflict exists).
- [ ] **Skeletal match to Golden Exemplar / siblings:** file layout, `// MARK:` ordering, DTO
  nesting (e.g., `1 root Response + private extension` nested submodels rather than N top-level
  response structs), DI, localization, and naming match the opened exemplar(s).
- [ ] **Zero alien architecture:** no MVVM forced into an MV module, no TCA outside TCA, no native
  SwiftUI shortcuts breaking BDUI widget/action contracts.

## 3. Reuse & Zero Shared Blast Radius
- [ ] **Zero reinvented components:** every new view, button, badge, shimmer/loader, empty/error
  state, modifier, token, formatter, or BDUI primitive has no verified equivalent in
  `components-index.md` or `shared_ui_roots` (`DesignSystem`, `SharedUI`, `BDUI/Core`, `Extensions`).
- [ ] **Verified reused APIs:** every reused component/helper symbol and parameter exists verbatim
  in the files inspected in Step 1.
- [ ] **Protected files untouched:** every path listed under «Общие компоненты / файлы, которые НЕ
  трогаем» in the approved Spec Gate has **zero** diff.
- [ ] **Approved shared edits safe (if any):** backward-compatible defaults, zero screen-specific
  leaky flags (`isFromCheckout`, `usePromoStyle`), existing callsites unbroken.

## 4. View Hygiene & State / Lifecycle Correctness
- [ ] **Pure `View`:** zero domain/pricing/eligibility/routing math, zero inline date/currency/
  regex formatting, zero direct networking or DTO mapping inside `View.body` or view helpers.
- [ ] **Zero duplicate/mirrored `@State`:** no copying ViewModel/Store/input props into local
  `@State` synced via `.onAppear`/`.onChange`.
- [ ] **Clean decomposition:** neither a monolithic `body` nor fragmented 2–4 line AI helper
  sprawl (`makeTopSpacer()`, `buildSubtitle()`); matches sibling view decomposition.
- [ ] **Lifecycle & memory hygiene:** no uncanceled `.onAppear { Task { ... } }`, no side effects
  in `View.init`, stable `ForEach` IDs (no `UUID()` in `body`), proper `[weak self]` where
  escaping closures / Combine sinks can retain `self`, and safe BDUI fallback decoding.

## 5. Deletion Test, Complexity Parity & Auto-Verify (Zero AI Slop)
- [ ] **Complexity parity with Golden Exemplar / siblings:** branch count (`if`/`guard`/`switch`),
  struct/enum/protocol count, and LOC match the simplicity of the opened exemplar/sibling for
  comparable work — zero extra defensive checks, redundant `guard`s, or over-complicated models
  absent in project code.
- [ ] **Zero 1-impl protocols:** no `protocol FooServicing` with one conformance and zero test
  doubles (unless required by the opened exemplar / module boundary).
- [ ] **Zero wrapper sprawl & speculative code:** no pass-through `Manager`/`Helper`/`Factory`/
  `Adapter` layers, unused generics, speculative feature flags/analytics, swallowed errors
  (`try?` / empty `catch {}` hiding failures), dead code, narration comments, or unrequested
  `// TODO` placeholders.
- [ ] **Automatic local verify passed:** if `auto_verify_tools` (`swiftlint`, `swiftformat`,
  `swift-format`) matched repo configs in Step 0, file-scoped lint ran on changed `.swift` files
  and all reported violations are fixed.
- [ ] **Zero drive-by edits:** `git diff` contains ONLY lines required by the approved Spec Gate,
  respects `.swiftlint.yml` / `.swiftformat`, and creates zero config/memory files in the work
  repo.

## 6. Optional Fresh Read-Only Critic (`> ~150` Changed LOC)

For larger or multi-file changes, spawn **1 fresh read-only Codex child** per
[the Codex harness](shared/codex-harness.md) (omit model/effort overrides so it inherits the
active session model and effort; omit `agent_type`):

- **Pass only:** exact `git diff` + touched file paths, Phase 0 `Context Packet`, opened Golden
  Exemplar path(s), loaded `taste-rules.md` excerpt, [version gates](shared/version-gates.md),
  and this `self-check.md`.
- **Ask for:** verified violations only, each with `path:L..L` proof and concrete minimal fix,
  covering Gates 1–5 above (no nitpicks, no suggestions above `ios_min`, no linter duplicates).
- **Act:** verify each reported item against source, fix genuine catches before Step 5 handoff,
  and close the finished child.
