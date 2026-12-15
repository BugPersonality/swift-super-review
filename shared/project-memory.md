# Project Memory Authoring & Compaction (`~/.codex/swift-craft/<project-slug>/`)

`swift-super-review` stores personal, project-scoped style memory strictly **outside** the work repository so corporate/team repos remain untouched. This spec governs `$swift-learn` and `$swift-profile-init`. All user-facing previews, diffs, migration reports, and questions are strictly in **Russian** (keeping Swift symbols, paths, and snippets in English) unless the user requests another language.

## 1. Zero-Footprint Guarantee

- **Default memory directory:** `~/.codex/swift-craft/<project-slug>/`.
- Never create, modify, stage, commit, or add `.gitignore` entries inside the work repository for local memory files (`profile.md`, `exemplars.md`, `taste-rules.md`, `components-index.md`, `gotchas.md`).
- **Sole opt-in exception:** `$swift-profile-init --in-repo` may write a team-shared `.super-review/profile.md` inside the work repo only when explicitly requested and approved by the user.
- **Zero-config fallback:** If no memory directory exists, review and craft skills operate cleanly from manifests, linters, and local sibling files.

## 2. Exact Project Identity & Migration

Follow [Phase 0 §0.3](phase0-profile.md) for identical precedence on read and write. Only `<BASE>-<HASH6>` is eligible, even if a single different directory exists. A changed hash or legacy `<BASE>` requires explicit binding before import. Never infer a move from a similar name. In `$swift-learn rebuild` preview a merge into the exact target, preserve existing rules and provenance, resolve conflicts explicitly and leave the old directory intact. Recheck the target after approval.

## 3. Backward-Compatible 5-File Schema

Preserve these exact filenames so existing project memory migrates cleanly in place:

```text
~/.codex/swift-craft/<project-slug>/
├── profile.md           # iOS target lock, toolchain, concurrency states, zones, shared_ui_roots, linters
├── exemplars.md         # Live repo paths to Golden Exemplars + brief rationale (never paste full source)
├── taste-rules.md       # Semantic rules under the 9 canonical tags
├── components-index.md  # Reusable symbols and verified capabilities by module
└── gotchas.md           # Optional: concise non-inferable project/MR traps
```

- **`profile.md`:** `ios_min` Hard Target Lock, `build_sdk`, `swift_compiler`, `xcode_min`, `swift_language_mode`, 3-state concurrency flags (`SWIFT_STRICT_CONCURRENCY`, `SWIFT_APPROACHABLE_CONCURRENCY`, `SWIFT_DEFAULT_ACTOR_ISOLATION`), build systems, dependency checkout roots, module zones (`bdui`, `native-swiftui`, `uikit-hybrid`), `shared_ui_roots`, `blast_radius_watch`, linters, stack, and documented exceptions.
- **`exemplars.md`:** Live relative path, zone/tags, code role and the specific convention worth copying (e.g. how a widget passes an action to its owner). Note material exceptions. Verify paths before citing. An example demonstrates a pattern, never a blanket mandate.
- **`components-index.md`:** One line per verified reusable symbol, including module-local helpers. Record symbol, relative declaration path, capability, usable scope and relevant variants or constraints. Verify the declaration and a real call site when available. Distinguish shared mapping from rendering. Keep the index a search aid, not a second API specification.
- **`gotchas.md`:** Keep each non-inferable trap short. Include semantic `Scope`, positive `Rule` with the failure it prevents, explicit `Boundary`, date and any MR source. Preserve existing short entries until a confirmed update.

## 4. `taste-rules.md`: Canonical Tags & Abstract Semantic Schema

Group rules under the **9 canonical tags**:
- `[dto]` — `Decodable`/`Codable` responses, nested `private extension` submodels, DTO→domain mappers
- `[bdui-widget]` — Server-Driven / BDUI schemas, lossy lists, widget mappers, renderers, action dispatchers
- `[swiftui-view]` — SwiftUI `View` structure, `body` decomposition, state ownership, View vs logic boundary
- `[uikit-hybrid]` — `UIViewController`, `Coordinator`, `UIHostingController`, `UIViewRepresentable`, AutoLayout bridges
- `[architecture]` — module boundaries, DI wiring, layer ownership (MV / MVVM / TCA / VIPER / custom)
- `[reuse]` — `DesignSystem` / `SharedUI` / `BDUI/Core` reuse, separate mapper vs renderer reuse, blast-radius discipline
- `[scope]` — diff minimalism, Deletion Test, System Boundary Rule, avoiding speculative abstractions
- `[naming]` — type/file/method/action naming, `// MARK:` ordering, localization keys
- `[tests]` — `XCTest` / `Swift Testing` conventions, deterministic async tests, test doubles

