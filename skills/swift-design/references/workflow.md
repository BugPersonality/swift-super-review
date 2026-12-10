# Workflow: `$swift-design`

Orchestrator playbook. Load **only** the active host harness — [codex-harness.md](shared/codex-harness.md) in Codex CLI/App OR [freehand-harness.md](shared/freehand-harness.md) in FreeHand (never both) — inheriting the session model and reasoning effort unless explicitly overridden. Load each phase's shared reference only when that phase runs.

Strip caller-supplied architectural opinions or severity guesses before briefing readers; preserve only target scope, optional ticket/FFD/spec, language override (default: **Russian**), and explicit model/concurrency overrides.

## 1. Phase 0 — Context, Memory & Git Index Check

Execute [phase0-profile.md](shared/phase0-profile.md) read-only before launching readers:

1. **Pin revision & check Git index drift:** Resolve `merge-base..head` or local tree + `HEAD` without modifying files. Run `git status --short`; if any scoped file has `MM` or `AM`, record `git_index_status` with the exact reviewed diff boundary and emit a 1-line Russian warning in the final report (never run `git add`).
2. **Early stop:** If zero `.swift` files are in scope, list excluded files in Russian and stop.
3. **Build the compact Context Packet:**
   - **Target Lock & Tooling:** `ios_min`, Swift mode/toolchain, concurrency flags, and configured linters/formatters per [version-gates.md](shared/version-gates.md).
   - **Local Memory (List-First, untruncated):** Resolve `~/.codex/swift-craft/<project-slug>/` per [memory-read-contract.md](shared/memory-read-contract.md) (worktree-safe; `none (zero-config)` fallback when absent). Load `profile.md`, `components-index.md`, matching `exemplars.md` paths, and the **full untruncated text** of `taste-rules.md` / `gotchas.md` entries matched by **semantic `Scope`** (zone + code role), embedding them verbatim as `active_rules_inline`.
   - **Scope, Zones & Unverified Sources:** Build `Task Scope Contract` from ticket/FFD (or `diff-only`), record inaccessible Figma/external/backend specs in `unverified_sources`, and map touched modules (`bdui`, `native-swiftui` MV/MVVM/TCA/VIPER, `uikit-hybrid`) with precedence (`ios_min` > verified memory & repo docs/linters > closest recent siblings), attaching sibling paths and `Shared UI Roots`.

Keep orchestrator reads lean; pass paths and the Context Packet to readers.

## 2. Lens Routing & Proportional Reader Dispatch

Activate every lens whose signals appear in the diff. Record skipped lenses and reasons in the report.

| Lens | Focus | Activate When |
| --- | --- | --- |
| [ai-overengineering-deletion](lenses/ai-overengineering-deletion.md) | AI bloat, scope creep, Model/DTO over-complication, System Boundary Rule, Deletion Test | Always on any substantive Swift diff |
| [reuse-and-shared-blast-radius](lenses/reuse-and-shared-blast-radius.md) | (A) Split Data/Mapper vs View/Renderer/Token reuse; (B) Shared module callsite blast radius | New UI components, tokens, modifiers, mappers, or helpers OR edits under `Shared UI Roots` / `BDUI/Core` / `Core` / `Shared` |
| [view-layer-boundaries](lenses/view-layer-boundaries.md) | Business logic, formatting, duplicate `@State`, pipeline propagation, and decomposition inside `View` | Changes to SwiftUI `View`, BDUI renderers, or UIKit view layer |
| [module-zone-coherence](lenses/module-zone-coherence.md) | Per-zone architecture parity, dependency walls, `public` surface hygiene, hidden singletons | Multi-layer/multi-module edits, new types/dependencies, or BDUI/hybrid boundaries |

### Proportional Reader Dispatch

- **Default:** 1 lens per fresh-context reader.
- **Slot limits:** Batch readers in waves rather than silently collapsing lenses on multi-module or non-trivial diffs.
- **Small single-module exception:** Pairing (`ai-overengineering-deletion` + `module-zone-coherence`, `reuse-and-shared-blast-radius` + `view-layer-boundaries`) is permitted only on small single-module diffs; report coverage per lens separately and disclose the grouping explicitly in the final report.
- **Oversized diffs:** Partition by module/zone so each reader inspects both the changed files and their closest siblings together.

Give each fresh reader only: pinned revision, diff (including removed lines), full `Context Packet` (with verbatim `active_rules_inline`, `unverified_sources`, `Zone Map`, `Shared UI Roots`), assigned lens(es), [version-gates.md](shared/version-gates.md), [memory-read-contract.md](shared/memory-read-contract.md), [finding-template.md](shared/finding-template.md), and binary `Done when` criteria.

## 3. Merge & Single-Shot Blind Challenger

1. Deduplicate overlapping root causes while preserving distinct traces. Complete any partial trace directly from source or drop it before challenging.
2. For any non-empty candidate set, dispatch **one immutable single-shot** fresh-context Blind Challenger per [challenger-core.md](shared/challenger-core.md) (never trickle follow-up prompts), stripping Reader narrative reasoning and confidence per [finding-template.md](shared/finding-template.md).
3. Pass structured Candidate Blocks, file pointers, full `Context Packet` (including verbatim `active_rules_inline` and `unverified_sources`), [version-gates.md](shared/version-gates.md), and [memory-read-contract.md](shared/memory-read-contract.md).
4. Require the mandatory 1-line `Audited inputs:` self-audit header (`candidates=[...]`, `memory_rules_read=[...]`, `specs_read=[...]`, `dispatch=single-shot`). Challenger evaluates all 5 lines (including Fix Collateral Damage, two-sided memory/target-lock verification on both Claim and Fix Sketch, and rejecting alien architecture or linter duplication) and may short-circuit on the first decisive `falls`.

## 4. Decide, Report & Post-Review Guardrails

1. Walk surviving traces directly in source; verify callsites for shared edits and sibling parity for style/boundary claims. Re-check `HEAD` and `git status --short` for mid-review drift.
2. Load [output-contract.md](shared/output-contract.md) and deliver the report in **Russian** (unless another language was requested), surfacing `unverified_sources`, `git_index_status` (`MM`/`AM` warning), lens coverage, and calibrated confidence.
3. **Post-review guardrails:**
   - **Anti-sycophancy simplification guardrail:** Before removing defensive checks after user pushback, classify each check as *(a) root contract invariant*, *(b) list element filter*, or *(c) redundant internal check* — never delete *(a)* alongside *(b)/(c)*, and verify with boundary counterexamples.
   - **Review → Follow-up Edit transition:** Remain read-only until the user explicitly requests edits in a follow-up turn. On edit transition, switch to `$swift-craft` discipline (inspect closest siblings per target package, preserve root invariants, run sibling sweep across the edit surface, run file-scoped linters, report honest `Проверено / Не проверено`).
   - **Batch Inline Learning Footer:** When follow-up discussion reveals transferable policy corrections, end with the compact Russian **Batch Inline Learning Footer** per [memory-read-contract.md](shared/memory-read-contract.md) (writes only to `~/.codex/swift-craft/<project-slug>/` and only on user confirmation).
