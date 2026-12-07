# AGENTS.md — `swift-super-review`

`swift-super-review` is a zero-runtime, Swift-only Codex plugin (`Codex CLI` & `Codex App`) with 8 skills across three strict write-authority tiers:
- **Strictly read-only review skills** (`$swift-review`, `$swift-defects`, `$swift-design`, `$swift-perf`, `$swift-tests`): never modify the work repository or `~/.codex/swift-craft/<project-slug>/`.
- **Zero-footprint local memory writers** (`$swift-learn`, `$swift-profile-init`): write **only** inside `~/.codex/swift-craft/<project-slug>/` after showing the draft/diff and receiving explicit user approval. `$swift-learn` never touches the work repository; `$swift-profile-init` writes `.super-review/profile.md` inside the work repository only on explicit `--in-repo` opt-in.
- **Spec-gated implementation skill** (`$swift-craft`): reads `~/.codex/swift-craft/<project-slug>/` read-only and writes Swift application code in the work repository **only after** Spec Gate approval (never writes config/memory files in the work repo).

Maintaining this plugin repository itself permits edits, builds, validation, and tests.

## Repository Ownership & Single Source of Truth

- **`shared/*.md`**: Canonical source for all 7 cross-skill modules (`phase0-profile.md`, `project-memory.md`, `version-gates.md`, `challenger-core.md`, `codex-harness.md`, `output-contract.md`, `finding-template.md`).
- **`skills/<skill>/references/shared/`**: Generated build copies produced by `npm run build` (`node scripts/build.ts`). **Never edit `references/shared/` directly** — edit `shared/*.md` and run `npm run build`.
- **Self-contained skills**: Every skill under `skills/` must resolve all internal markdown links within its own folder. Cross-skill `../` links escaping a skill directory are forbidden.
- **Zero runtime / zero MCP servers**: Never add `mcp.json`, `mcpServers` in `.codex-plugin/plugin.json`, `runtime/`, or background daemons. Phase 0 may only call read-only MCP tools already configured by the user in Codex.
- **Zero hardcoded models**: Never pin a model name in `shared/`, `skills/`, or docs. Every Codex child inherits the active session model and reasoning effort unless explicitly overridden by the user.
- **Portable paths only**: Never commit machine-local `/Users/...` paths; always use portable `~/...` or repo-relative paths.
- **Swift-only scope**: Keep all skills and shared modules strictly focused on Swift, SwiftUI, UIKit hybrid, BDUI, and Apple/iOS ecosystems.

## Required Verification Before Committing

Run all three commands (requires Node.js `>=22.6.0`, zero npm packages needed):

```bash
npm run build
npm run validate
npm test
```

## Versioning

Update `version` in `package.json` and run `npm run build` to automatically sync `.codex-plugin/plugin.json`, `.agents/plugins/marketplace.json`, and every `skills/*/SKILL.md` frontmatter `metadata.version`.
