# Structured Finding & Challenge Template

Compact Markdown contract for all Reader → Orchestrator → Challenger handoffs. Omit prose preambles and reasoning transcripts.

## 1. Reader Output Format

Treat lens examples as leads. Start from a reachable caller, external boundary or applicable project rule and trace what changes. Discard guesses based only on a pattern name, imagined scale or a preferred design. If a concrete trace hinges on a missing fact, identify exactly what would settle it.

### Task Header (once per Reader)

```markdown
## Task Result: <task-id>
- **Lens / Zone:** `<lens-name>` · `<zone-overlay or none>`
- **Scope:** `<N/N touched files read in full>` (list any unread/partial paths)
- **Context checked:** `<shared_ui_roots / sibling files / callers inspected>`
- **Status:** `completed` | `not applicable` | `unfinished`
```

If no candidate meets the proof bar, end immediately with `Candidates: none.` (never list cleared items).

### Candidate Block (Exact 5 Fields)

Repeat for each candidate (`C-<lens>-<n>`):

```markdown
### C-<lens>-<n>: <concise title>
1. **Anchor:** `<relative/path/File.swift:Lstart-Lend>` · `<Type.symbol>` · Zone: `<bdui|native-swiftui|uikit-hybrid|shared-core|tests>` · Category: `<blocker|ai-slop-reuse|view-hygiene|perf|tests>`
2. **Claim:** One falsifiable sentence naming what is wrong, what invariant/contract/rule/sibling pattern breaks, and which lens applies.
3. **Evidence Trace:** Concrete code trace (`A -> B -> C`) with verbatim quotes and exact paths to cited `shared_ui_roots` components, callers, active rules from `active_rules_inline` ([memory-read-contract.md](memory-read-contract.md)), or sibling files. Explicitly flag any step relying on an external/unverified payload.
4. **Impact:** Observable failure, affected consumers, policy violation or Deletion Test result. For performance, separate work proven by source at the actual workload from effects measured on a device. Cite the measurement for any claimed timing, frame loss or memory pressure.
5. **Fix Sketch:** Minimal, proportional fix strictly obeying `ios_min` ([version-gates.md](version-gates.md)) and `active_rules_inline` (no APIs above `ios_min`, no `// ❌` Swift blocks), or `needs-decision: <exact question>`.
```

## 2. Stripping Rule Before Challenger

Strip all Reader confidence commentary and narrative before dispatching the Challenger. Forward **only** the 5 fields (`Anchor`, `Claim`, `Evidence Trace`, `Impact`, `Fix Sketch`), lens name, and verbatim Phase 0 `Context Packet` (with full `active_rules_inline` and `unverified_sources`) in a **single immutable dispatch** per [challenger-core.md](challenger-core.md).

## 3. Challenger Output Format

Begin every Challenge Result with the mandatory 1-line self-audit header:

```markdown
Audited inputs: candidates=[C-1, C-2], memory_rules_read=[... or none], specs_read=[... or diff-only], dispatch=single-shot

### C-<lens>-<n> — Claim verdict: `stands` | `falls` | `tradeoff` | `disputed` | `no verdict`
- **Line 1 (Trace & External Plausibility):** `<verified | unverified-external-payload | failed: exact counter-quote>`
- **Line 2 (Callers & Product Requirement):** `<verified | synthetic-only | failed: exact caller/component path>`
- **Line 3 (Fix Collateral & Proportionality):** `<minimal & safe | collateral-damage: what breaks | bloated/out-of-scope>`
- **Line 4 (Real Risk vs Tradeoff):** `<real harm | reasoned tradeoff: quote | noise>`
- **Line 5 (Two-Sided Memory, Semantic Scope & Target Lock):** `Claim: <pass | conflict + evidence>, Fix: <pass | conflict + evidence>`
- **Fix Sketch status:** `verified` | `rejected` | `needs-decision` | `skipped` + evidence
- **Replacement for a rejected fix on stands:** `verified: <alternative + trace, caller, Line 3 and 5 checks>` | `needs-decision: <specific question>`
- **Summary:** Justify the Claim verdict independently of the fix. Follow [output-contract.md](output-contract.md) for routing.
```

**Short-Circuit Notation:** Only if counter-evidence against the Claim proves `falls`, mark any remaining lines `skipped (short-circuit)` and write `Summary` with exact counter-evidence. All other verdicts (`stands`, `tradeoff`, `disputed`, `no verdict`) must record all 5 lines.
