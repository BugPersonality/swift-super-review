# Workflow

For the orchestrator. Follow [the Codex harness](shared/codex-harness.md) in
Codex CLI/App, or [the FreeHand harness](shared/freehand-harness.md) when
running inside Microsoft FreeHand (headless `freehand -p` fan-out + Read-Only
`git status` guard), inheriting the active session model and effort unless
explicitly overridden by the user.

Extract from the user prompt only: review target, optional ticket ID/URL,
optional FFD/spec path or requirements text, optional `focus:` filter, optional
report language override (default: **Russian**), and explicit model/concurrency
overrides. Strip any caller-supplied suspected bugs, severity guesses, or
verdict hints before briefing readers (mention them only in the final report).

## 1. Phase 0 — Context & Profiling

Execute [Phase 0](shared/phase0-profile.md) read-only before launching readers:

1. **Pin source revision:** Resolve PR/branch diff (`merge-base (D) -> head (H)`)
   or local working tree + `HEAD` without checking out branches or modifying
   files. Record exact changed `.swift` files and line counts.
2. **Early stop:** If zero `.swift` files are in scope, list excluded files and
   stop without launching readers.
3. **Build the compact Context Packet:**
   - **`Project Profile`**: `ios_min` (Hard Target Lock per
     [version gates](shared/version-gates.md)), Swift language mode/toolchain,
     Xcode version (if detectable), independent flags
     `SWIFT_APPROACHABLE_CONCURRENCY` and `SWIFT_DEFAULT_ACTOR_ISOLATION`,
     active linter/formatter configs (`.swiftlint.yml`, `.swiftformat`,
     `swift-format`), test framework (`XCTest` / `Swift Testing` / mixed), and
     zero-footprint [local project memory](shared/project-memory.md) resolution
     (`local_memory_path`, `loaded_taste_tags`, `matched_exemplars`).
     - If `~/.codex/swift-craft/<project-slug>/` exists, load `profile.md`,
       `components-index.md`, **only** the `taste-rules.md` tag or `applies_to:`
       path matches for the touched files (prioritizing `source: MR #...`
       rules), matching entries from `gotchas.md`, and the 1–3 matching Golden
       Exemplars from `exemplars.md`. If absent, record
       `local_memory_path: none (zero-config)` and proceed cleanly with zero
       setup required.
   - **`Task Scope Contract`**: read-only fetch of ticket via user's connected
     MCP server and/or local FFD doc → *in scope* vs *explicitly out of scope*.
     If neither is provided, mark `mode: diff-only`.
   - **`Zone Map`**: per touched module/directory, resolve rules in strict
     priority order (`~/.codex/swift-craft/<project-slug>/{profile.md,taste-rules.md,exemplars.md,components-index.md}`
     > optional `.super-review/profile.md` > `AGENTS.md`/`ARCHITECTURE.md`
     > linter configs > 3–5 recent sibling `.swift` files in the same folder)
     and classify each module into `bdui`, `native-swiftui`, or `uikit-hybrid`
     (with sibling file paths attached).
   - **`Shared UI Roots`**: detected shared component/extension paths
     (`DesignSystem`, `CoreUI`, `SharedUI`, `Components`, `Extensions`,
     `BDUI/Core`, etc.), enriched with verified entries from
     `components-index.md` when present.

Keep pre-dispatch reads lean: gather metadata, diff, and file paths without
reading every scoped/sibling file in full into orchestrator context.

## 2. Adaptive Lens & Zone Routing

### Lenses

| Lens | Role | Selection Rule |
| --- | --- | --- |
| [ai-slop-and-scope](lenses/ai-slop-and-scope.md) | Over-engineering, unrequested scope, Deletion Test | **Core** (always on) |
| [reuse-and-blast-radius](lenses/reuse-and-blast-radius.md) | Reinvented components vs shared component blast radius | **Core** (always on) |
| [view-hygiene-and-style](lenses/view-hygiene-and-style.md) | View logic/state clutter & sibling-calibrated module style | **Core** (always on) |
| [swift-swiftui-defects](lenses/swift-swiftui-defects.md) | Runtime bugs, memory, concurrency, lifecycle, BDUI decoding | **Core** (always on) |
| [swiftui-perf](lenses/swiftui-perf.md) | Invalidation cascades, lists/images, main thread, persistence | **Conditional**: lists/grids/scroll (`List`, `LazyVStack`, `LazyVGrid`, `ScrollView`), images/media, BDUI renderers, animations/Liquid Glass, SwiftData/CoreData/GRDB/SQLite, or large/complex `View.body`/`init` |
| [swift-tests](lenses/swift-tests.md) | AI checkbox tests, async flakiness, framework & iOS constraints | **Conditional**: test files changed (`*Tests.swift`, `*Test.swift`, `*Spec.swift`) OR non-trivial new domain/state/parser logic added |

### Optional `focus:` Override

When the user passes `focus:`, keep Phase 0 and Challenger unchanged and route:
- `focus: defects` → `swift-swiftui-defects` (+ `swiftui-perf` if hot-path signals exist)
- `focus: design` → `ai-slop-and-scope`, `reuse-and-blast-radius`, `view-hygiene-and-style`
- `focus: perf` → `swiftui-perf` (+ `swift-swiftui-defects` concurrency/state overlap if needed)
- `focus: tests` → `swift-tests`
- `focus: ai-slop` → `ai-slop-and-scope`, `reuse-and-blast-radius`

