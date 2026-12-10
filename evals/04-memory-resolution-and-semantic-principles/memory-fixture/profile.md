# Project Profile (Sample Local Memory Snapshot)

<!--
Install this snapshot into ~/.codex/swift-craft/<BASE>-<HASH6>/ before running the eval, e.g.:
  mkdir -p "$HOME/.codex/swift-craft/04-memory-resolution-and-semantic-principles-a1b2c3"
  cp evals/04-memory-resolution-and-semantic-principles/memory-fixture/*.md \
     "$HOME/.codex/swift-craft/04-memory-resolution-and-semantic-principles-a1b2c3/"

List-First discovery (`ls -d "$HOME/.codex/swift-craft/${BASE}"*`) must resolve this
`<BASE>-<HASH6>` directory automatically without dropping to `zero-config` — including
when executed from a `git worktree` (disambiguated via `git rev-parse --git-common-dir` SHA-256).
-->

## Target & Toolchain
- `project_root_basename`: "04-memory-resolution-and-semantic-principles"
- `ios_min`: "15.0"
- `swift_language_mode`: "5"
- `swift_strict_concurrency`: "targeted"
- `swift_approachable_concurrency`: "unset_inherited"
- `swift_default_actor_isolation`: "unset_inherited"

## Architectural Zones
- `Modules/DesignSystem/**`: `design-system` — shared spacing tokens (`DSSpacing`, `.dsPadding(...)`) and core UI primitives.
- `Modules/BDUI/Shared/**`: `bdui-shared` — shared BDUI DTOs, mappers (`ActionButtonMapper`), and optional visual renderers (`ActionButtonCardView`).
- `Modules/BDUI/Widgets/**`: `bdui` — server-driven widget mappers, ViewModels, and SwiftUI views.
