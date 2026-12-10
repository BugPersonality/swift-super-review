# Project Profile (`~/.codex/swift-craft/<project-slug>/profile.md`) — Пример гибридного iOS 15/16 BDUI + SwiftUI + UIKit проекта

> **Как использовать:** по умолчанию профиль хранится **вне рабочего репозитория** по пути `~/.codex/swift-craft/<project-slug>/profile.md` (генерируется через `$swift-profile-init` или `$swift-learn bootstrap` / `rebuild`). Если нужен общий командный профиль в git, используйте `$swift-profile-init --in-repo` для записи `.super-review/profile.md`.

## Target & Toolchain (Hard Target Lock)
- `ios_min`: "15.0" # Источник: Tuist/ProjectDescriptionHelpers/Project+Templates.swift (deploymentTargets: .iOS("15.0")) и Modules/*/Package.swift (.iOS(.v15))
- `ios_feature_overrides`:
  - "Modules/Features/Checkout/**": "16.0" # Внутренний модуль использует NavigationStack под @available(iOS 16.0, *) или таргет 16.0
- `xcode_min`: "16.2" # @Entry допустим (back-deploys to iOS 13 для EnvironmentValues), но ContainerValues (iOS 18+) запрещён
- `swift_language_mode`: "5.10" # Источник: Configs/Base.xcconfig (SWIFT_VERSION = 5.0, Swift 5.10 toolchain / Xcode 16)
- `swift_strict_concurrency`: "targeted" # Configs/Base.xcconfig: SWIFT_STRICT_CONCURRENCY = targeted
- `swift_approachable_concurrency`: "unset_inherited" # Проект НЕ на Swift 6.2; не требовать @concurrent / SE-0461
- `swift_default_actor_isolation`: "unset_inherited" # Изоляция по умолчанию nonisolated
- `build_system`: ["Tuist", "SPM"] # Tuist/Package.swift + локальные SPM-пакеты в Modules/
- `dependency_checkouts`: ["Tuist/.build/checkouts", ".build/checkouts"]

> **Жёсткий Target Lock:** на `ios_min: 15.0` запрещено предлагать `@Observable` (iOS 17+), `SwiftData` (iOS 17+), `ScrollPosition` / `.onScrollGeometryChange` / `Tab` API (iOS 18+), Liquid Glass / `Task.immediate` / `@Animatable` (iOS 26+) и макрос `@State` / `.reorderable()` (iOS 27+).

## Architectural Zones (Per-Module Rules)

### 1. BDUI (Server-Driven UI)
- `paths`:
  - "Modules/BDUI/**"
  - "Modules/Features/HomeFeed/**"
  - "Modules/Features/PromoLanding/**"
- `pattern`: "Server-Driven UI (Schema DTO -> WidgetMapper -> Pure Renderer View + ActionDispatcher)"
- `rules`:
  - "Неизвестные типы виджетов и экшенов декодируются в `.unknown` fallback без падения всего экрана."
  - "Разделять корневой инвариант виджета (отсутствие обязательного корневого поля скрывает виджет) и валидность элементов списка (`@LossyArray` + `compactMap` пропускают битый элемент; виджет скрывается только при 0 валидных элементов; `UNKNOWN` дополнительное состояние enum пропускается forward-compatible)."
  - "ID виджетов в `ForEach` приходят стабильными с бэкенда (`widget.id`); не подставлять `UUID()` при декодинге или в computed property."
  - "BDUI-вьюхи — чистые рендереры контракта без бизнес-логики, сетевых вызовов и экранных веток `if screenId == ...`."
  - "Декодирование больших BDUI JSON-ответов и маппинг дерева виджетов выполнять вне `@MainActor`."

### 2. Native SwiftUI (Custom MVVM)
- `paths`:
  - "Modules/Features/Checkout/**"
  - "Modules/Features/Profile/**"
  - "Modules/Features/Search/**"
- `pattern`: "MVVM (ObservableObject + @StateObject / @Published + async/await UseCase)"
- `rules`:
  - "Не навязывать переход на MV или TCA; не предлагать `@Observable` при `ios_min: 15.0/16.0`."
  - "View не держит бизнес-логику, сетевые запросы и тяжёлое форматирование (валюты/даты) в `body`; используется `ViewModel` + `ViewState`."
  - "Для владения моделью во View — `@StateObject`, для переданной снаружи — `@ObservedObject`."

