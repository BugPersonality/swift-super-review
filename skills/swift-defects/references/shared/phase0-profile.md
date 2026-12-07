# Phase 0: Context, Target Lock & Per-Module Profiling

Run Phase 0 in the Orchestrator (strictly read-only) **before** spawning any Reader or Challenger. Build a compact **Context Packet** and pass it to every child so no specialist guesses deployment targets, business scope, or local module conventions.

## 0.1 Task Scope Contract

Determine what the change is actually supposed to accomplish:

1. **Explicit task context (highest priority):**
   - If the user attached/linked an FFD file, spec, or requirements text: read it directly.
   - If the user provided a ticket ID or issue URL (Jira, Linear, YouTrack, GitHub Issue, Notion, etc.) and has an **already-configured read-only MCP server** in Codex: fetch the ticket summary, acceptance criteria, and explicit non-goals using read-only MCP tools only. Never mutate tickets, post comments, or require a plugin-bundled MCP server.
2. **Fallback (`diff-only`):**
   - If no FFD, ticket, or requirements are given, mark `task_source: diff-only`.
   - Do **not** invent business requirements. Judge scope strictly by internal coherence of the diff and explicit user prompt focus.

Produce a concise **Task Scope Contract**:
- `goal`: 1–3 sentences of required behavior.
- `in_scope`: explicit features, screens, or APIs required.
- `out_of_scope`: explicit non-goals or untouched areas (especially shared components not mentioned in the task).

## 0.2 Universal Build-System & Target Detection (Zero Lock-In)

Never assume a single iOS build tool. Adaptively inspect whichever manifests exist in the repository root and touched module paths:

| Build System | Files to Inspect | What to Extract |
| :--- | :--- | :--- |
| **SwiftPM** | `Package.swift`, `Package.resolved`, local packages in `Packages/`, `Modules/`, `Features/`, `Tuist/Package.swift` | `swift-tools-version`, `.iOS(.vXX)`, `swiftLanguageModes`, `.enableUpcomingFeature(...)`, `.defaultIsolation(...)`, resolved versions |
| **Tuist** | `Project.swift`, `Workspace.swift`, `Tuist.swift`, `Tuist/ProjectDescriptionHelpers/*.swift` | `deploymentTargets: .iOS("...")`, shared `SettingsDictionary` (`IPHONEOS_DEPLOYMENT_TARGET`, `SWIFT_VERSION`, concurrency flags) |
| **XcodeGen** | `project.yml`, included `*.yml` fragments | `deploymentTarget.iOS`, `settings.base` / target settings |
| **Xcode** | `*.xcodeproj/project.pbxproj`, `*.xcworkspace`, `*.xcconfig` | `IPHONEOS_DEPLOYMENT_TARGET`, `SWIFT_VERSION`, `SWIFT_STRICT_CONCURRENCY`, `SWIFT_APPROACHABLE_CONCURRENCY`, `SWIFT_DEFAULT_ACTOR_ISOLATION` |
| **CocoaPods** | `Podfile`, `*.podspec` | `platform :ios, '...'`, `s.ios.deployment_target`, `s.swift_version` |
| **Bazel** | `BUILD`, `BUILD.bazel`, `*.bzl` | `minimum_os_version`, `copts` (`-swift-version`, `-strict-concurrency`, `-enable-upcoming-feature`) |

### Concurrency Setting States (Mandatory 3-State Distinction)

For `SWIFT_APPROACHABLE_CONCURRENCY` and `SWIFT_DEFAULT_ACTOR_ISOLATION`, distinguish all three states — **never assume defaults**:
- `explicit_on`: explicitly enabled in build settings / `Package.swift` (`YES` or `MainActor` / `.defaultIsolation(MainActor.self)`).
- `explicit_off`: explicitly disabled (`NO` or `nonisolated`).
- `unset_inherited`: not set in inspected configs; treat effective isolation conservatively and avoid flagging isolation defaults without proof from target settings.

If multiple targets have different deployment targets, record the **lowest `ios_min` applicable to each touched module** (if shared across targets, use the lowest consumer `ios_min`). If `ios_min` cannot be determined from any manifest, state `ios_min: unknown (assumed conservative iOS 15)` and mark version-dependent checks accordingly.

## 0.3 Per-Module Zone & Style Profiling

A single iOS repository frequently mixes **BDUI**, **Native SwiftUI** (MV / MVVM / TCA / VIPER / custom), and **UIKit hybrid** modules. Never apply one monolithic architecture assumption across the whole repo.

Resolve style and architecture **per touched module/folder** using strict precedence:

1. `.super-review/profile.md` (explicit project map, if present)
2. `AGENTS.md`, `CLAUDE.md`, `ARCHITECTURE.md`, `CONTRIBUTING.md`, or module-local `README.md`
3. Linter & formatter configs: `.swiftlint.yml`, `.swiftformat`, `.swift-format`, `.editorconfig`
   - Record enabled rules (do **not** duplicate linter findings in review) and explicitly disabled rules (do **not** contradict team opt-outs).
4. **Local sibling evidence (mandatory for every touched module):** inspect header/skeleton + 3–5 recent sibling `.swift` files in the **same module/folder** to confirm:
   - Zone classification: `bdui` | `native-swiftui` | `uikit-hybrid` | `shared-core` | `tests`
   - Local pattern: state ownership (`ObservableObject`/`@StateObject` vs `@Observable` vs TCA `Store`), View/ViewModel split, naming, dependency injection, error handling.

### Shared UI & Dependency Checkout Discovery

Also record in the Context Packet:
- **`shared_ui_roots`**: existing shared UI/component directories in the repo (e.g., `DesignSystem`, `CoreUI`, `SharedUI`, `UIComponents`, `Components`, `Shared`, `CommonUI`, `BDUI/Core`, `Extensions`). Readers use these paths to detect both **reinvented components** and **shared blast radius**.
- **`dependency_roots`**: read-only local package checkouts when verifying third-party behavior (`.build/checkouts`, `DerivedData/*/SourcePackages/checkouts`, `Pods/`, `Tuist/.build/checkouts`, `Vendor/`). Never treat unresolved guesses about dependencies as facts.

## Compact Context Packet Format

Pass this block verbatim to every Reader and Challenger:

```yaml
project_profile:
  build_systems: [spm, tuist] # detected
  ios_min: "15.0"             # per-module overrides listed below if different
  xcode_toolchain: "16.x"     # or unknown
  swift_language_mode: "5"    # "5" | "6" | per-target
  swift_strict_concurrency: "targeted" # minimal | targeted | complete | unknown
  swift_approachable_concurrency: "unset_inherited" # explicit_on | explicit_off | unset_inherited
  swift_default_actor_isolation: "unset_inherited"  # explicit_on(MainActor) | explicit_off(nonisolated) | unset_inherited
  linters: [".swiftlint.yml", ".swiftformat"]
  shared_ui_roots: ["Modules/DesignSystem", "Modules/BDUI/Core"]
  dependency_roots: ["Tuist/.build/checkouts"]
zones:
  - path: "Features/Checkout"
    zone: "native-swiftui"
    pattern: "MVVM + ObservableObject (per 4 siblings)"
    ios_min: "15.0"
  - path: "Features/HomeFeed"
    zone: "bdui"
    pattern: "Server-Driven Widgets + WidgetMapper (per 3 siblings)"
    ios_min: "15.0"
task_scope_contract:
  source: "mcp:IOS-1422" # or "ffd:docs/spec.md" | "prompt" | "diff-only"
  goal: "..."
  in_scope: ["..."]
  out_of_scope: ["..."]
```
