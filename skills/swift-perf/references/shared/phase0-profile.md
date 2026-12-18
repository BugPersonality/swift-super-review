# Phase 0: Context, Target Lock & Per-Module Profiling

Run Phase 0 in the Orchestrator (strictly read-only) before spawning any child agent. Build a compact **Context Packet** and pass it verbatim to every child so no agent guesses deployment targets, business scope, active memory rules, or unverified dependencies.

Start with the requested outcome. Treat proposed causes and fixes from users, reviews and agents as hypotheses. Check them against the actual Swift target, callers and external boundaries. Respect explicit product choices and verified project policy. When the contract already holds, leave the code alone.

## 0.1 Task Scope Contract & Unverified Sources

1. **Explicit task context (highest priority):**
   - Read any attached FFD, spec, or requirements text directly.
   - If the user provides a ticket/MR ID or URL and has an already-configured **read-only** MCP server in Codex/FreeHand, fetch summary, acceptance criteria, and non-goals via read-only MCP tools only (never mutate tickets or require a bundled MCP server).
2. **Fallback (`diff-only`):**
   - Without an FFD, ticket, or requirements, mark `source: diff-only` and judge scope strictly by diff coherence and the user's prompt — never invent business requirements. Keep supplied observations separate from requirements.
3. **Unverified external sources (`unverified_sources`):**
   - Explicitly list every referenced external source you could not read (e.g., inaccessible Figma designs, external localization/CMS specs, private backend contract docs). Downstream agents must treat claims depending on these sources as unconfirmed rather than proven.
4. **Git index vs working-tree state (`git_index_status`):**
   - Run `git status --short` (read-only). If any touched file shows staged-vs-working-tree drift (`MM`, `AM`, or mixed staged/unstaged changes), record the exact inspected diff boundary in `git_index_status` and surface a one-line Russian warning in the final output — never run `git add` silently.

Summarize into `task_scope_contract`: `source`, `goal` (1–3 sentences), `in_scope`, and `out_of_scope` (explicit non-goals, especially untouched shared components). Include relevant workload bounds, measurements or compatibility commitments with their sources when known. Never infer them from a framework choice or a hypothetical future client. Ask only when a missing constraint changes a decision.

## 0.2 Universal Build-System & Target Detection

Inspect whichever build manifests exist in the repo root and touched module paths:

| Build System | Files to Inspect | What to Extract |
| :--- | :--- | :--- |
| **SwiftPM** | `Package.swift`, `Package.resolved`, local packages in `Packages/`, `Modules/`, `Features/`, `Tuist/Package.swift` | `swift-tools-version`, `.iOS(.vXX)`, `swiftLanguageModes`, `.enableUpcomingFeature(...)`, `.defaultIsolation(...)`, resolved versions |
| **Tuist** | `Project.swift`, `Workspace.swift`, `Tuist.swift`, `Tuist/ProjectDescriptionHelpers/*.swift` | `deploymentTargets: .iOS("...")`, shared `SettingsDictionary` (`IPHONEOS_DEPLOYMENT_TARGET`, `SWIFT_VERSION`, concurrency flags) |
| **XcodeGen** | `project.yml`, included `*.yml` fragments | `deploymentTarget.iOS`, `settings.base` / target settings |
| **Xcode** | `*.xcodeproj/project.pbxproj`, `*.xcworkspace`, `*.xcconfig` | `IPHONEOS_DEPLOYMENT_TARGET`, `SWIFT_VERSION`, `SWIFT_STRICT_CONCURRENCY`, `SWIFT_APPROACHABLE_CONCURRENCY`, `SWIFT_DEFAULT_ACTOR_ISOLATION` |
| **CocoaPods** | `Podfile`, `*.podspec` | `platform :ios, '...'`, `s.ios.deployment_target`, `s.swift_version` |
| **Bazel** | `BUILD`, `BUILD.bazel`, `*.bzl` | `minimum_os_version`, `copts` (`-swift-version`, `-strict-concurrency`, `-enable-upcoming-feature`) |

Record `build_sdk` and `swift_compiler` separately per module, alongside `ios_min`, Swift language mode and Xcode. Use resolved build logs, pinned toolchains or CI settings. A minimum tools version, unversioned SDKROOT or deployment target alone cannot prove the selected SDK. Mark missing data `unknown`.

