---
name: swift-review
description: "Codex-first unified read-only review of Swift, SwiftUI, UIKit, and BDUI PRs or local diffs: catches AI over-engineering, reinvented components, shared blast radius, View hygiene drift, and target-locked runtime defects."
disable-model-invocation: true
metadata:
  version: "1.4.0"
---

# Swift Review

**Unified, read-only Swift / SwiftUI / UIKit / BDUI code review for Codex.** Find
real defects, AI-generated over-engineering, reinvented components, unrequested
blast radius on shared modules, and View hygiene / personal style drift — calibrated
to the repository's actual deployment target (`ios_min`), Swift toolchain, linters,
optional zero-footprint local style memory (`~/.codex/swift-craft/<project-slug>/`),
and per-module architecture (BDUI, native SwiftUI MV/MVVM/TCA/custom, or UIKit
hybrid).

Every finding requires **proof-by-trace** (quoted code lines, exact existing
component path, caller grep, matching `taste-rules.md` / `exemplars.md` rule, or
sibling module reference) and must survive an independent blind 5-line challenge.

This review is strictly **read-only** in the work repository. It does not edit
source code, run builds or tests, push branches, or post external comments. If
no local memory exists under `~/.codex/swift-craft/<project-slug>/`,
`$swift-review` runs 100% zero-config from repository manifests and sibling
files. **Inline Compound Hook:** if the user gives additional style or MR
remarks *after* the report in the same chat, offer a 1-line ACE micro-delta to
save into `~/.codex/swift-craft/<project-slug>/` (write ONLY there and ONLY on
user confirmation).

## Inputs

- **Target (required):** PR, branch diff, commit range, or local uncommitted
  changes. If the user asks for help, explain usage and stop. If no target can
  be inferred, ask only for the target.
- **Ticket ID / URL (optional):** Read once during Phase 0 via the user's
  already-connected Codex MCP server (read-only call; this skill installs no
  MCP server or runtime daemon).
- **FFD / Spec path or pasted requirements (optional):** Used with the ticket
  to build a concise `Task Scope Contract`. Without either, run in `diff-only`
  mode without guessing business requirements.
- **`focus:` (optional):** Narrow or prioritize the pass to `defects`, `design`,
  `perf`, `tests`, or `ai-slop`. Phase 0 and the blind Challenger still run.
- **Language:** Default report language is **Russian** unless the user
  explicitly asks for another language.

## Run

Orchestrate through [the Codex harness](references/shared/codex-harness.md)
(or [the FreeHand harness](references/shared/freehand-harness.md) when running
inside Microsoft FreeHand as `/swift-review`) — inheriting the active session
model and reasoning effort unless explicitly overridden by the user — following
[the workflow](references/workflow.md):

1. Run [Phase 0 profiling](references/shared/phase0-profile.md) to build the
   compact `Project Profile`, per-module `Zone Map`, `Task Scope Contract`, and
   `Shared UI Roots`, locking availability via
   [version gates](references/shared/version-gates.md) and tag-selectively
   loading any existing [local project memory](references/shared/project-memory.md)
   (`profile.md`, matching `taste-rules.md` tags, `exemplars.md`,
   `components-index.md`).
2. Route core and conditional lenses plus matching zone overlays to fresh
   parallel readers using [the finding template](references/shared/finding-template.md).
3. Run an independent blind Challenger pass using
   [the challenger core](references/shared/challenger-core.md) on every
   non-empty candidate set — never skip it.
4. Decide every candidate yourself and deliver the final report using
   [the output contract](references/shared/output-contract.md).

If parallel subagents cannot be started in the current environment, state
explicitly in the report that the review ran as a limited single-reader pass
and do not claim an independent blind challenge.
