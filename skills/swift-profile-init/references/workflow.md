# Workflow: `$swift-profile-init`

Инструкция по безопасному созданию или обновлению `.super-review/profile.md`. Читайте совместно с:
- [Phase 0 — Правила профилирования](shared/phase0-profile.md)
- [Версионные гейты iOS/Swift](shared/version-gates.md)
- Шаблоном `assets/profile-template.md`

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

1. Если `.super-review/profile.md` уже существует, прочитайте его и бережно сохраните пользовательские правки и исключения, показав краткий diff предлагаемых обновлений.
2. Соберите компактный черновик (цель: **35–60 строк**, строго без воды) на основе шаблона `assets/profile-template.md`.
3. Выведите черновик пользователю на русском языке вместе с коротким блоком «Откуда взяты факты» (список просмотренных файлов сборки и выборочных модулей) и пунктами `unknown`, если требуется уточнение.
4. Задайте прямой вопрос: записать этот профиль в `.super-review/profile.md` или сначала внести правки?
5. **Остановитесь и дождитесь ответа пользователя.** Записывайте `.super-review/profile.md` **ТОЛЬКО** после явного одобрения. Никакие другие файлы в репозитории не изменяйте.