### Concurrency Setting States (Mandatory 3-State Distinction)

For `SWIFT_APPROACHABLE_CONCURRENCY` and `SWIFT_DEFAULT_ACTOR_ISOLATION`, always distinguish all three states (see [version-gates.md](version-gates.md)):
- `explicit_on`: explicitly enabled in build settings / `Package.swift` (`YES` or `MainActor` / `.defaultIsolation(MainActor.self)`).
- `explicit_off`: explicitly disabled (`NO` or `nonisolated`).
- `unset_inherited`: absent from inspected configs; treat effective isolation conservatively and never assert unverified isolation defaults.

Record the **lowest `ios_min` applicable to each touched module** (for shared modules, the lowest consumer target). If no manifest reveals `ios_min`, set `ios_min: unknown (assumed conservative iOS 15)`.

## 0.3 Exact Project Identity (All Skills)

Resolve once from the project root. Always hash the physical Git common directory, even with one match. Linked worktrees share this identity. Use the physical project directory only outside Git.

```bash
set -eo pipefail
export LC_ALL=C
if COMMON_DIR="$(git rev-parse --git-common-dir 2>/dev/null)"; then
  CANONICAL="$(cd "$COMMON_DIR" && pwd -P)"
  RAW_NAME="$(basename "$CANONICAL" .git)"
  if [ "${CANONICAL##*/}" = .git ]; then RAW_NAME="$(basename "$(dirname "$CANONICAL")")"; fi
else
  [ ! -e .git ] && [ ! -L .git ] || exit 1
  CANONICAL="$(pwd -P)"
  RAW_NAME="$(basename "$CANONICAL")"
fi
BASE="$(printf '%s' "$RAW_NAME" | tr '[:upper:]' '[:lower:]' | sed -E 's/[^a-z0-9]+/-/g; s/^-+//; s/-+$//')"
HASH6="$(printf '%s' "$CANONICAL" | (shasum -a 256 2>/dev/null || sha256sum) | cut -c1-6)"
[[ "$HASH6" =~ ^[0-9a-f]{6}$ ]]
ROOT="$HOME/.codex/swift-craft"
TARGET="$ROOT/${BASE:-swift-project}-$HASH6"
for path in "$HOME/.codex" "$ROOT" "$TARGET"; do
  if [ -L "$path" ] || { [ -e "$path" ] && [ ! -d "$path" ]; }; then exit 1; fi
done
for file in profile.md taste-rules.md components-index.md exemplars.md gotchas.md; do
  if [ -L "$TARGET/$file" ] || { [ -e "$TARGET/$file" ] && [ ! -f "$TARGET/$file" ]; }; then exit 1; fi
done
if [ -d "$TARGET" ]; then printf '%s\n' "$TARGET"; else printf 'none\n'; fi
```

- Only the exact `<BASE>-<HASH6>` directory qualifies. Never use prefix matching, an unhashed basename, or a different hash, even for moved checkouts. On `none`, continue without memory. Only approved writers may later create the exact target after preview.
- On resolution error, broken Git metadata, symlinked memory files, conflicting project identity in a profile, or suspected collision, skip memory and block writes. Recheck identity, paths and unchanged contents before writing. Never follow links outside the authorized directory.
- Migration requires explicit user binding of a specific old directory to this project before reading it, then separate approval of the Russian import diff via `$swift-learn rebuild`. Never alter the source.

## 0.4 Per-Module Zone, Local Memory & Tool Discovery

Resolve architecture, style, and local memory **per touched module/folder**. For `$swift-craft`, identify the destination target, zone and planned roles even when no corresponding file or diff exists. A single iOS repo often mixes `bdui`, `native-swiftui` and `uikit-hybrid`.

1. **Out-of-repo local project memory (`~/.codex/swift-craft/<project-slug>/`):**
   - Use the exact target from §0.3 for both reading and writing.
   - When present, load `profile.md` and `components-index.md`, select rules from `taste-rules.md` and `gotchas.md` by **semantic `Scope` (zone + code role)** (honoring legacy `applies_to:` / tags during migration), read their **full untruncated text**, and embed them verbatim as `active_rules_inline`. Match live paths from `exemplars.md` into `matched_exemplars`.
   - When absent, record `local_memory_path: none (zero-config)`, `loaded_taste_tags: []`, `active_rules_inline: []` — never create files automatically during Phase 0.
