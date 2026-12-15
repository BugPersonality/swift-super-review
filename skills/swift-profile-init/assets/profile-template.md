# Project Profile Template (`profile.md`)

Starter template for `$swift-profile-init` (and missing `profile.md` during `$swift-learn bootstrap` / `rebuild`).

> **Zero-footprint & language note:** default location is `~/.codex/swift-craft/<project-slug>/profile.md` (zero files inside the work repo; `.super-review/profile.md` only on explicit `--in-repo` opt-in). Keep the profile compact and fact-dense — omit zones that do not exist in the repository and never embed machine-local home paths. Present user-facing drafts and notes in **Russian** unless the user works in another language.

```markdown
# Project Profile — <project-name>

> Local project profile (`~/.codex/swift-craft/<project-slug>/profile.md`, or `.super-review/profile.md` when shared `--in-repo`). Read in Phase 0; refresh with `$swift-profile-init`.

## Memory Identity
- `project_slug`: "<repo-basename>-<hash6>"
- `repo_basename`: "<repo-basename>"

## Target & Toolchain (Hard Target Lock)
- `build_sdk`: "unknown"
- `swift_compiler`: "unknown"
- `ios_min`: "16.0" # Source: <manifest path>
- `xcode_min`: "16.x" # or unknown
- `swift_language_mode`: "5.10" # 5 | 5.10 | 6
- `swift_strict_concurrency`: "targeted" # minimal | targeted | complete | unset
- `swift_approachable_concurrency`: "unset_inherited" # explicit_on | explicit_off | unset_inherited
- `swift_default_actor_isolation`: "unset_inherited" # explicit_on(MainActor) | explicit_off(nonisolated) | unset_inherited
- `build_system`: ["SPM"] # SPM | Tuist | XcodeGen | Xcode | CocoaPods | Bazel
- `dependency_roots`: [".build/checkouts"] # omit if none

## Architectural Zones (Per-Module Rules)
- **BDUI (Server-Driven UI):**
  - paths: ["Modules/BDUI/**"]
  - rules: "Decode unknown widgets/actions into safe fallback; keep backend widget IDs stable; separate root widget invariants from lossy list element filtering; keep business logic outside Views."
- **Native SwiftUI:**
  - paths: ["Features/**"]
  - pattern: "MVVM (ObservableObject + @StateObject)" # record real module pattern: MV | MVVM | TCA | VIPER
  - rules: "Views render prepared ViewState and forward intents; formatting and mapping stay outside body."
- **UIKit / Hybrid:**
  - paths: ["LegacyUIKit/**"]
  - rules: "Preserve UIKit architecture; verify UIHostingController/UIViewRepresentable lifecycle and weak delegates."

## Shared UI Roots & Blast-Radius Protected Paths
- `shared_ui_roots`:
  - "Modules/DesignSystem/**"
  - "Modules/SharedUI/**"
- `blast_radius_watch`:
  - "Modules/DesignSystem/**"
  - "Modules/BDUI/Core/**"
  - "Modules/Core/**"
- `shared_change_policy`: "Edit shared modules only when explicitly required by the task; keep screen-specific flags out of shared APIs."

## Linters, Formatters & Team Docs (Do Not Duplicate)
- `linters`: [".swiftlint.yml", ".swiftformat"]
- `team_docs`: ["AGENTS.md"]

## Stack: Persistence, Images & Testing
- `persistence`: "CoreData" # CoreData | SwiftData | GRDB | Realm | None
- `image_loading`: "Kingfisher" # Nuke | Kingfisher | SDWebImage | Custom | AsyncImage
- `test_framework`: "XCTest" # XCTest | Swift Testing | Mixed
- `test_platform`: "iOS Simulator" # Swift Testing Exit Tests are banned on iOS Simulator/Device
- `snapshot_testing`: "none" # swift-snapshot-testing | none

## Project-Specific Exceptions
- <Document intentional team exceptions here so reviewers suppress false positives>
```
