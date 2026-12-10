# Workflow: `$swift-profile-init`

Safely create or update `profile.md` in `~/.codex/swift-craft/<project-slug>/profile.md` (default, zero-footprint outside the work repo) or `.super-review/profile.md` (explicit `--in-repo` opt-in only). Use alongside [project-memory.md](shared/project-memory.md), [phase0-profile.md](shared/phase0-profile.md), [version-gates.md](shared/version-gates.md), and [profile-template.md](../assets/profile-template.md).

## Step 0: Resolve Memory Path & Write Target

1. **List-First + Worktree-Safe Slug Resolution:** resolve `~/.codex/swift-craft/<project-slug>/` per [project-memory.md](shared/project-memory.md) — start with `ls -d "$HOME/.codex/swift-craft/${BASE}"* 2>/dev/null || ls "$HOME/.codex/swift-craft" 2>/dev/null`, and disambiguate multiple matches via `SHA-256` of canonical `git rev-parse --git-common-dir` using unified read/write precedence. If duplicate `<BASE>` and `<BASE>-<HASH6>` directories exist for the same repo, warn the user in Russian and suggest `$swift-learn rebuild` to consolidate them.
2. **Choose target path:**
   - **Default (zero-footprint):** `~/.codex/swift-craft/<project-slug>/profile.md` — zero files or edits in the work repository.
   - **Explicit `--in-repo` opt-in:** `.super-review/profile.md` inside the work repository **only** when the user explicitly passed `--in-repo` or requested an in-repo team profile.
3. **Preserve existing edits:** if the target `profile.md` already exists, read it first so custom exceptions and manual notes are preserved. In default mode, also read `.super-review/profile.md` if present to inherit verified team facts.

## Step 1: Adaptive Build-System & Target Lock Scan (Read-Only)

Inspect only the build manifests that actually exist in the repository (SPM, Tuist, XcodeGen, Xcode `.pbxproj`/`.xcconfig`, CocoaPods, Bazel) per [phase0-profile.md](shared/phase0-profile.md) — never assume absent tools and never run builds or install dependencies.

Extract each fact with its exact source file path:

- **`ios_min`:** lowest applicable iOS deployment target across app targets and shared modules (noting per-module differences where relevant).
- **`swift_language_mode`:** `SWIFT_VERSION` / `swiftLanguageModes` (e.g., `5`, `5.10`, `6`).
- **`SWIFT_STRICT_CONCURRENCY`:** `minimal` | `targeted` | `complete` | `unset`.
- **`SWIFT_APPROACHABLE_CONCURRENCY`** and **`SWIFT_DEFAULT_ACTOR_ISOLATION`:** preserve the mandatory 3-state distinction (`explicit_on` | `explicit_off` | `unset_inherited`).
- **Dependency checkout roots:** `.build/checkouts`, `Tuist/.build/checkouts`, `Pods/`, `DerivedData`, `Vendor/` (whichever exist).

Mark any unverified setting `unknown (проверить руками)` — never guess.

## Step 2: Map Architectural Zones & `shared_ui_roots`

1. Inspect top-level module directories (`App/`, `Features/`, `Modules/`, `Packages/`, `Sources/`, `DesignSystem/`, `SharedUI/`, `Core/`, `BDUI/`, etc.).
2. Sample representative Swift files per major module group (headers and key types only — do not read the entire repo) to classify active zones:
   - **BDUI / Server-Driven UI:** widget registries, server-driven decoders/mappers, action dispatchers, custom or framework renderers.
   - **Native SwiftUI:** record the real pattern used in each module group (`MVVM + ObservableObject`, `MVVM + async/await`, `MV + @Observable`, `TCA`, `VIPER`, etc.).
   - **UIKit / Hybrid:** `UIViewController`, `Coordinator`, `UIHostingController`, `UIViewRepresentable`, AutoLayout/SnapKit bridges.
   - **`shared_ui_roots` & `blast_radius_watch`:** shared UI and core modules (`DesignSystem`, `SharedUI`, `CoreUI`, `Components`, `BDUI/Core`, `CoreNetworking`) whose changes fan out across many screens.

## Step 3: Detect Linters, Team Docs, Persistence & Test Stack

- **Linters & formatters:** record existing `.swiftlint.yml`, `.swiftformat`, `.swift-format`, `.editorconfig`, `.periphery.yml` so review and learning skills never duplicate deterministic rules.
- **Team docs:** link `AGENTS.md`, `CLAUDE.md`, `ARCHITECTURE.md`, or `docs/` without mirroring their prose.
- **Persistence & image loading:** detect `CoreData`, `SwiftData`, `GRDB`, `Realm`, `SQLite`, `Nuke`, `Kingfisher`, `SDWebImage`, `URLCache`.
- **Test stack & platform:** detect `XCTest`, `Swift Testing`, `XCUITest`, snapshot testing, `swift-clocks`, and explicitly state whether tests target iOS Simulator/Device (where Swift Testing Exit Tests are banned per [version-gates.md](shared/version-gates.md)) or macOS-host packages.

## Step 4: Russian Preview & Confirmed Write

1. Draft a compact, fact-dense `profile.md` per [profile-template.md](../assets/profile-template.md); if updating an existing profile, preserve user-authored exceptions and highlight what changed.
2. Present the draft in **Russian** (keeping Swift symbols, file paths, and config keys in English) together with:
   - the exact target write path (`~/.codex/swift-craft/<project-slug>/profile.md` or `.super-review/profile.md` for `--in-repo`);
   - inspected source files supporting each extracted fact and any `unknown` items requiring confirmation.
3. Stop and ask for explicit approval (`да / правки / отмена`).
4. Write `profile.md` **only** after explicit confirmation (creating parent directories if needed). Never touch any other file or `.gitignore` in the work repository.

## Done When

- Every recorded build, target, zone, and linter fact is backed by live inspected files or explicitly marked `unknown`.
- No write occurred before explicit user approval, and the work repository stayed untouched unless `--in-repo` was explicitly requested and confirmed.
