# Local Memory Read Contract (`~/.codex/swift-craft/<project-slug>/`)

Review skills and `$swift-craft` read project-scoped style memory stored **outside** the work repository (`~/.codex/swift-craft/<project-slug>/`) without leaving files or `.gitignore` edits in the work repo.

Backward-compatible memory filenames: `profile.md`, `taste-rules.md`, `exemplars.md`, `components-index.md`, and optional `gotchas.md`.

## 1. Exact Project Identity

Use [Phase 0 §0.3](phase0-profile.md) for identical read and write precedence. Read only the exact `<BASE>-<HASH6>` target, including during follow-up. If absent, use `none (zero-config)`. Never bind or migrate legacy memory during review or craft.

## 2. Full Untruncated Semantic Loading

Never rely on truncated grep previews or filename globs alone:
1. Read `profile.md` for the target module and check it against live manifests. Use `components-index.md` to locate existing symbols. Verify paths, signatures and consumers in current source. A missing or stale entry calls for a source search.
2. Match `taste-rules.md` and `gotchas.md` across all tags by **semantic `Scope` (zone + code role)**. In `$swift-craft`, include planned roles before files exist. Re-match when discovery adds a role or the target changes. Check `Boundary` against the actual task. A tag, `Anchor`, filename or legacy `applies_to:` glob may guide discovery but cannot prove or veto a semantic match. Keep legacy exceptions within their documented scope. Never broaden a short legacy trap by guessing its missing boundary.
3. Read the **full untruncated text** of every matched rule (`Scope`, `Rule`, `Boundary`, `Anchor`, optional snippet, `Pitfall:` and provenance). Pass applicable entries verbatim in `active_rules_inline` to every child. Retain the rule even if its illustrative path has moved. Exclude out-of-scope examples and rules.
4. Open relevant live paths from `exemplars.md` for their stated role and record them in `matched_exemplars`. When a path is stale, search for the symbol or its current equivalent. Do not repair memory during discovery.

## 3. Policy Precedence

Resolve conflicts in strict order:
1. **Level 1 — Hard Target Lock & Platform Safety ([version-gates.md](version-gates.md)):** `ios_min`, Swift/Xcode concurrency flags, and the iOS Exit Tests ban. Never overridden by memory, exemplars, or specs.
2. **Level 2 — Approved Spec Gate (`$swift-craft`) & Verified Project Policy:** `active_rules_inline` (`taste-rules.md`, `gotchas.md`), `profile.md`, optional `.super-review/profile.md`, repo docs (`AGENTS.md`, `ARCHITECTURE.md`), and active linter configs. A generic numeric field in a proto/DTO schema (e.g., `int32`/`Int`) **never** overrides DesignSystem spacing/style token rules; deviating requires explicit product spec/Figma or confirmed payload proof.
3. **Level 3 — Local Sibling Evidence:** current same-role examples from the target module, including verified exemplars. Copy only compatible conventions. The index describes candidates, not policy.

When two verified rules disagree for the same scope, preserve both sources. Look for an explicit exception or superseding decision and check live module boundaries. If neither resolves the conflict, do not report a policy violation or silently choose the newest entry. Surface the decision in Russian. Independent runtime defects still stand. In craft, resolve material conflicts before coding. Only a specific approved exception overrides an applicable style rule for this task. Ordinary plan approval never silently waives it or changes stored memory.

## 4. Batch Inline Learning Footer (Confirmed-Only)

At the end of `$swift-craft` (especially rework turns) or a review skill follow-up, if transferable corrections or policy-based rejections occurred, append one compact **Russian** footer with three short groups:
1. **Расширить существующие правила** — rules already in memory whose `Scope` or `Boundary` should be broadened instead of creating duplicates.
2. **Новые принципы (`Из правки → Принцип`)** — rules passing the 3rd-Widget Test (general enough to apply to an unseen widget in another package without naming today's files).
3. **Пропущено (одноразовое)** — task-specific contracts intentionally not persisted.

Show the numbered changes and exact target. Apply only selected items, nothing on cancellation. Ask for one-word confirmation (`да / 1,2 / нет`). Write **only** inside `~/.codex/swift-craft/<project-slug>/` (never inside the work repository) and **only after** explicit user approval.
