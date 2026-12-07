# Workflow: `$swift-profile-init`

Инструкция по безопасному созданию или обновлению `profile.md` в локальной памяти проекта (`~/.codex/swift-craft/<project-slug>/profile.md` по умолчанию, либо `.super-review/profile.md` только при явном opt-in `--in-repo`). Читайте совместно с:
- [Локальная память проекта](shared/project-memory.md)
- [Phase 0 — Правила профилирования](shared/phase0-profile.md)
- [Версионные гейты iOS/Swift](shared/version-gates.md)
- [Шаблон профиля](../assets/profile-template.md)

## Шаг 0. Выбор целевого пути и `<project-slug>`

1. Вычислите детерминированный `<project-slug>` текущего репозитория строго по разделу 2 файла [shared/project-memory.md](shared/project-memory.md) (`<sanitized-basename>-<hash6>` от канонического корня `git rev-parse --show-toplevel`, с проверкой существующей однозначной папки `<sanitized-basename>`).
2. Определите целевой файл:
   - **По умолчанию (zero-footprint):** `~/.codex/swift-craft/<project-slug>/profile.md` — **ноль** файлов и правок в рабочем репозитории.
   - **Явный opt-in (`--in-repo`):** `.super-review/profile.md` внутри рабочего репозитория — **только** если пользователь явно указал `--in-repo` или прямо попросил сохранить профиль в репо для команды.
3. Проверьте, существует ли уже целевой `profile.md` (а также при default-режиме проверьте, есть ли в репо `.super-review/profile.md`, чтобы учесть командные факты).

## Шаг 1. Адаптивное сканирование системы сборки (без привязки к одному инструменту)

Проверьте, какие манифесты реально существуют в репозитории, и прочитайте только найденные (не предполагайте наличие Tuist или CocoaPods, если их нет):

1. **Swift Package Manager (SPM):** `Package.swift`, `Package.resolved`, локальные пакеты в `Packages/`, `Modules/`, `Features/`, `Tuist/Package.swift`.
2. **Tuist:** `Tuist.swift`, `Workspace.swift`, `Project.swift`, `Tuist/ProjectDescriptionHelpers/*.swift`.
3. **XcodeGen:** `project.yml` и подключаемые `*.yml` спецификации.
4. **Xcode:** `*.xcodeproj/project.pbxproj`, `*.xcworkspace`, `*.xcconfig`.
5. **CocoaPods / Bazel:** `Podfile`, `*.podspec`, `BUILD` / `BUILD.bazel` (если присутствуют).

Из найденных файлов извлеките с указанием конкретного файла-источника:
- **`ios_min`** (минимальный `IPHONEOS_DEPLOYMENT_TARGET` / `.iOS(.v...)` среди app-таргетов и модулей; если у отдельных модулей таргет отличается — отметьте это);
- **`swift_language_mode`** (`SWIFT_VERSION` / `swiftLanguageModes`, например `5` / `5.10` / `6`);
- **`SWIFT_STRICT_CONCURRENCY`** (`minimal` / `targeted` / `complete` / `unset`);
- **`SWIFT_APPROACHABLE_CONCURRENCY`** (`explicit_on` / `explicit_off` / `unset_inherited`);
- **`SWIFT_DEFAULT_ACTOR_ISOLATION`** (`MainActor` / `nonisolated` / `unset_inherited`);
- **Корни зависимостей** (для справки при поиске): `.build/checkouts`, `Tuist/.build/checkouts`, `Pods/`, `DerivedData`.

Если какое-то значение не найдено явно — пометьте его `unknown (проверить руками)`, никогда не угадывайте!

## Шаг 2. Детект зон модулей и `shared_ui_roots`

1. Просмотрите верхнеуровневую структуру каталогов (`App/`, `Features/`, `Modules/`, `Packages/`, `Sources/`, `DesignSystem/`, `Core/`, `Shared/`, `BDUI/` и т.д.).
2. Для каждой крупной группы папок откройте 2–3 репрезентативных `.swift`-файла (только заголовки и ключевые типы, не читайте весь репозиторий!) и классифицируйте зоны:
   - **BDUI / Server-Driven UI:** наличие реестров виджетов, декодеров серверных экранов, `BDUI`/`SDUI`/`DivKit`/кастомных JSON-рендереров и обработчиков `Action`.
   - **Native SwiftUI:** укажите **реальный** паттерн каждой группы папок (`MVVM + Combine`, `MVVM + async/await`, `MV + @Observable`, `TCA`, `VIPER`, `Clean` и т.д.).
   - **UIKit / Hybrid:** `UIViewController`, `Coordinator`, `UIHostingController`, `UIViewRepresentable`, `SnapKit`/`AutoLayout`.
   - **`shared_ui_roots` и зоны повышенного blast radius:** `DesignSystem`, `CoreUI`, `SharedUI`, `Components`, `Extensions`, `BDUI/Core`, `CoreNetworking` — всё, где правки влияют на множество экранов.

## Шаг 3. Детект линтеров, документации, Persistence и тестов

1. **Линтеры и форматтеры:** проверьте наличие `.swiftlint.yml`, `.swiftformat`, `.swift-format`, `.editorconfig`, `.periphery.yml` (зафиксируйте, какие проверки отданы детерминированным инструментам, чтобы AI-ревью не шумело по их зоне).
2. **Документация и правила команды:** `AGENTS.md`, `CLAUDE.md`, `ARCHITECTURE.md`, `docs/` (не дублируйте их целиком — дайте короткую ссылку).
3. **Persistence и кеш изображений:** `SwiftData`, `CoreData`, `GRDB`, `Realm`, `SQLite`, `Nuke`, `Kingfisher`, `SDWebImage`, `URLCache`.
4. **Тестовый стек:** `XCTest`, `Swift Testing`, `XCUITest`, `swift-snapshot-testing`, `swift-clocks` — и явно отметьте, запускаются ли тесты на **iOS Simulator/Device** (Exit Tests запрещены) или есть отдельные macOS-host пакеты.

## Шаг 4. Черновик и подтверждение пользователя (ОБЯЗАТЕЛЬНО)

1. Если целевой `profile.md` уже существует, прочитайте его и бережно сохраните пользовательские правки и исключения, показав краткий diff предлагаемых обновлений.
2. Соберите компактный черновик (цель: **35–60 строк**, строго без воды) на основе [шаблона профиля](../assets/profile-template.md).
3. Выведите черновик пользователю на русском языке вместе с:
   - точным целевым путём (`~/.codex/swift-craft/<project-slug>/profile.md` — вне рабочего репо, либо `.super-review/profile.md`, если был указан `--in-repo`);
   - коротким блоком «Откуда взяты факты» (список просмотренных файлов сборки и выборочных модулей) и пунктами `unknown`, если требуется уточнение.
4. Задайте прямой вопрос: записать этот профиль по указанному пути или сначала внести правки?
5. **Остановитесь и дождитесь ответа пользователя.** Записывайте `profile.md` **ТОЛЬКО** после явного одобрения (создав директорию `~/.codex/swift-craft/<project-slug>/` при необходимости). Никакие другие файлы в рабочем репозитории не изменяйте и `.gitignore` не трогайте.
