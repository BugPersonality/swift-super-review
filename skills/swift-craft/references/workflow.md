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

## Project Patterns Across Stages

Pass Stage 1 `project_patterns` in the Context Packet, including Direct, fallback and rework. At the start of each write stage reopen the relevant live examples, callers and declarations. Verify the actual target and contract against the packet. Refresh changed evidence and re-match learned rules when scope or role changes. If this affects approved scope, a protected file or a material design choice, stop and update the gate. Never silently replace a planned dependency with a local copy.

## Corrections across fresh sessions

The orchestrator tracks failed fixes for the same issue across workers, gates and rework. After two failed fixes, pause edits. Before a third, test the causal assumption against the live caller, a diagnostic or an authorized reproducer. Pass the resulting evidence to the next writer. If the cause remains unverified, report the missing check and the incomplete result. Keep all gates intact.

## Write Boundary (after Gate 1, both topologies and every rework)

1. Before the first write, capture an immutable baseline in the orchestrator's private context. For large inputs use a private temporary directory outside the work tree and project memory, then clean it up. Record HEAD (or unborn), `git ls-files --stage -z`, staged and unstaged binary diffs (`git diff --cached --binary`, `git diff --binary`), and `git status --porcelain=v1 -z --untracked-files=all` from the root. Preserve original bytes and SHA-256, mode, type, link target or absence for each dirty, untracked and approved path. Enumerate files inside new directories individually. Use raw, untruncated output. Stop if the snapshot is incomplete or there are unresolved merges.
2. Pass each writer the exact approved Swift paths, permitted hunks and expected preimages, including existing edits. Check again immediately before editing. Reject symlink traversal, ignored or protected destinations and unexpected existing files. Preserve user hunks even inside approved files. Never stage, restore, reset, stash, clean or overwrite another change.
3. At Gates 2 and 3, after any worker failure and before handoff, repeat the snapshot. Compare with **both** the original baseline and the last verified checkpoint. Inspect the union of paths, including deletions, index changes and same-status content changes. Only attributable approved Swift hunks may differ. The index and HEAD must be unchanged. Record the verified checkpoint and cumulative task-only diff, including new files. A status code alone cannot establish authorship.
4. On unexpected, overlapping or unattributable changes, **stop**, preserve all edits, report the paths and conflict in Russian and ask how to proceed. Never roll back unknown changes. Recheck before resuming. Keep the original baseline through all correction cycles.
5. If interrupted, retain the approved scope and last verified checkpoint. Inspect partial results before resuming. Never rerun scaffold over existing work or retry a failed writer on changed inputs. If the baseline or attribution was lost, stop and disclose which files remain unverified.

## Done When

- Only the active stage file and active host harness were loaded for each phase.
- When Stage 1 proves the request is already satisfied, finish with that evidence. Otherwise require Gate 1 approval before writing and all subsequent gates before Step 5 handoff.
