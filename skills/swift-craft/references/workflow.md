# Workflow Router: `$swift-craft`

Thin stage router for adaptive clean nested sessions.

## Progressive Disclosure & Host Harness

- **Stage 1 isolation:** during planning, load **ONLY** [Stage 1: Plan](stages/plan.md) (and `spec-gate-template.md`). Do **not** read `stages/scaffold.md`, `stages/implement.md`, or `stages/verify.md` until the Spec Gate is approved — visible coding steps pull planning into premature shortcuts.
- **Single active harness:** load **either** [Codex harness](shared/codex-harness.md) (Codex CLI / Codex App) **or** [FreeHand harness](shared/freehand-harness.md) (Microsoft FreeHand) once Stage 2–4 dispatch begins — never load both.
- **Sequential writes & model inheritance:** spawn write stages strictly one at a time (never parallel write subagents) and inherit the active session model and reasoning effort.

## Stage Routing

1. **Stage 1 — Zero-Code Plan + Hard Spec Gate (always first, read-only):** [stages/plan.md](stages/plan.md)
   - Selects topology automatically (user may override with `staged` or `direct`):
     - **`Staged`** *(any new feature, screen, or widget from scratch, or any new multi-layer / multi-file surface)*:
       `Plan → Gate 1 → Stage 2 → Gate 2 → Stage 3 → Gate 3 → Stage 4 & Step 5`
     - **`Direct`** *(bugfixes, localized edits inside existing types, and post-feedback Rework)*:
       `Plan → Gate 1 → Stage 3 → Gate 3 → Stage 4 & Step 5`
2. **Stage 2 — Fresh Scaffold Session + Gate 2 (`Staged` only):** [stages/scaffold.md](stages/scaffold.md)
3. **Stage 3 — Fresh Implementation Session + Gate 3 + Direct Rework Loop:** [stages/implement.md](stages/implement.md)
4. **Stage 4 — Fresh Read-Only Reviewer + Step 5 Russian Handoff & Inline Learning:** [stages/verify.md](stages/verify.md)

## Done When

- Only the active stage file and active host harness were loaded for each phase.
- No code was written before Gate 1 approval (unless `skip-gate`), and every subsequent gate passed before Step 5 handoff.
