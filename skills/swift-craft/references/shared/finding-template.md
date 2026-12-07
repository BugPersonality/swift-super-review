# Structured Finding & Challenge Template

Use this compact Markdown contract for all Reader → Orchestrator → Challenger handoffs. No prose preambles, no reasoning transcripts.

## 1. Reader Output Format

### Task Header (once per Reader)

```markdown
## Task Result: <task-id>
- **Lens / Zone:** `<lens-name>` · `<zone-overlay or none>`
- **Scope:** `<N/N touched files read in full>` (list any unread/partial paths)
- **Context checked:** `<shared_ui_roots / sibling files / callers inspected>`
- **Status:** `completed` | `not applicable` | `unfinished`
```

If no candidates meet the proof bar, end immediately with `Candidates: none.` (never list cleared items).

### Candidate Block (Exact 5 Fields)

Repeat for each candidate (`C-<lens>-<n>`):

```markdown
### C-<lens>-<n>: <concise title>
1. **Anchor:** `<relative/path/File.swift:Lstart-Lend>` · `<Type.symbol>` · Zone: `<bdui|native-swiftui|uikit-hybrid|shared-core|tests>` · Category: `<blocker|ai-slop-reuse|view-hygiene|perf|tests>`
2. **Claim:** One precise sentence stating what is wrong, what invariant/contract/sibling pattern it breaks, and which rule/lens applies.
3. **Evidence Trace:** Step-by-step code trace (`A -> B -> C`) with short verbatim quotes, plus exact paths to any cited existing component in `shared_ui_roots`, affected callers, active `taste-rules.md` / `exemplars.md` entries, or sibling reference files.
4. **Impact:** Concrete observable failure, memory/perf cost, cross-screen blast radius, or maintenance burden (plus Deletion Test result for AI-slop/scope claims).
5. **Fix Sketch:** Minimal, proportional fix obeying `ios_min` and local module style (short Swift snippet if helpful, zero APIs above `ios_min`), or `needs-decision: <exact question>`.
```

## 2. Stripping Rule Before Challenger

Before sending candidates to the Blind Challenger, strip any Reader self-confidence commentary or extra narrative. Forward only the 5 fields (`Anchor`, `Claim`, `Evidence Trace`, `Impact`, `Fix Sketch`), lens name, and Phase 0 `Context Packet`.

## 3. Challenger Output Format

```markdown
## Challenge Result: <challenge-id>

### C-<lens>-<n> — Verdict: `stands` | `falls` | `tradeoff` | `disputed` | `no verdict`
- **Line 1 (Trace):** `<verified | failed: exact counter-quote>`
- **Line 2 (Callers/Context):** `<verified | failed: exact caller/component path>`
- **Line 3 (Deletion/Proportionality):** `<minimal | bloated/out-of-scope>`
- **Line 4 (Risk/Tradeoff):** `<real harm | reasoned tradeoff: quote | noise>`
- **Line 5 (Anti-Dogma & Target Lock):** `<pass | FAIL: ios_min / misapplied-tag / alien-arch / linter-dup / invented-scope>`
- **Summary:** 1–2 sentences justifying the verdict (and narrowed fix if needed).
```
