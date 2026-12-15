# Mode: `from-mr` (Mine Accepted, Recurring MR / PR Review Comments)

Extract durable team review gates from past MR/PR comments into `~/.codex/swift-craft/<project-slug>/` with `source: MR #...` provenance. Use alongside [project-memory.md](../shared/project-memory.md), [version-gates.md](../shared/version-gates.md), [distillation-rubric.md](../distillation-rubric.md), and [memory-templates.md](../../assets/memory-templates.md).

## 1. Host-Agnostic Read-Only Comment Sources

Read MR/PR review threads strictly **read-only** (never post comments or mutate MRs/PRs) via whichever source is available, in priority order:

1. **User's already-configured MCP server** (GitLab / GitHub / Bitbucket MCP): inspect recent merged MRs/PRs authored by the user, or the specific MR/PR URLs/numbers passed in the request, together with their inline review threads.
2. **Local CLI (read-only):** `glab mr list` / `glab api` (GitLab) or `gh pr list` / `gh api` (GitHub) if installed and authenticated.
3. **Pasted threads / comments in chat:** if neither MCP nor CLI is available, analyze comments pasted directly into chat (or briefly ask the user in Russian to paste representative review comments from recent MRs).

## 2. Accepted & Recurring Filter

Keep a review comment only when all three hold:

1. **Accepted and acted on:** the author actually applied a fix in response (not rejected as disputed, stylistic bikeshedding, or reviewer error).
2. **Recurring or systemic team gate:** applies beyond one ticket (DTO packaging, BDUI contracts, shared component reuse, layer boundaries, analytics ordering, naming, or architecture invariants) — never one-off ticket business logic.
3. **Passes the 3rd-Widget Test ([distillation-rubric.md](../distillation-rubric.md)):** does not duplicate `.swiftlint.yml` / `.swiftformat` / `.swift-format`, obeys `ios_min` ([version-gates.md](../shared/version-gates.md)), and does not push speculative internal defensive clutter beyond system boundaries.

## 3. Generalize & Route Into Memory

Read existing `taste-rules.md`, `gotchas.md`, and `components-index.md` first:

- If an existing rule already captures the principle with a narrow `Scope` or missing `Boundary`, propose **widening/clarifying it** (preserving and appending `source: MR #...`) rather than duplicating it.
- Lift every remaining blocker via **`Из правки → Принцип`** so it applies to unseen future widgets/modules without naming the original MR's specific screen or filename, and attach **`source: MR #<id>`** and **`added: YYYY-MM`**:
  - Architectural / stylistic gate → **`taste-rules.md`** under one canonical tag (`Scope / Rule / Boundary / Anchor`, optional positive-only Swift snippet obeying `ios_min`, optional 1-line `Pitfall:`).
  - Non-inferable project trap (analytics ordering, BDUI schema quirk, build/registry trap) → **`gotchas.md`** (`Scope`, trap + `Rule`, `Boundary`, `source: MR #...`, `added: YYYY-MM`).
  - Reviewer pointed to an existing shared component → **`components-index.md`** (verify the live path first; add a `[reuse]` rule if recurring).
- Check cross-tag contradictions across all tags before presenting the proposal.

## 4. Russian Preview & Confirmed Patch

1. Present the proposal in **Russian** (Swift symbols, paths, and snippets in English):
   - Each rule with its `source: MR #...`, action marker (`+ новое` / `~ расширение Scope/Boundary` / `~ слияние`), `Из правки → Принцип` lift, and formatted entry;
   - A concise summary of discarded comments (disputed, one-off ticket logic, or linter-owned).
2. Stop and wait for explicit approval (`да / только #1,#3 / правки / отмена`).
3. Apply incremental patches **only** for approved items inside `~/.codex/swift-craft/<project-slug>/`, preserving all previously confirmed rules. Never touch the work repository or mutate any MR/PR.

## Done When

- Every proposed entry traces to an accepted, transferable MR/PR comment with `source: MR #...` and passes the 3rd-Widget Test.
- Zero MRs/PRs or work-repository files were modified, and only explicitly approved incremental patches were written.
