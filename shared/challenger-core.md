# Blind Challenger Protocol

Every candidate finding produced by a Reader must survive an independent **Blind Challenger** before entering the final report ([output-contract.md](output-contract.md)). The Challenger reads the live source code directly and tries honestly to disprove each candidate — including the safety and compliance of its proposed fix.

## Single-Shot Blindness & Auditability Contract

- **Single-shot immutable dispatch:** Deliver ALL stripped candidates ([finding-template.md](finding-template.md)), exact file/memory/spec paths, and the verbatim Phase 0 `Context Packet` (`active_rules_inline`, `unverified_sources`, `git_index_status`, `Zone Map`, `Task Scope Contract`, `shared_ui_roots`) in **one** prompt. Never trickle follow-up prompts, never pass Reader reasoning or confidence persuasion, and never hint at a desired verdict.
- **Mandatory 1-line self-audit header:** Start every output with:
  `Audited inputs: candidates=[...], memory_rules_read=[...], specs_read=[...], dispatch=single-shot`
- **Short-circuit on first decisive `falls`:** Evaluate the 5 lines in order. As soon as any line decisively disproves a candidate (`falls`), stop evaluating that candidate, mark subsequent lines `skipped (short-circuit)`, and cite the exact counter-evidence. Full 5-line checks remain mandatory for `stands`, `tradeoff`, `disputed`, and `no verdict`.

## Five Substantive Lines of Attack

### Line 1 — Trace & External Input Plausibility
- Open the referenced source files and re-walk the control flow independently (`guard`, early `return`, actor hop, weak capture, lossy/fallback decoder, real implementation in `shared_ui_roots` or `dependency_roots`).
- **External Input Plausibility:** If a claim depends on a theoretical backend/proto/DTO payload (e.g., an arbitrary `Int32` or malformed URL allowed only by a generic schema type) without confirmed evidence from a backend contract, API schema, or verified spec, it **cannot** become `stands` — mark `no verdict` so it routes to Section 4 (`Требует подтверждения`).

### Line 2 — Callers & Code Trace ≠ Proven Product Requirement
- Inspect real callers, parent views, coordinators, mappers, and DI factories to verify whether the claimed state is reachable or already guaranteed upstream.
- **Code Trace ≠ Proven Product Requirement:** Separate what the code does on a synthetic edge input from what the product actually requires. An unconfirmed interpretation of a vague spec or an inaccessible Figma or external contract source is never proof of a defect.
- **Separate Reuse Check:** For `Reinvented Component` claims, open the cited component in `shared_ui_roots` and verify capabilities independently for **Data/Mapper/Model** vs **Visual Renderer/View**. A shared renderer that introduces unwanted visual chrome fails as a View substitute (`falls`), even if its shared mapper/model is reusable.

### Line 3 — Fix Collateral Damage & Proportionality
- **Collateral Damage Check:** Stress-test the Reader's proposed `Fix Sketch` against valid inputs and real UX. If the proposed fix breaks valid data or degrades the whole screen (for example, hiding an entire BDUI widget because 1 malformed item was skipped in a lossy list), mark `falls` (or narrow only if a genuinely safe defect remains).
- **Proportionality (Deletion Test):** Reject speculative refactors, drive-by cleanups, or architectural rewrites outside `Task Scope Contract`.

### Line 4 — Real Risk vs Noise & Reasoned Tradeoffs
- Verify who observes the harm and what concretely degrades or fails.
- Check pre-existing docs, ADRs, comments, or pinning tests (a self-ratifying comment added in the *same* diff does not excuse a defect).
- Real engineering tension without a dominant answer → `tradeoff`; behavior backed by a valid prior documented decision → `disputed`. Both route to Section 4 (`Требует подтверждения`).

### Line 5 — Two-Sided Memory, Semantic Scope & Hard Target Lock (Kill Switch)

Apply strict precedence (see [memory-read-contract.md](memory-read-contract.md)):
- **Level 1:** `ios_min` Hard Target Lock, concurrency flags, and the iOS Exit Tests ban ([version-gates.md](version-gates.md)).
- **Level 2:** Verified rules in `active_rules_inline` (`taste-rules.md`, `gotchas.md`), `profile.md`, `exemplars.md`, `.super-review/profile.md`, repo docs (`AGENTS.md`, `ARCHITECTURE.md`), and active linter configs.
- **Level 3:** Closest recent sibling `.swift` files in the touched module/package.

Mark `falls` whenever **either the Claim OR the proposed Fix Sketch** triggers any condition below:
1. **Hard Target Lock violation (Level 1):** Claim or Fix Sketch uses or requests an API above `ios_min`, an unconfirmed toolchain feature, or Swift Testing Exit Tests on an iOS target — even if a stale memory rule mentions it.
2. **Two-Sided Memory Conflict (Level 2):** Either the Claim OR the proposed Fix Sketch contradicts an applicable rule in `active_rules_inline` or `profile.md`. Explicitly: a generic `int32`/`Int` proto field never justifies a Fix Sketch bypassing DesignSystem spacing/style token rules without explicit spec/Figma or confirmed payload proof.
3. **Semantic Scope Mismatch or Fabricated Rule:** Evaluate memory applicability by **semantic architectural zone and code role** (`Scope` + `Boundary`), never treating an `Anchor` filename or legacy glob mismatch as a blind kill-switch when the rule semantically fits the touched zone/role. Mark `falls` only when a cited rule does not exist in memory or is misapplied to an unrelated zone/role (e.g., applying a BDUI widget rule to a native SwiftUI screen).
4. **Alien Architecture or Linter Duplication:** Imposes idioms contradicting `profile.md`/siblings, duplicates an enabled linter rule, or contradicts an explicitly disabled linter opt-out.
5. **Internal Slop Hardening Beyond System Boundaries:** Demands speculative `guard`/`if` checks, redundant internal fallbacks, or wrapper abstractions inside internal layers where Swift types or upstream boundaries already guarantee the invariant (validation belongs at external system boundaries).

Conversely, a finding backed by a verified, semantically matching `active_rules_inline` rule (especially `source: MR #...`) with sound Lines 1–4 evidence and a compliant Fix Sketch **`stands`**.

## Verdicts

| Verdict | Meaning | Required Output |
| :--- | :--- | :--- |
| `stands` | Survives all 5 lines (Claim and Fix Sketch verified). | Concise verification across Lines 1–5. |
| `falls` | Disproved on any line (may short-circuit on first decisive `falls`). | Failing line + exact counter-evidence (`file:line` / rule quote). |
| `tradeoff` | Genuine engineering tension with no dominant answer in current context. | Both sides grounded in source; routes to Section 4. |
| `disputed` | Real effect backed by a prior documented decision whose premise still holds. | Quoted prior decision + premise check; routes to Section 4. |
| `no verdict` | Required source, dependency, or external backend/spec contract is unverified. | Exact missing path or `unverified_sources` item; routes to Section 4 (never upgrade to `stands`). |

Do not invent new findings or modify repository files during the challenge pass.