Write every rule in the **abstract semantic schema** (replacing legacy filename allowlists and mandatory negation lines):
- **`Scope:`** Semantic architectural zone + code role (e.g., `bdui · widget DTO→ViewState mappers`). Never write a filename allowlist; a path qualifier is permitted only as a rare legacy-module exception.
- **`Rule:`** Positive target directive + concise engineering why.
- **`Boundary:`** When NOT to apply and what overrides it. Explicitly close loopholes where needed (e.g., a generic proto `int32`/`Int` field never overrides DesignSystem spacing/style tokens without explicit spec/Figma or confirmed payload proof).
- **`Anchor:`** Optional live illustrative file/symbol in the repo (orientation only — never a glob filter).
- **Optional snippet & `Pitfall:`:** Short **positive-only** Swift snippet obeying `ios_min` and optional 1-line `Pitfall:` only when the failure mode is non-obvious from `Rule`. **Hard guardrail:** never embed `// ❌` bad-code lines inside fenced Swift code blocks.
- **Metadata:** `added: YYYY-MM`, optional `source: MR #...`.

## 5. Distillation Discipline (3rd-Widget Test & Incremental Patching)

Learning must keep generated code simpler and closer to real MR expectations:
1. **Check existing memory first:** If a rule already exists but failed to fire because its `Scope` was too narrow or its `Boundary` left a loophole, widen or tighten the existing rule instead of adding a duplicate.
2. **Discard one-off task contracts:** Facts tied to one screen or ticket (e.g., "PromoBanner requires non-empty `title`") stay in the task plan, never in permanent memory.
3. **Pass the 3rd-Widget Test (`Из правки → Принцип`):** Abstract each concrete edit into a transferable principle that fires naturally on a third unseen widget in another package with unrelated filenames, without naming today's widget in `Scope` or `Rule`. Show the Russian `Из правки → Принцип` transformation in the confirmation diff.
4. **High-signal, boundary-aware content only:** Never store linter-owned formatting, generic repo overviews, textbook Swift facts, or defensive internal `guard`/`if` clutter (validate at system boundaries; trust Swift types inside internal layers). Scan across all tags and `gotchas.md` for contradictions before proposing a rule.
5. **Incremental patch discipline:** Update `taste-rules.md` and `gotchas.md` via surgical additions, merges, or replacements without dropping confirmed rules. Reserve full consolidation/rewrites for explicit `$swift-learn rebuild` after user confirmation. Keep tags lean by merging overlaps, generalizing filename-list smells, and pruning dead or noisy rules during `$swift-learn compact`.

## 6. Policy Precedence

1. **Level 1 — Hard Target Lock & Platform Safety ([version-gates.md](version-gates.md)):** `ios_min`, compiler concurrency flags, and the iOS Exit Tests ban. Never overridden by memory or exemplars.
2. **Level 2 — Verified Project & Personal Policy:** `~/.codex/swift-craft/<project-slug>/{profile.md,taste-rules.md,gotchas.md}`, optional `.super-review/profile.md`, repo docs (`AGENTS.md`, `ARCHITECTURE.md`), and active linters/formatters. Generic proto `int32`/`Int` fields never override DesignSystem token rules.
3. **Level 3 — Local Sibling Evidence:** verified exemplars and current siblings in the same role and module. An index entry alone proves neither applicability nor availability.

## 7. Skill Write-Authority Boundaries

| Skill(s) | Work Repository | `~/.codex/swift-craft/<project-slug>/` |
| :--- | :--- | :--- |
| `$swift-review`, `$swift-defects`, `$swift-design`, `$swift-perf`, `$swift-tests` | **Read-only** | **Read-only** during review; confirmed-only Batch Inline Learning Footer writes **only after** explicit user approval |
| `$swift-craft` | **Write Swift app code only after Spec Gate approval** (never writes config/memory files) | **Read-only** during implementation; confirmed-only Batch Inline Learning Footer writes **only after** explicit user approval |
| `$swift-learn` | **Read-only** (never writes inside work repo) | **Write only after** showing Russian diff/preview and receiving explicit user approval |
| `$swift-profile-init` | **Read-only by default** (writes `.super-review/profile.md` only on explicit `--in-repo` + approval) | **Write `profile.md` only after** showing Russian draft and receiving explicit user approval |