### 3. Legacy UIKit & Hybrid Bridges
- `paths`:
  - "App/Navigation/**"
  - "Modules/Legacy/CartUIKit/**"
  - "Modules/Legacy/PaymentsUIKit/**"
- `pattern`: "UIKit MVC/MVP + Coordinator + UIHostingController bridges"
- `rules`:
  - "Не предлагать переписывать UIKit-экраны на SwiftUI вне задачи."
  - "На стыках проверять: `addChild`/`didMove(toParent:)` у `UIHostingController`, `weak` у делегатов и `Coordinator`, отсутствие мутации `@Binding` в `updateUIView` и очистку наблюдателей в `dismantleUIView`."
  - "Навигация в приложении управляется UIKit `Coordinator` — избегать вложенных `NavigationView`/`NavigationStack` внутри `UINavigationController`."

## Shared UI Roots & Blast-Radius Protected Paths
- `shared_ui_roots`:
  - "Modules/DesignSystem/**"        # Кнопки (DSButton), шрифты (DSFont), цвета (DSColor), шиммеры, тосты, инпуты
  - "Modules/SharedUI/**"            # Общие модификаторы SwiftUI, CachedAsyncImage, EmptyStateView, Loaders
  - "Modules/BDUI/Components/**"     # Переиспользуемые BDUI-виджеты (BannerWidget, ProductCardWidget, CarouselWidget)
- `blast_radius_watch`:
  - "Modules/DesignSystem/**"
  - "Modules/SharedUI/**"
  - "Modules/BDUI/Core/**"
  - "Modules/Core/Networking/**"
  - "Modules/Core/Analytics/**"
- `shared_change_policy`:
  - "Перед созданием нового компонента или маппера проверять `shared_ui_roots` — отдельно для Data/Mapper и отдельно для Visual Renderer."
  - "Правки в `blast_radius_watch` допустимы только если они явно требуются в FFD/тикете; экранно-специфичные флаги (`isFromCheckout: Bool`) в общих компонентах запрещены."

## Linters, Formatters & Team Docs (Do Not Duplicate)
- `linters`:
  - ".swiftlint.yml"     # Закрывает force_unwrap, line_length, unused_import, sorted_imports и базовые правила стиля
  - ".swiftformat"       # Закрывает отступы, переносы, trailing commas, порядок модификаторов
- `team_docs`:
  - "AGENTS.md"
  - "docs/bdui-contract.md"
- `do_not_comment`:
  - "Форматирование кода, длина строк, сортировка импортов (зона SwiftFormat/SwiftLint)."
  - "Массовая замена soft-deprecated `.foregroundColor`/`.cornerRadius` в нетронутых строках."

## Stack: Persistence, Images & Testing
- `persistence`: "GRDB (SQLite WAL) + CoreData (Legacy Cart)"
- `image_loading`: "Kingfisher (обёртка `DSRemoteImage` в `Modules/SharedUI/Images/DSRemoteImage.swift`)"
- `test_framework`: "XCTest (основной) + Swift Testing (допустим в новых unit-таргетах под Xcode 16+)"
- `test_platform`: "iOS Simulator (iPhone 16, iOS 18 runtime) — Swift Testing Exit Tests ЗАПРЕЩЕНЫ!"
- `snapshot_testing`: "swift-snapshot-testing (только в `Modules/DesignSystemTests`)"
- `ui_tests`: "XCUITest (`AppUITests` — не помечать как legacy!)"

## Project-Specific Exceptions
- В `Modules/BDUI/Core/WidgetRegistry.swift` допустимо ограниченное использование `AnyView` только на корневой фабрике, если виджет регистрируется динамически из плагин-модулей (но не внутри внутренних циклов одного виджета).
- В `Modules/Legacy/PaymentsUIKit` используется `ObservableObject`-мост поверх Combine для 3DS-флоу — не считать устаревшим.
- `ViewInspector` в репозитории не используется и не подключается.
