# Stage 1: Zero-Code Plan & Hard Spec Gate (Read-Only)

Run Stage 1 in the orchestrator strictly **read-only**. Do not read `scaffold.md`, `implement.md`, or `verify.md` during this stage so downstream coding steps never rush planning.

References:
- [Phase 0 profiling](../shared/phase0-profile.md)
- [Memory read contract](../shared/memory-read-contract.md)
- [Version gates & Hard iOS Target Lock](../shared/version-gates.md)
- [Spec Gate template](../spec-gate-template.md)

## 1. Read-Only Discovery

1. **Build the Phase 0 Context Packet** via [phase0-profile.md](../shared/phase0-profile.md):
   - Lock `ios_min` (lowest deployment target governing the target module), `swift_language_mode`, `SWIFT_STRICT_CONCURRENCY`, and the 3-state values (`explicit_on` | `explicit_off` | `unset_inherited`) of `SWIFT_APPROACHABLE_CONCURRENCY` and `SWIFT_DEFAULT_ACTOR_ISOLATION`.
   - Record build system, linter/formatter configs and `auto_verify_tools`, `shared_ui_roots`, `dependency_roots`, and the `Task Scope Contract` (`goal`, `in_scope`, `out_of_scope` from prompt, FFD, or a single read-only ticket fetch via pre-configured MCP).
   - Record **`unverified_sources`** (inaccessible Figma or external spec links, unconfirmed backend payload schemas, or missing specs) and **`git_index_status`** via `git status --short` (note any `MM` or `AM` entries where the staged index lags behind the working tree).
2. **Check the requested outcome.** For a reported bug, trace the failing input to the first broken contract and inspect affected callers and tests. If the behavior already meets the full request, cite the evidence and finish without proposing edits. Missing evidence alone cannot establish correctness.
   - For optimization, establish a baseline on a representative workload from available evidence. If it is missing, propose the smallest comparison at the gate before choosing a remedy. Stay read-only.
   - Map each intended responsibility to its consuming target, folder and zone. Include planned roles before paths exist (DTO, mapper, state, View, action handler, registration or test). Trace the closest analogous feature from entry point to implementation. For a small Direct edit start with the actual type and its caller.
3. **Apply learned conventions.** Follow [memory-read-contract.md](../shared/memory-read-contract.md) for exact identity and all five files. Match each role by `Scope` and `Boundary` across tags and gotchas. Preserve the full untruncated text in `active_rules_inline`. Identify which decision each applicable rule changes. Recheck matches when the role list is final. No memory is required. Never run `$swift-learn` automatically.
4. **Read the project for each role.** Open a live Golden Exemplar and the closest matching production sibling in the target when available. Compare a second local implementation when inferring conventions for new code or resolving differences. Read relevant declarations and usages in full. One file can cover several roles. Prefer the same target, zone and responsibility over a similar name elsewhere. Exclude generated, deprecated and preview-only code as style authorities.
   - Follow observed layout, access levels, naming, nesting, extension and `// MARK:` order, state ownership, DI, localization, routing, error handling and test style where relevant. Check active linters. A View in an MV module needs no new ViewModel merely because another feature uses one.
   - With sparse evidence, record the gap and make the smallest compatible choice. Resolve meaningful conflicts with verified policy explicitly at the gate. Never copy a defect or unavailable API for parity.
5. **Search by capability before defining anything new.** Start from analogous call sites. Search by behavior, input/output types and project vocabulary in the destination module, its helpers, extensions and factories, `components-index.md`, `shared_ui_roots` and existing target dependencies. Include formatting, tokens, actions and mapping beyond UI directories. A missing catalog entry is never proof of absence.
   - Open the declaration and an actual consumer when available. Verify target membership, imports, visibility, labels, variants, defaults, behavior, availability and side effects. An inaccessible sibling feature can demonstrate style without becoming a dependency.
   - Decide **Data / Mapper / Model** and **Visual Renderer / View** separately. Reuse an exact fit directly. Compose compatible parts where the full renderer adds unwanted behavior or chrome. Only implement the uncovered difference locally. Avoid pass-through wrappers, parallel helpers and shared flags.
   - For each significant new responsibility, record the closest candidate and the concrete mismatch, or the places searched if no match was found. Distinguish an unavailable source from an inspected incompatibility. Escalate shared API or dependency changes before writing.
   - Prefer project code, then Swift or Apple APIs, then dependencies already available to the target. Justify new layers, caches, retries and compatibility paths by what would fail without them. Preserve safeguards for irreversible effects even when they are rare.

### Context Packet supplement (internal, both topologies)

Append `project_patterns` to the Phase 0 packet. Keep one compact factual row per role. Reference rule titles or MR IDs instead of repeating their bodies. Do not include an author narrative.

```text
destination + role | example and caller path:line → convention | applicable rule → decision | existing symbol and declaration path:line → reuse / compose / local gap
```

Include any material limitations and mark missing evidence explicitly. Reuse these facts for the Russian plan and pass them to every subsequent stage. This is a working record, never a project file.

## 2. Zero-Code Plan

Formulate a **strictly zero-code** plan (zero Swift implementation blocks) covering two distinct areas:

1. **Architecture & Contracts:**
   - Exact files to create or edit and each file's single responsibility.
   - Protected shared files kept untouched (`blast_radius_watch`, or explicit justification with callsite count if a shared edit is strictly unavoidable).
   - Verified reused components split by **Data / Mapper / Model** vs **Visual Renderer / View / DesignSystem**, plus any justified local gap.
   - Concrete types, DI/registrations, and layer boundaries matching the opened exemplar under [version-gates.md](../shared/version-gates.md) (`ios_min`).
2. **Logic, UI & Failure Degradation:**
   - User-visible UI states, interactions, and action/analytics firing order.
   - Failure and BDUI list degradation: separate per-item lossy tolerance (`@LossyArray` + `compactMap`, forward-compatible `UNKNOWN` extra enum states) from widget-level required root invariants (honor verified complete-set requirements, otherwise keep valid items when the root is valid).
   - Explicit assumptions, branching decisions, and `unverified_sources`.

## 3. Automatic Topology Selection

Declare the topology in the Spec Gate with a brief reason (the user may override with `staged` or `direct`):

- **`Staged`** (`Plan → Fresh Scaffold → Gate 2 → Fresh Implement → Gate 3 → Fresh Read-Only Review`): automatically select for **any new feature, screen, or widget from scratch** or **any new multi-layer / multi-file surface** (for example `DTO → Mapper → ViewModel/State → View + Registry`). A new feature or widget from scratch must never skip directly to one-shot coding.
- **`Direct`** (`Plan → 1 Fresh Implementer → Gate 3 → Fresh Read-Only Review`): select for bugfixes, localized logic/UI edits inside existing types, and post-feedback **Rework**.

## 4. Hard Spec Gate Lock

Render the Russian blueprint using [spec-gate-template.md](../spec-gate-template.md), **stop**, and wait for explicit user approval («ок» or adjustments) before loading Stage 2/3 or modifying any file.

An instruction to skip questions does not approve an unseen plan. Changes to scope require renewed approval.

## Done When

- If no change is needed, the Russian response explains how the existing behavior meets the request. Otherwise the `Context Packet` locks `ios_min`, concurrency flags, `active_rules_inline` (full untruncated matched rules), `unverified_sources`, `git_index_status`, and `project_patterns` with verified exemplar/reuse paths for every planned role.
- For a proposed change, the zero-code Russian Spec Gate covers Architecture & Contracts, Logic/UI/Degradation, and `Staged` vs `Direct` topology, and has explicit user approval.
- Zero repository or memory files have been modified.
