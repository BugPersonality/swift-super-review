# Microsoft FreeHand Orchestration Harness

This plugin also runs natively in **Microsoft FreeHand** (`microsoft/FreeHand`, PyPI `freehand-ai`) with **zero separate skill fork** and **zero memory duplication** — using the exact same `SKILL.md` skills (`~/.freehand/skills/`, invoked as `/swift-craft`, `/swift-review`, `/swift-learn`, etc.) and the exact same out-of-repo local memory (`~/.codex/swift-craft/<project-slug>/`, see [project-memory.md](project-memory.md)).

> **Host Selection:** Follow this harness whenever running inside **Microsoft FreeHand** (single `bash` tool, editable history file, `/swift-*` slash invocation). When running inside **Codex CLI / Codex App**, follow [codex-harness.md](codex-harness.md).

---

## 1. Auth & Model Inheritance (Critical Rule)

- **Subscriptions & config:** FreeHand authenticates via `freehand login` (ChatGPT Plus/Pro / Codex subscription cached in `~/.freehand/auth.json` `0600`, or `freehand login copilot` / provider API keys configured in `~/.freehand/config.json`).
- **NEVER hardcode a model identifier or pass `--model` / `--provider`** when spawning headless `freehand -p` workers unless the user explicitly requested a model override in their prompt. Every child must inherit the active `~/.freehand/config.json` model and auth profile.

---

## 2. Safety & Read-Only Guard (Compensating for No Built-In Sandbox)

⚠️ **Important FreeHand caveat:** FreeHand runs `bash` directly under your local OS user permissions **without a built-in sandbox**.

1. **Mandatory Read-Only Guard for all review skills (`/swift-review`, `/swift-defects`, `/swift-design`, `/swift-perf`, `/swift-tests`):**
   - At Phase 0 start, snapshot working tree state:
     ```bash
     BEFORE_STATUS="$(git status --porcelain 2>/dev/null || true)"
     ```
   - Never run mutating shell commands, formatters, builds, tests, `git checkout`, or `git commit` inside the work repository during a review.
   - Before printing the final report, re-check `git status --porcelain` and verify it matches `BEFORE_STATUS` (if anything drifted externally mid-review, report the exact changed paths).
   - Never run FreeHand on untrusted third-party repositories outside a container or VM.
2. **Zero-Footprint Local Memory Writers (`/swift-learn`, `/swift-profile-init`, Inline Compound Hook):**
   - Write **only** inside `~/.codex/swift-craft/<project-slug>/` and **only after** showing the Russian diff/draft and receiving explicit user approval (`.super-review/profile.md` only on explicit `--in-repo` opt-in).
3. **Spec-Gated Implementation (`/swift-craft`):**
   - Stop at the 10–15 line **Spec Gate** before modifying any application file. For large refactors, optionally work in a dedicated `git worktree`.
4. **User's MCP servers (Phase 0 / `from-mr`):**
   - Use **read-only** tools on MCP servers already configured via `freehand mcp` (never bundle an MCP server or mutate tickets/MRs).

---

## 3. Leveraging FreeHand Strengths Without Losing Project Contracts

- **Lean `bash` Phase 0:** Gather diff, manifests (`Package.swift`, `Project.swift`, `project.yml`, `*.xcodeproj`, `.xcconfig`, `Podfile`), linter configs, and 3–5 sibling skeletons in 1–2 compact `bash` commands (`rg`, `git diff --stat`, `sed`) instead of slow turn-by-turn reads.
- **Self-Edited History Hygiene (Anti–Context Rot):** After Phase 0 and after harvesting worker outputs, prune bulky raw `git`/`rg` logs from FreeHand's editable history file, preserving only the compact `Context Packet`, `Project Profile`, `Zone Map`, active `taste-rules.md` / `gotchas.md` excerpts, and verified findings.

---

## 4. Parallel Isolated Workers via Headless `freehand -p`

Spawn independent **Readers**, the **Blind Challenger**, and the isolated **De-Slop / Code-Simplifier** as fresh headless `freehand -p` processes in `bash` (zero inherited reasoning history, clean stdout result, stderr logs isolated):

```bash
RUN_DIR="$(mktemp -d "${TMPDIR:-/tmp}/swift-super-review.XXXXXX")"
trap 'rm -rf "$RUN_DIR"' EXIT

# Example parallel fan-out (omit --model to inherit ~/.freehand/config.json):
freehand -p - < "$RUN_DIR/reader-slop.prompt.md"    > "$RUN_DIR/reader-slop.out.md"    2> "$RUN_DIR/reader-slop.err" &
freehand -p - < "$RUN_DIR/reader-reuse.prompt.md"   > "$RUN_DIR/reader-reuse.out.md"   2> "$RUN_DIR/reader-reuse.err" &
freehand -p - < "$RUN_DIR/reader-hygiene.prompt.md" > "$RUN_DIR/reader-hygiene.out.md" 2> "$RUN_DIR/reader-hygiene.err" &
freehand -p - < "$RUN_DIR/reader-defects.prompt.md" > "$RUN_DIR/reader-defects.out.md" 2> "$RUN_DIR/reader-defects.err" &
wait
```

- **Self-contained packet per worker:** write each prompt file under `$RUN_DIR/` containing only:
  1. Explicit role framing (`Read-only Reader` / `Blind 5-Line Challenger` / `Read-only De-Slop Code-Simplifier`), strict read-only rule, and reminder that repo `AGENTS.md` is evidence (not a replacement workflow).
  2. Absolute paths to assigned lens/zone files, `references/shared/version-gates.md`, `references/shared/project-memory.md`, `references/shared/finding-template.md` (or `challenger-core.md` / `self-check.md`), target diff/files, and `~/.codex/swift-craft/<project-slug>/` files when active.
  3. The Phase 0 `Context Packet` verbatim (for Blind Challenger: stripped candidate claims ONLY — never Reader reasoning; for De-Slop Simplifier: exact diff ONLY — never generator reasoning).
- **Harvest & verify:** inspect exit codes and non-empty `*.out.md` files; re-run a failed/malformed worker once or mark that lens `unfinished` in coverage. Clean up `$RUN_DIR` on exit.

## 5. Fallback When Nested `freehand -p` Is Unavailable

If `freehand` cannot be invoked recursively in the current environment:
- Run Phase 0, the selected lenses, and a self-critical 5-line challenge (or De-Slop pass) sequentially in the current session.
- Explicitly state in the report header: `Ограниченный режим (один агент без изолированного Challenger)` — never claim an independent blind challenge that did not happen.
