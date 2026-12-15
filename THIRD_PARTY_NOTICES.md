# Third-Party Notices

`swift-super-review` is an independent Swift-only code review plugin for OpenAI Codex CLI and Codex App. Its core review architecture (read-only analysis, proof-by-trace findings, fresh-context specialist readers, blind challenger verification, and zero-runtime Codex plugin packaging) is inspired by:

- **[Dankosik/super-review](https://github.com/Dankosik/super-review)** (MIT License) — architectural inspiration for multi-lens specialist passes, independent blind challenge, self-contained skill packaging, and `.codex-plugin` / `.agents/plugins/marketplace.json` conventions.
- **[Agent Skills](https://agentskills.io)** — portable `SKILL.md` layout and skill metadata format.
- **Swift Evolution & Apple Platform Documentation** — authoritative reference for Swift 5.9–6.4 concurrency semantics, SwiftUI/UIKit lifecycles, and iOS 15–27 SDK availability gates.

This plugin ships **no third-party runtime code, MCP servers, daemons, or external npm dependencies**. All build and validation scripts run directly on Node.js (`^22.18.0 || >=24.0.0`) using built-in modules only.
