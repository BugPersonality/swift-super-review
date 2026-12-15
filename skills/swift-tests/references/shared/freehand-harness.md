# Microsoft FreeHand Orchestration Harness

This plugin runs natively in **Microsoft FreeHand** (`microsoft/FreeHand`, PyPI `freehand-ai`) using the same `SKILL.md` skills installed in `~/.freehand/skills/` (invoked as `/swift-craft`, `/swift-review`, `/swift-learn`, etc.) and the same out-of-repo memory (`~/.codex/swift-craft/<project-slug>/`, see [memory-read-contract.md](memory-read-contract.md)).

> **Host-Gating (Load Only One Harness):** Load this file only when running inside **Microsoft FreeHand** (single `bash` tool, editable history file, `/swift-*`). In **Codex CLI / Codex App**, load [codex-harness.md](codex-harness.md) instead — never load both harnesses into the same context.

## 1. Auth & Model Inheritance

- Authenticate via `freehand login` (`~/.freehand/auth.json` or `~/.freehand/config.json`).
- **NEVER hardcode a model identifier or pass `--model` / `--provider`** when invoking headless `freehand -p` unless the user explicitly requested a model override. Every child inherits the active `~/.freehand/config.json` model and auth profile.

## 2. Safety & Write Boundaries (No Built-In Sandbox)

FreeHand executes `bash` under local OS user permissions **without a built-in sandbox**:
- Never run FreeHand on untrusted third-party repositories outside a container or VM.
- **Review skills (`/swift-review`, `/swift-defects`, `/swift-design`, `/swift-perf`, `/swift-tests`) — Mandatory Read-Only Guard:**
  1. In Phase 0, snapshot the worktree: `BEFORE_STATUS="$(git status --porcelain 2>/dev/null || true)"`.
  2. Never run mutating shell commands, formatters, builds, tests, `git checkout`, or `git commit` during a review.
  3. Re-check `git status --porcelain` before printing the final report and flag any external path drift.
  4. Keep `~/.codex/swift-craft/<project-slug>/` read-only during review; confirmed-only Batch Inline Learning Footer updates write there **only after** explicit user approval.
- **`/swift-craft` (Spec-Gated Sequential Write Workers):**
  1. Remain strictly read-only through Stage 1 Spec Gate approval. Using a dedicated `git worktree` for large refactors is worktree-safe under canonical `git-common-dir` memory resolution.
  2. Run Stage 2 (Scaffold) and Stage 3 (Implement) workers **strictly sequentially in the foreground** — **never in parallel and never with `&`** — restricted to Spec Gate approved paths.
  3. These are behavioral instructions, not OS-enforced permissions. Compare baseline content, index and last checkpoint at Gates 2 and 3 per the craft workflow. Stop on conflicts without rollback. Return fixes to Stage 3, repeat Gate 3 and obtain a fresh Stage 4 review. Keep Stage 4 reviewer strictly read-only with zero author rationale, and keep `~/.codex/swift-craft/<project-slug>/` read-only until confirmed Batch Inline Learning Footer approval.
- **User's MCP servers (Phase 0 only):** Call read-only tools on MCP servers configured via `freehand mcp` (never bundle an MCP server or mutate tickets/MRs).

## 3. Role-Scoped Loading & History Hygiene

- Load only the files needed for the current phase (in `/swift-craft`, load only the active stage file; in reviews, load `output-contract.md` only for report synthesis).
- Gather diff, build manifests, linter configs, `git status --short`, and closest siblings in compact `bash` commands during [phase0-profile.md](phase0-profile.md).
- After Phase 0 and after harvesting worker outputs, prune bulky raw `git`/`rg` logs from FreeHand's editable history while preserving the compact `Context Packet` (with full untruncated `active_rules_inline`), Zone Map, and verified findings.

## 4. Isolated Workers via Headless `freehand -p`

Write each worker's self-contained prompt under a temporary directory cleaned on exit (`RUN_DIR="$(mktemp -d "${TMPDIR:-/tmp}/swift-super-review.XXXXXX")"; trap 'rm -rf "$RUN_DIR"' EXIT`), passing only role instructions, exact paths (including [version-gates.md](version-gates.md)), and the verbatim `Context Packet`.

- **Read-only Review Readers (1 lens per worker; parallel or waves):**
  ```bash
  # Omit --model/--provider to inherit ~/.freehand/config.json.
  # Batch in waves when limiting concurrency; never silently collapse lenses on multi-module diffs.
  freehand -p - < "$RUN_DIR/reader-1.prompt.md" > "$RUN_DIR/reader-1.out.md" 2> "$RUN_DIR/reader-1.err" &
  freehand -p - < "$RUN_DIR/reader-2.prompt.md" > "$RUN_DIR/reader-2.out.md" 2> "$RUN_DIR/reader-2.err" &
  wait
  ```
  Pairing related lenses is allowed only on small single-module diffs with separate per-lens coverage and explicit report disclosure. Re-run a failed/malformed worker once or mark its lens `unfinished`.
- **Blind Challenger (single-shot immutable call):** pass all stripped candidates + verbatim `Context Packet` in one `freehand -p` invocation (never trickle follow-ups; never pass Reader reasoning).
- **`/swift-craft` Post-Spec-Gate Workers (strictly sequential — NO `&`):**
  ```bash
  # Stage 2 (Staged mode only) -> Gate 2 baseline comparison -> Stage 3 -> Gate 3 -> Stage 4 (read-only)
  freehand -p - < "$RUN_DIR/stage2-scaffold.prompt.md" > "$RUN_DIR/stage2.out.md" 2> "$RUN_DIR/stage2.err"
  # Stop here until Gate 2 passes. Run only the active stage command.
  freehand -p - < "$RUN_DIR/stage3-implement.prompt.md" > "$RUN_DIR/stage3.out.md" 2> "$RUN_DIR/stage3.err"
  # Stop here until Gate 3 passes.
  freehand -p - < "$RUN_DIR/stage4-review.prompt.md"    > "$RUN_DIR/stage4.out.md" 2> "$RUN_DIR/stage4.err"
  ```

## 5. Review → Follow-up Edit Transition & Fallbacks

- **Review → Edit transition:** If the user asks to apply fixes in the same chat after a read-only review, switch to `/swift-craft` coding discipline (closest siblings per target package, root-invariant protection on simplification, sibling sweep, file-scoped linters, honest `Проверено / Не проверено`).
- **Writable-worker fallback (`/swift-craft`):** If nested `freehand -p` is unavailable for Stages 2–3, execute them sequentially in the parent (retaining a fresh read-only Stage 4 if possible) and disclose: `Ограниченный режим (без изолированных write-сабагентов)`.
- **Single-agent review fallback:** If nested `freehand -p` cannot run during review, execute lenses and the 5-line challenge sequentially in-session and disclose: `Ограниченный режим (один агент без изолированного Challenger)`.
