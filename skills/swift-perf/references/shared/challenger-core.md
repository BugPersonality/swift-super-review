# Blind Challenger Protocol

Every candidate finding produced by a Reader must survive an independent **Blind Challenger** before entering the final report ([output-contract.md](output-contract.md)). The Challenger reads the live source code directly and tries honestly to disprove each candidate — including the safety and compliance of its proposed fix.

## Single-Shot Blindness & Auditability Contract

- **Single-shot immutable dispatch:** Deliver ALL stripped candidates ([finding-template.md](finding-template.md)), exact file/memory/spec paths, and the verbatim Phase 0 `Context Packet` (`active_rules_inline`, `unverified_sources`, `git_index_status`, `Zone Map`, `Task Scope Contract`, `shared_ui_roots`) in **one** prompt. Never trickle follow-up prompts, never pass Reader reasoning or confidence persuasion, and never hint at a desired verdict.
- **Mandatory 1-line self-audit header:** Start every output with:
  `Audited inputs: candidates=[...], memory_rules_read=[...], specs_read=[...], dispatch=single-shot`
- **Short-circuit on first decisive `falls`:** Evaluate the 5 lines in order. As soon as any line decisively disproves the Claim (`falls`), stop evaluating that candidate, mark subsequent lines `skipped (short-circuit)`, and cite the exact counter-evidence. Full 5-line checks remain mandatory for `stands`, `tradeoff`, `disputed`, and `no verdict`.

## Five Substantive Lines of Attack

### Line 1 — Trace & External Input Plausibility
- Open the referenced source files and re-walk the control flow independently (`guard`, early `return`, actor hop, weak capture, lossy/fallback decoder, real implementation in `shared_ui_roots` or `dependency_roots`).
- **External Input Plausibility:** If a claim depends on a theoretical backend/proto/DTO payload (e.g., an arbitrary `Int32` or malformed URL allowed only by a generic schema type) without confirmed evidence from a backend contract, API schema, or verified spec, it **cannot** become `stands` — mark `no verdict` so it routes to Section 4 (`Требует подтверждения`).

### Line 2 — Callers & Code Trace ≠ Proven Product Requirement
- Inspect real callers, parent views, coordinators, mappers, and DI factories to verify whether the claimed state is reachable or already guaranteed upstream.
- Verify that a helper, default implementation or caller belongs to this target and revision. An analogy in another module cannot establish reachability. If two states look different but the distinction is never consumed on this branch, require evidence of an observable consequence before `stands`.
- **Code Trace ≠ Proven Product Requirement:** Separate what the code does on a synthetic edge input from what the product actually requires. An unconfirmed interpretation of a vague spec or an inaccessible Figma or external contract source is never proof of a defect.
- **Separate Reuse Check:** For `Reinvented Component` claims, open the cited component in `shared_ui_roots` and verify capabilities independently for **Data/Mapper/Model** vs **Visual Renderer/View**. Unwanted chrome disproves a claim of renderer equivalence. If only the proposed fix swaps renderers, reject that fix and evaluate mapper duplication separately.

### Line 3 — Fix Collateral Damage & Proportionality
- **Collateral Damage Check:** Stress-test the Fix Sketch on valid inputs and real UX. Reject fixes that lose valid items in a lossy list, or weaken a verified all-or-nothing contract. Line 3 evaluates only the fix. Continue through Lines 4 and 5 even when the fix fails.
- **Proportionality (Deletion Test):** What requirement or reachable failure justifies each proposed guard, retry, cache, layer or compatibility path? Reject fixes that hide the cause, weaken tests, miss affected callers or add unrelated work. Prefer a compatible project implementation, then Swift or Apple APIs, then an installed dependency at its resolved version.

### Line 4 — Real Risk vs Noise & Reasoned Tradeoffs
- Verify who observes the harm and what concretely degrades or fails. Check irreversible effects such as duplicate payments or lost writes even at low frequency. A hypothetical workload alone cannot establish impact.
- For performance, verify the workload, execution path and cost independently. Keep a proven claim about repeated work separate from an unmeasured claim about hitches, memory pressure or speedup. If a verdict depends on missing measurements, use `no verdict` and name the comparison needed. Stay read-only.
- Check pre-existing docs, ADRs, comments, or pinning tests (a self-ratifying comment added in the *same* diff does not excuse a defect).
- Real engineering tension without a dominant answer → `tradeoff`; behavior backed by a valid prior documented decision → `disputed`. Both route to Section 4 (`Требует подтверждения`).

### Line 5 — Two-Sided Memory, Semantic Scope & Hard Target Lock

Apply strict precedence (see [memory-read-contract.md](memory-read-contract.md)):
- **Level 1:** `ios_min` Hard Target Lock, concurrency flags, and the iOS Exit Tests ban ([version-gates.md](version-gates.md)).
- **Level 2:** Verified rules in `active_rules_inline` (`taste-rules.md`, `gotchas.md`), `profile.md`, `.super-review/profile.md`, repo docs (`AGENTS.md`, `ARCHITECTURE.md`), and active linter configs.
- **Level 3:** Verified exemplars and closest recent sibling `.swift` files in the touched module/package.

Evaluate the Claim and Fix Sketch independently against:
1. **Target and toolchain:** Check deployment floor, exact signature, build SDK, compiler flags and iOS Exit Tests ban. A claim reporting an illegal API in submitted code may itself be correct.
2. **Policy:** Read the actual rule and match semantic zone and role (`Scope` + `Boundary`). An `Anchor` path is illustrative. A generic proto `int32` cannot override DesignSystem tokens without confirmed design or payload evidence.
3. **Proportionality:** Check for alien architecture, linter duplication or speculative internal validation of invariants guaranteed upstream.

Use `falls` only for a disproven Claim. A fabricated rule invalidates a claim depending on it. Keep independently proven harm even when advice conflicts with a rule. Missing proof of harm routes to Section 4. A plausible fix cannot rescue a false claim.

## Fix assessment (separate from Claim verdict)

- `verified` — the original fix addresses the trace and passes Lines 3 and 5, including compatibility with callers and the approved scope.
- `rejected` — cite the failing fix constraint. For a surviving defect, test a minimal alternative in this same dispatch against the trace, callers, valid counterexamples and both lines. Mark a replacement `verified` only with evidence. Otherwise return `needs-decision` with the precise open question.
- `needs-decision` — no concrete fix can be verified. Missing repair evidence never downgrades a proven defect.
- `skipped` — Claim disproven before fix review. Never publish fixes for non-standing claims.

## Verdicts

| Verdict | Meaning | Required Output |
| :--- | :--- | :--- |
| `stands` | Claim proven independently of fix status. | Concise verification across Lines 1–5. |
| `falls` | Claim disproved (may short-circuit on first decisive `falls`). | Failing line + exact counter-evidence (`file:line` / rule quote). |
| `tradeoff` | Genuine engineering tension with no dominant answer in current context. | Both sides grounded in source; routes to Section 4. |
| `disputed` | Real effect backed by a prior documented decision whose premise still holds. | Quoted prior decision + premise check; routes to Section 4. |
| `no verdict` | Required source, dependency, or external backend/spec contract is unverified. | Exact missing path or `unverified_sources` item; routes to Section 4 (never upgrade to `stands`). |

Do not invent new findings or modify repository files during the challenge pass.
