# Stage 4: Fresh Read-Only Reviewer + Step 5 Russian Handoff

Run Stage 4 after Gate 3 passes (both initial delivery and every Rework cycle), then deliver the Russian Step 5 handoff.

References:
- Active host harness (load only one): [Codex harness](../shared/codex-harness.md) OR [FreeHand harness](../shared/freehand-harness.md)
- [Memory read contract](../shared/memory-read-contract.md)
- [Version gates & Hard iOS Target Lock](../shared/version-gates.md)
- [Pre-delivery audit checklist](../self-check.md)

## Stage 4 — Fresh Read-Only Reviewer

Spawn **1 fresh strictly read-only child** per the active host harness, inheriting the active session model and reasoning effort, with **zero author rationale or generator chat history**. *(If subagents are unavailable, run the full audit sequentially in the orchestrator and disclose `Ограниченный режим (без изолированного Stage 4 ревьюера)` in Step 5 — never claim an independent review that did not happen.)*

### 1. Isolated Review Packet (Zero Author Rationale)
Pass only:
1. Exact `git diff` plus newly created untracked files.
2. `Interface Amendments:` reported by Stage 3 (if any).
3. Approved Spec Gate blueprint verbatim.
4. Phase 0 `Context Packet` including full untruncated `active_rules_inline` per [memory-read-contract.md](../shared/memory-read-contract.md).
5. Exact paths to opened Golden Exemplar(s) and verified reused symbol source files.
6. Paths to [version-gates.md](../shared/version-gates.md) and [self-check.md](../self-check.md).

### 2. Balanced Review Mandate & Strict Precedence
The reviewer audits for **both** sides — never restrict it to deleting code only:
- **Real defects & semantic regressions:** broken mapper behavior, unknown non-empty styles falling back to an unintended button or visual variant, missing required root invariants, broken BDUI list degradation (`@LossyArray` / `UNKNOWN` extra state), lifecycle/concurrency bugs, unverified reused APIs, or `Interface Amendments` that silently broke contracts.
- **AI slop, exemplar drift & policy breaches:** violations of `ios_min`, `active_rules_inline`, exemplar structure, reinvented Data/Mapper or View components, blast-radius breaches, internal speculative guards violating the System Boundary Rule, or View logic clutter.

Apply this strict precedence hierarchy when evaluating every finding and proposed fix:
1. **`ios_min` Hard Target Lock & iOS Exit Tests ban** ([version-gates.md](../shared/version-gates.md)) — Level 1, never overridden.
2. **Approved Spec Gate** — task contract and explicit user decisions.
3. **`active_rules_inline` (verified local memory)** — explicit project/personal rules. A generic `int32`/`Int` field in proto/DTO **never** justifies bypassing DesignSystem spacing or style token rules unless explicitly required by a confirmed spec, Figma, or verified payload.
4. **Golden Exemplar & local siblings** — structural and idiomatic baseline.

Every Stage 4 finding must cite `path:L..L` evidence and separate **must-fix violations** from **residual semantic caveats / risks**.

### 3. Act on Stage 4 Findings & Preserve Caveats
- Verify each must-fix defect or simplification against source, fix it cleanly in code, and re-run Gate 3 write-boundary and file-scoped linter checks on any touched `.swift` files.
- **Preserve every remaining semantic caveat:** never silently drop a valid residual caveat or edge-case risk reported by Stage 4 (for example, how a reused shared mapper behaves on unknown non-empty styles). Forward every unresolved caveat verbatim into Step 5.

---

## Step 5 — Russian Handoff & Batch Inline Learning Footer

Respond strictly in concise **Russian** (keep Swift symbols, identifiers, file paths, and code snippets in English) with all six blocks:

1. **Изменённые и созданные файлы:** relative paths with a 1-line summary each, explicit confirmation that protected shared files remain untouched, and `Interface Amendments:` from Stage 3 (if any occurred).
2. **Переиспользованные компоненты:** exact repo paths and symbols reused, distinguishing **Data / Mapper / Model** reuse from **View / Renderer** reuse where relevant.
3. **Оговорки и риски ревью (Stage 4):** forward **every** unresolved semantic caveat and edge-case risk from the Stage 4 reviewer verbatim (never silently omit them; if none remain, state `Открытых оговорок Stage 4 нет`). Also list any `unverified_sources` still unconfirmed.
4. **Проверено / Не проверено:**
   - **Проверено:** file-scoped linter results (`auto_verify_tools`, or `локальные линтеры не найдены`), diff-scoped Zero-Stub check, `git status --porcelain` write-boundary check, `ios_min` / concurrency audit, and Stage 4 fresh read-only review (or `Ограниченный режим` disclosure).
   - **Не проверено:** full Xcode/Tuist build, SwiftUI Canvas, expanded dynamic heights, and production `trigger` / backend payloads — explicitly noting whenever previews exist that **`#Preview` проверяет только mock-состояние и не проверяет production `trigger` или полную сборку**.
5. **Предупреждение о Git-индексе:** check `git status --short`; if any `MM` or `AM` entries exist, add a 1-line Russian warning that the staged Git index lags behind the working tree (never silently run `git add`).
6. **Batch Inline Learning Footer (confirmed-only):**
   - Whenever transferable corrections or policy clarifications occurred in this session (especially after a Rework turn), append the compact Russian footer per [memory-read-contract.md](../shared/memory-read-contract.md):
     1. existing memory rules whose `Scope` / `Boundary` should be widened instead of adding duplicates,
     2. generalized new principle candidates (`Из правки → Принцип`, passing the 3rd-Widget Test),
     3. skipped one-off task items,
     4. 1-word confirmation prompt (`да / 1,2 / нет`).
   - Write **only** to `~/.codex/swift-craft/<project-slug>/` and **only** after explicit user approval. Never create or edit config/memory files in the work repository.
   - If no transferable corrections occurred, end with a 1-line reminder that manual pre-commit edits can be captured via `$swift-learn`.

## Done When

- Every verified Stage 4 defect/simplification is fixed and re-linted.
- Every unresolved Stage 4 semantic caveat, `Проверено / Не проверено` boundary (including `#Preview` caveat), and Git index warning (when `MM`/`AM` exists) is presented in Russian.
- Zero unconfirmed memory writes and zero work-repo config/memory files exist.