2. **Optional in-repo profile:** `.super-review/profile.md` (supplements or serves as fallback when out-of-repo `profile.md` is absent).
3. **Repo docs & linters:** `AGENTS.md`, `CLAUDE.md`, `ARCHITECTURE.md`, module `README.md`, and `.swiftlint.yml`, `.swiftformat`, `.swift-format`, `.editorconfig` (never duplicate enabled linter rules or contradict disabled opt-outs).
4. **Local sibling evidence:** inspect the closest recent sibling `.swift` files in each touched module/package to confirm zone (`bdui` | `native-swiftui` | `uikit-hybrid` | `shared-core` | `tests`), state ownership, naming, DI, and error handling.

Also record in the Context Packet:
- **`shared_ui_roots`**: reusable UI/BDUI directories (`DesignSystem`, `CoreUI`, `SharedUI`, `UIComponents`, `BDUI/Core`, etc.), enriched from `components-index.md`.
- **`dependency_roots`**: read-only local package checkouts (`.build/checkouts`, `DerivedData/*/SourcePackages/checkouts`, `Pods/`, `Tuist/.build/checkouts`, `Vendor/`).
- **`auto_verify_tools` (`$swift-craft` Gate 3 ONLY — never run in read-only review skills):** check locally installed CLI tools matching repo configs (`command -v swiftlint` / `swiftformat` / `swift-format`) so `$swift-craft` can run file-scoped checks on changed files.

## Context Packet Format

Pass this block verbatim to every child agent. For `$swift-craft` only, append `project_patterns` per Stage 1. Keep the facts in session context, never in the work repository or project memory.

```yaml
project_profile:
  build_systems: [spm, tuist]
  ios_min: "15.0"
  build_sdk: "iOS 18.0"
  swift_compiler: "6.0"
  xcode_toolchain: "16.x"
  swift_language_mode: "5"
  swift_strict_concurrency: "targeted" # minimal | targeted | complete | unknown
  swift_approachable_concurrency: "unset_inherited" # explicit_on | explicit_off | unset_inherited
  swift_default_actor_isolation: "unset_inherited"  # explicit_on(MainActor) | explicit_off(nonisolated) | unset_inherited
  linters: [".swiftlint.yml", ".swiftformat"]
  auto_verify_tools: ["swiftlint", "swiftformat"] # $swift-craft only; never run in read-only review
  local_memory_path: "~/.codex/swift-craft/shop-ios-a3f91c" # or "none (zero-config)"
  loaded_taste_tags: ["[dto]", "[bdui-widget]", "[reuse]", "[scope]"]
  matched_exemplars: ["Modules/BDUI/Widgets/PromoBanner/PromoBannerWidgetView.swift"]
  active_rules_inline:
    - "[bdui-widget] <full untruncated Scope / Rule / Boundary / Anchor text>"
  shared_ui_roots: ["Modules/DesignSystem", "Modules/BDUI/Core"]
  dependency_roots: ["Tuist/.build/checkouts"]
  unverified_sources: ["Figma (inaccessible)", "backend contract spec (inaccessible)"] # or []
  git_index_status: "clean" # or "drift: MM Modules/.../File.swift (inspected working tree)"
zones:
  - path: "Features/Checkout"
    zone: "native-swiftui"
    pattern: "MVVM + ObservableObject"
    build_sdk: "iOS 18.0"
    swift_compiler: "6.0"
    ios_min: "15.0"
  - path: "Features/HomeFeed"
    zone: "bdui"
    pattern: "Server-Driven Widgets + WidgetMapper"
    ios_min: "15.0"
task_scope_contract:
  source: "mcp:IOS-1422" # or "ffd:docs/spec.md" | "prompt" | "diff-only"
  goal: "..."
  evidence: ["<observed input, constraint or measurement and source>"] # omit if absent
  in_scope: ["..."]
  out_of_scope: ["..."]
```
