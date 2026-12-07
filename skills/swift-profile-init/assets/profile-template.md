# Project Profile for `swift-super-review`

> По умолчанию хранится вне рабочего репозитория в `~/.codex/swift-craft/<project-slug>/profile.md` (zero-footprint; либо в `.super-review/profile.md` при явном `--in-repo`). Читается в Phase 0 с наивысшим приоритетом. Держите файл коротким (35–60 строк) и обновляйте через `$swift-profile-init`.

## Memory Identity
- `project_slug`: "<repo-basename>-<hash6>"
- `repo_basename`: "<repo-basename>"

## Target & Toolchain (Hard Target Lock)
- `ios_min`: "16.0" # Источник: <путь к файлу сборки>
- `xcode_min`: "16.x" # или unknown
- `swift_language_mode`: "5.10" # 5 / 5.10 / 6
- `swift_strict_concurrency`: "targeted" # minimal | targeted | complete | unset
- `swift_approachable_concurrency`: "unset_inherited" # explicit_on | explicit_off | unset_inherited
- `swift_default_actor_isolation`: "unset_inherited" # MainActor | nonisolated | unset_inherited
- `build_system`: ["SPM"] # SPM | Tuist | XcodeGen | Xcode | CocoaPods | Bazel

## Architectural Zones (Per-Module Rules)
- **BDUI (Server-Driven UI):**
  - paths: ["Modules/BDUI/**"]
  - rules: "Неизвестные виджеты/экшены декодируются в fallback без краша экрана; ID виджетов стабильны с бэкенда; бизнес-логика запрещена в BDUI-вьюхах."
- **Native SwiftUI:**
  - paths: ["Features/**"]
  - pattern: "MVVM (ObservableObject + @StateObject)" # Укажите реальный паттерн: MV / MVVM / TCA / VIPER
  - rules: "View только отображает состояние и шлёт интенты в ViewModel; форматирование и маппинг вне body."
- **UIKit / Hybrid:**
  - paths: ["LegacyUIKit/**"]
  - rules: "Не требовать переписывания на SwiftUI; проверять UIHostingController/UIViewRepresentable lifecycle и weak delegates."

## Shared UI Roots & Blast-Radius Protected Paths
- `shared_ui_roots`:
  - "Modules/DesignSystem/**"
  - "Modules/SharedUI/**"
- `blast_radius_watch`:
  - "Modules/DesignSystem/**"
  - "Modules/BDUI/Core/**"
  - "Modules/Core/**"
- `shared_change_policy`: "Изменения в общих компонентах допустимы только если этого требует задача (FFD/тикет); избегать экранно-специфичных флагов в общем API."

## Linters, Formatters & Team Docs (Do Not Duplicate)
- `linters`: [".swiftlint.yml", ".swiftformat"] # AI-ревью не дублирует правила форматирования и включённые правила линтера
- `team_docs`: ["AGENTS.md"]

## Stack: Persistence, Images & Testing
- `persistence`: "CoreData" # CoreData | SwiftData | GRDB | Realm | None
- `image_loading`: "Kingfisher" # Nuke | Kingfisher | SDWebImage | Custom | AsyncImage
- `test_framework`: "XCTest" # XCTest | Swift Testing | Mixed (XCTest + Swift Testing)
- `test_platform`: "iOS Simulator" # Exit Tests запрещены на iOS Simulator/Device!
- `snapshot_testing`: "none" # swift-snapshot-testing | none

## Project-Specific Exceptions
- <Добавьте сюда осознанные исключения команды, чтобы Challenger гасил ложные срабатывания>