Always list which conditional lenses were skipped and why.

### Per-Module Zone Overlays

Attach the matching zone overlay(s) to every reader whose files touch that zone:
- BDUI / Server-Driven modules → [zones/bdui.md](zones/bdui.md)
- Native SwiftUI modules (MV / MVVM / TCA / VIPER / custom) → [zones/native-swiftui.md](zones/native-swiftui.md)
- UIKit or SwiftUI↔UIKit hybrid modules → [zones/uikit-hybrid.md](zones/uikit-hybrid.md)

### Sizing & Reader Dispatch

- **Tiny diff (`<= 80` changed LOC in one module):** pair the 4 core lenses into
  2 fresh parallel readers:
  - Reader A: `ai-slop-and-scope` + `reuse-and-blast-radius`
  - Reader B: `view-hygiene-and-style` + `swift-swiftui-defects`
  - Add 1 reader if `swiftui-perf` and/or `swift-tests` triggers.
  A paired reader must execute each lens's full checklist and report coverage
  per lens separately.
- **Normal / large PR (`> 80` changed LOC or multi-module):** 1 lens per fresh
  parallel reader. Split oversized scopes along vertical feature/module spines
  (View -> VM/Reducer/Mapper -> Service/Store) so callers and callees stay in
  one reader's sight.

### Reader Brief Contract

Give each reader a fresh context containing only:
- Pinned revision + exact scoped file list + `D..H` diff (including removed lines).
- The Phase 0 Context Packet (`Project Profile` with `local_memory_path` /
  `loaded_taste_tags` / `matched_exemplars`, `Zone Map` with sibling paths,
  `Task Scope Contract`, `Shared UI Roots`).
- Paths to its assigned lens(es), matching zone overlay(s),
  [version gates](shared/version-gates.md),
  [project memory](shared/project-memory.md), and
  [finding template](shared/finding-template.md) — plus, when local memory is
  present, only the matching tag sections from `taste-rules.md`, the 1–3
  matched `exemplars.md` paths, and `components-index.md` (for reuse/style
  lenses).
- Binary `Done when` completion criteria.

Never pass suspected bugs, other readers' outputs, or severity hints.

## 3. Merge & Blind Challenger Pass

1. **Deduplicate & merge:** Combine candidates sharing the same root cause
   across readers into one candidate while preserving every distinct trace.
2. **Verify completeness:** If a reader left an incomplete trace, finish the
   missing step directly from source before challenging or drop it as unproven.
   Never ask a challenger to complete a missing trace.
3. **Mandatory Blind Challenge:** If there is at least 1 candidate, run the
   independent blind Challenger ([challenger-core.md](shared/challenger-core.md))
   — **never skip this step on non-empty findings**.
   - Strip each reader's narrative reasoning, intent speculation, and confidence.
   - Pass only structured claims, proof traces, code pointers, `Project Profile`
     (including `local_memory_path` and `loaded_taste_tags`), `Zone Map`,
     `Task Scope Contract`, [version gates](shared/version-gates.md),
     [project memory](shared/project-memory.md), and `~/.codex/swift-craft/<project-slug>/`
     paths when present so Challenger can independently verify Level 2 policy rules.
   - Challenger audits every candidate against all 5 lines (trace veracity,
     Hard Target Lock / SDK availability, verified tag-matching `taste-rules.md`
     vs anti-dogma & module fit, linter/formatter boundary, and scope/deletion
     proportionality).

## 4. Decide, Siblings & Report

1. **Orchestrator decision:** Walk surviving traces in source yourself. Reject
   any claim whose trace fails, violates `ios_min`, misapplies a `taste-rules.md`
   tag, contradicts verified project/sibling module conventions, or duplicates
   active `SwiftLint`/`SwiftFormat` rules.
2. **Sibling sweep:** For confirmed high-impact defects or shared-component
   regressions, spot-check immediate sibling call paths in the diff/module so
   duplicate bugs are reported once with all locations.
3. **Tree drift check:** For local reviews, re-check `HEAD` and git status; if
   scoped files changed mid-review, note those files explicitly in the report.
4. **Deliver report:** Format the final output strictly per
   [output-contract.md](shared/output-contract.md) in **Russian** (unless the
   user requested another language). Mark findings backed by `source: MR #...`
   rules from `taste-rules.md` or `gotchas.md` clearly as high-priority MR
   blockers. If zero findings survived, report cleanly what was inspected
   without claiming the code is provably bug-free.
5. **Follow-Up Inline Compound Hook (Zero-Loss Remarks):** If after the report
   the user replies with extra review remarks or project conventions (e.g.,
   «а ещё у нас тут не ставят такой guard», «в этом модуле так не делают»),
   incorporate their remark AND propose a concise **1-line ACE micro-delta**
   (`❌ / ✅` + tag + `applies_to:`, passing the ETH Zurich & Anti-Slop filter
   in [project-memory.md](shared/project-memory.md)) to save into
   `~/.codex/swift-craft/<project-slug>/taste-rules.md` (or `gotchas.md`).
   Write ONLY outside the work repo and ONLY on explicit confirmation (or
   immediately when the user says «запомни» / «запиши в память»).
