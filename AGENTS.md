# AGENTS.md — `swift-super-review`

`swift-super-review` is a zero-runtime, Swift-only Codex plugin (`Codex CLI` & `Codex App`). Reviewing a user's Swift codebase is strictly **read-only** (except `$swift-profile-init`, which writes only `.super-review/profile.md` after explicit user confirmation). Maintaining this repository permits edits, builds, validation, and tests.

## Repository Ownership & Single Source of Truth

- **`shared/*.md`**: Canonical source for cross-skill rules (`phase0-profile.md`, `version-gates.md`, `challenger-core.md`, `codex-harness.md`, `output-contract.md`, `finding-template.md`).
- **`skills/<skill>/references/shared/`**: Generated build copies produced by `npm run build` (`node scripts/build.ts`). **Never edit `references/shared/` directly** — edit `shared/*.md` and run `npm run build`.
- **Self-contained skills**: Every skill under `skills/` must resolve all internal markdown links within its own folder. Cross-skill `../` links are forbidden.
- **Zero runtime / zero MCP servers**: Never add `mcp.json`, `mcpServers` in `.codex-plugin/plugin.json`, `runtime/`, or background daemons. Phase 0 may only call read-only MCP tools already configured by the user in Codex.
- **Zero hardcoded models**: Never pin a model name in `shared/` or `skills/`. Every Codex child inherits the active session model and reasoning effort unless explicitly overridden by the user.
- **Swift-only scope**: Keep all skills and shared modules strictly focused on Swift, SwiftUI, UIKit hybrid, BDUI, and Apple/iOS ecosystems.

## Required Verification Before Committing

Run all three commands (requires Node.js `>=22.6.0`, zero npm packages needed):

```bash
npm run build
npm run validate
npm test
```

## Versioning

Update `version` in `package.json` and run `npm run build` to sync `.codex-plugin/plugin.json` and `.agents/plugins/marketplace.json`. Keep `SKILL.md` frontmatter `metadata.version` aligned when releasing skill changes.
