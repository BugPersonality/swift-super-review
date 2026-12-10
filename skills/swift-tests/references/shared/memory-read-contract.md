# Local Memory Read Contract (`~/.codex/swift-craft/<project-slug>/`)

Review skills and `$swift-craft` read project-scoped style memory stored **outside** the work repository (`~/.codex/swift-craft/<project-slug>/`) without leaving files or `.gitignore` edits in the work repo.

Backward-compatible memory filenames: `profile.md`, `taste-rules.md`, `exemplars.md`, `components-index.md`, and optional `gotchas.md`.

## 1. List-First Zero-Runtime Discovery (Worktree-Safe)

Resolve the project's memory directory in Phase 0 with a single directory listing before any hashing:

```bash
COMMON_DIR="$(git rev-parse --git-common-dir 2>/dev/null || true)"
if [ -n "$COMMON_DIR" ]; then
  CANONICAL="$(cd "$COMMON_DIR" && pwd -P)"
  RAW_NAME="$(basename "$(dirname "$CANONICAL")")"
  [ "$(basename "$CANONICAL")" != ".git" ] && RAW_NAME="$(basename "$CANONICAL" .git)"
else
  CANONICAL="$(pwd -P)"
  RAW_NAME="$(basename "$CANONICAL")"
fi
BASE="$(printf '%s' "$RAW_NAME" | tr '[:upper:]' '[:lower:]' | sed -E 's/[^a-z0-9]+/-/g; s/^-+//; s/-+$//')"
BASE="${BASE:-swift-project}"
ls -d "$HOME/.codex/swift-craft/${BASE}"* 2>/dev/null || ls "$HOME/.codex/swift-craft" 2>/dev/null
```

Resolve deterministically with **identical read and write precedence** (eliminating read/write split-brain):
- **0 matches:** set `local_memory_path: none (zero-config)` and continue from repo manifests, linters, and local siblings. Never create memory files during discovery.
- **1 unambiguous match** (e.g., `<BASE>-<HASH6>` or `<BASE>`): verify the repo basename in `profile.md` if present and load it immediately. This works across `git worktree` checkouts and moved folders.
- **2+ matches** (e.g., both `<BASE>` and `<BASE>-<HASH6>`): compute `HASH6="$(printf '%s' "$CANONICAL" | (shasum -a 256 2>/dev/null || sha256sum) | cut -c1-6)"` from the canonical `git-common-dir` path (`pwd -P` outside git). Prefer `<BASE>-<HASH6>` first if present, else the unambiguous `<BASE>`, and warn the user in one line that duplicate memory folders exist (recommend `$swift-learn compact` or `$swift-learn rebuild`).

## 2. Full Untruncated Semantic Loading

Never rely on truncated grep previews or filename globs alone:
1. Read `profile.md` and `components-index.md` when present.
2. Scan `taste-rules.md` and `gotchas.md` and select every rule matching the touched files' **semantic `Scope` (architectural zone + code role)** — while still honoring legacy `applies_to:` / canonical tag sections during migration.
3. Read the **full untruncated text** of every matched rule (`Scope`, `Rule`, `Boundary`, `Anchor`, optional `Pitfall:`, and positive Swift snippet) and embed it verbatim in `active_rules_inline` inside the Phase 0 `Context Packet` passed to every child agent (Readers, Challenger, and `$swift-craft` stages).
4. Match relevant live repo paths from `exemplars.md` into `matched_exemplars` (verify each path still exists before relying on it).

## 3. Policy Precedence

Resolve conflicts in strict order:
1. **Level 1 — Hard Target Lock & Platform Safety ([version-gates.md](version-gates.md)):** `ios_min`, Swift/Xcode concurrency flags, and the iOS Exit Tests ban. Never overridden by memory, exemplars, or specs.
2. **Level 2 — Approved Spec Gate (`$swift-craft`) & Verified Project Policy:** `active_rules_inline` (`taste-rules.md`, `gotchas.md`), `profile.md`, `exemplars.md`, `components-index.md`, optional `.super-review/profile.md`, repo docs (`AGENTS.md`, `ARCHITECTURE.md`), and active linter configs. A generic numeric field in a proto/DTO schema (e.g., `int32`/`Int`) **never** overrides DesignSystem spacing/style token rules; deviating requires explicit product spec/Figma or confirmed payload proof.
3. **Level 3 — Local Sibling Evidence:** recent sibling `.swift` files in the touched module/package.

## 4. Batch Inline Learning Footer (Confirmed-Only)

At the end of `$swift-craft` (especially rework turns) or a review skill follow-up, if transferable corrections or policy-based rejections occurred, append one compact **Russian** footer with three short groups:
1. **Расширить существующие правила** — rules already in memory whose `Scope` or `Boundary` should be broadened instead of creating duplicates.
2. **Новые принципы (`Из правки → Принцип`)** — rules passing the 3rd-Widget Test (general enough to apply to an unseen widget in another package without naming today's files).
3. **Пропущено (одноразовое)** — task-specific contracts intentionally not persisted.

Ask for one-word confirmation (`да / 1,2 / нет`). Write **only** inside `~/.codex/swift-craft/<project-slug>/` (never inside the work repository) and **only after** explicit user approval.
