# AGENTS.md — `swift-super-review`

## Engineering judgment

Apply these [grounded-agents](https://github.com/Dankosik/grounded-agents/blob/main/AGENTS.md) principles within the plugin boundaries below.

- Start with a real task, caller, or trust boundary. Challenge proposed diagnoses, including your own, against the current source. If the behavior already meets the contract, explain why and leave it alone.
- For each new or retained rule, guard, fallback, or abstraction in scope, identify what breaks without it. Preserve safeguards for real risks, especially irreversible effects. Measure before optimizing and avoid assuming future scale or compatibility obligations.
- Fix the cause across affected callers, contracts, and tests. Remove superseded paths within scope. Reuse project code, then platform facilities, then installed dependencies at verified versions.
- After two failed fixes for the same issue, test the underlying assumption directly before trying a third. Verify observable results without weakening gates. Distinguish a valid plugin package from observed agent behavior and name any verification gaps.

## Plugin boundaries

`swift-super-review` is a zero-runtime, Swift-only plugin for `Codex CLI`, `Codex App`, and `Microsoft FreeHand` with 8 skills across three write-authority tiers:
- **Read-only review skills** (`$swift-review`, `$swift-defects`, `$swift-design`, `$swift-perf`, `$swift-tests`): strictly read-only in the work repository; `~/.codex/swift-craft/<project-slug>/` stays read-only during review and accepts confirmed-only Batch Inline Learning Footer updates only after explicit user approval.
- **Zero-footprint local memory writers** (`$swift-learn`, `$swift-profile-init`): write **only** inside `~/.codex/swift-craft/<project-slug>/` after showing the Russian preview/diff and receiving explicit user approval. `$swift-learn` never touches the work repository; `$swift-profile-init` writes `.super-review/profile.md` inside the work repository only on explicit `--in-repo` opt-in and approval.
- **Spec-gated staged implementation skill** (`$swift-craft`): strictly read-only through Stage 1 Spec Gate approval; post-Spec-Gate writes Swift application code in the work repository via sequential write subagents (never writes config/memory files in the work repo), followed by a fresh read-only Stage 4 reviewer; `~/.codex/swift-craft/<project-slug>/` stays read-only until confirmed Batch Inline Learning Footer approval.

Maintaining this plugin repository itself permits edits, builds, validation, and tests.

## Repository Ownership & Single Source of Truth

- **`shared/*.md`**: Canonical source for all 9 cross-skill modules (`phase0-profile.md`, `memory-read-contract.md`, `project-memory.md`, `version-gates.md`, `codex-harness.md`, `freehand-harness.md`, `finding-template.md`, `challenger-core.md`, `output-contract.md`).
- **`skills/<skill>/references/shared/`**: Generated build copies selectively synced per `SKILL_SHARED_MAP` in `scripts/build.ts` (`npm run build`). Never edit `references/shared/` directly — edit `shared/*.md` and run `npm run build`.
- **Self-contained, reachable skills**: Every skill under `skills/` resolves all internal markdown links within its own folder (zero cross-skill `../` links), and every `.md` file under `references/` and `assets/` must be reachable from `SKILL.md`.
- **Language boundary**: Keep internal instructions (`shared/*.md`, `skills/**/*.md`, `AGENTS.md`) in crisp intent-first English; keep all user-facing output (reports, Spec Gate, questions, memory previews/diffs, Batch Inline Learning Footer) strictly in Russian (Swift symbols, paths, and snippets in English) unless the user requests another language.
- **Zero runtime / zero MCP servers**: Never add `mcp.json`, `mcpServers` in `.codex-plugin/plugin.json`, `runtime/`, or background daemons. Phase 0 may only call read-only MCP tools already configured by the user.
- **Zero hardcoded models**: Never pin a model name anywhere (`shared/`, `skills/`, `evals/`, docs). Every child inherits the active session model and reasoning effort unless explicitly overridden by the user.
- **Portable paths & positive Swift snippets**: Never commit machine-local `/Users/...` paths (use `~/...` or repo-relative paths) and never embed `// ❌` bad-code lines inside fenced Swift code blocks.
- **Swift-only scope**: Keep all skills and shared modules strictly focused on Swift, SwiftUI, UIKit hybrid, BDUI, and Apple/iOS ecosystems.

## Required Verification Before Committing

Run all three commands (requires Node.js `^22.18.0 || >=24.0.0`, zero npm packages needed):

```bash
npm run build
npm run validate
npm test
```

## Versioning

Update `version` in `package.json` and run `npm run build` to automatically sync `.codex-plugin/plugin.json`, `.agents/plugins/marketplace.json`, and every `skills/*/SKILL.md` frontmatter `metadata.version`.
