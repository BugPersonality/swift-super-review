# Шаблоны локальной памяти (`~/.codex/swift-craft/<project-slug>/`)

Готовые стартовые шаблоны для создания файлов памяти в режиме `bootstrap` и поддержания единого формата в `from-diff`, `note` и `compact`.

> Все файлы сохраняются **строго вне рабочего репозитория** — в `~/.codex/swift-craft/<project-slug>/` и **только после подтверждения пользователя**. Если при `bootstrap` отсутствует `profile.md`, используйте структуру `Project Profile` из Phase 0 (цель: 35–60 строк).

---

## 1. Шаблон `exemplars.md`

```markdown
# Golden Exemplars — <project-name>

> Живые эталонные файлы из рабочего репозитория. `$swift-craft` обязан открывать минимум 1 подходящий эталон перед написанием кода, а `$swift-review` сверяет по ним структуру и стиль. Пути проверяются через `$swift-learn compact`.

## BDUI (`[bdui-widget]`)
- **`Modules/BDUI/Widgets/PromoBanner/PromoBannerWidgetView.swift`** — `[bdui-widget]`, `[swiftui-view]`
  - Эталонный BDUI-виджет: стабильный ID с бэкенда, чистый рендер без бизнес-логики, вынос подвью в `private extension`.
  - Неизвестные экшены и поля безопасно сводятся к fallback без краша экрана.

## DTO & Networking (`[dto]`)
- **`Features/Profile/Data/ProfileResponse.swift`** — `[dto]`
  - Один корневой `ProfileResponse: Decodable` + вложенные DTO в `private extension`, без россыпи верхнеуровневых файлов.
  - Маппинг в доменную модель вынесен в отдельный `ProfileMapper`, без логики внутри `init(from:)`.

## Native SwiftUI (`[swiftui-view]`, `[architecture]`)
- **`Features/Profile/Presentation/ProfileScreenView.swift`** — `[swiftui-view]`, `[architecture]`
  - Чёткий порядок секций `// MARK:`, состояние принадлежит `ViewModel`, форматирование и сайд-эффекты вынесены за пределы `body`.
  - Повторно используются готовые кнопки и токены из `DesignSystem`.

## UIKit Hybrid (`[uikit-hybrid]`)
- **`LegacyUIKit/Checkout/CheckoutHostingController.swift`** — `[uikit-hybrid]`
  - Корректный lifecycle `UIHostingController` / `UIViewRepresentable`, `weak` делегаты и отсутствие retain cycles.

## Tests (`[tests]`)
- **`Features/Profile/Tests/ProfileViewModelTests.swift`** — `[tests]`
  - Компактная проверка поведения через реальные состояния и стабы без «тестов-галочек» и без Exit Tests на iOS.
```

---

## 2. Шаблон `taste-rules.md`

````markdown
# Personal Taste Rules — <project-name>

- **Target Lock (`ios_min`):** `<X.Y>` *(все сниппеты ниже строго совместимы с `ios_min`)*
- **Формат (Affirmative Reflex):** утвердительная директива `✅` + 1 короткая текстовая строка `❌ Вместо:` + **только позитивный** Swift-сниппет (без многострочных блоков плохого кода — защита от «розового слона»).
- **Бюджет и жизненный цикл:** максимум **10–12 правил на тег**, каждое правило помечено `added: YYYY-MM` и узким `applies_to:` (устаревшие/мешающие правила отзываются через `$swift-learn compact`).
- **Загрузка:** `$swift-craft` и `$swift-review` читают **только теги и `applies_to:`, совпадающие с файлами задачи**.

---

## [dto]

### Один корневой Response + вложенные модели в `private extension`
- **applies_to:** `**/*Response.swift`, `**/*DTO.swift`
- ✅ Объявлять один корневой `struct ...Response: Decodable`, а вложенные подмодели помещать в `private extension`.
- ❌ Вместо: россыпи из 5–6 верхнеуровневых структур/файлов на один ответ API.
```swift
struct CatalogResponse: Decodable {
    let title: String
    let items: [Item]
}

private extension CatalogResponse {
    struct Item: Decodable { let id: String; let price: Decimal }
}
```
- **added:** `2026-12` · **Эталон:** `Features/Profile/Data/ProfileResponse.swift` · **source:** `MR #412`

---

## [bdui-widget]

### Безопасный fallback для неизвестных виджетов и экшенов на границе декодинга
- **applies_to:** `Modules/BDUI/**/*DTO.swift`, `Modules/BDUI/**/*Action*.swift`
- ✅ Предусматривать `case unknown` (или безопасный пропуск) на внешней границе декодинга BDUI, чтобы новый тип с бэкенда не ронял весь экран.
- ❌ Вместо: падения всего декодинга экрана при появлении неизвестного типа виджета или экшена.
```swift
enum WidgetAction: Decodable {
    case openURL(URL)
    case unknown

    init(from decoder: Decoder) throws {
        let container = try decoder.singleValueContainer()
        if let url = try? container.decode(URL.self) { self = .openURL(url) }
        else { self = .unknown }
    }
}
```
- **added:** `2026-12`

---

## [swiftui-view]

### Чистый `View.body` и вынос подвью в `private extension`
- **applies_to:** `**/*View.swift`
- ✅ Готовить данные в `ViewModel` / `ViewState`, а вспомогательные блоки выносить в `private extension` с `// MARK:`.
- ❌ Вместо: форматирования строк, фильтрации и длинных вложенных блоков прямо внутри `body`.
```swift
struct SummaryCardView: View {
    let state: SummaryCardState
    let onAction: () -> Void

    var body: some View {
        VStack(alignment: .leading, spacing: 8) { headerView; actionButton }
    }
}
```
- **added:** `2026-12`

---

## [uikit-hybrid]

*(Добавьте правила для `UIHostingController`, `UIViewRepresentable`, `Coordinator`, навигации UIKit ↔ SwiftUI — только если в проекте есть гибридная зона.)*

---

## [architecture]

### Чёткий порядок секций `// MARK:` в ViewModel и View
- **applies_to:** `**/*View.swift`, `**/*ViewModel.swift`
- ✅ Держать единый порядок секций: свойства/состояние → `init` → публичный интерфейс / `body` → `private extension` с хэлперами.
- ❌ Вместо: случайного перемешивания публичных свойств, `init`, `body` и приватных методов.
- **added:** `2026-12`

---

## [reuse]

### Сначала `components-index.md` и `DesignSystem`, потом локальная обёртка
- **applies_to:** `Features/**/*.swift`, `Modules/**/*.swift`
- ✅ Переиспользовать существующие компоненты из `DesignSystem`/`SharedUI`/`BDUI/Core`, кастомизируя их локально на уровне фичи.
- ❌ Вместо: самописных аналогов кнопок/бейджей/лоадеров и экранно-специфичных флагов в общем API.
- **added:** `2026-12`

---

## [scope]

### Минимальные прямые типы без протоколов-прокладок и лишних внутренних `guard`
- **applies_to:** `Features/**/*.swift`, `Modules/**/*.swift`
- ✅ Писать прямой `struct` / `final class` и доверять типам Swift внутри слоёв; протокол вводить только при реальной второй реализации или I/O границе тестов.
- ❌ Вместо: 1-impl протоколов (`FooMapperProtocol`), внутренних защитных проверок и правок «заодно».
- **added:** `2026-12`

---

## [naming]

*(Добавьте устойчивые соглашения по именованию типов, фабрик, модификаторов и файлов, не покрытые `.swiftlint.yml`.)*

---

## [tests]

*(Добавьте предпочтения по структуре юнит- и снапшот-тестов, стабам и асинхронным проверкам под платформу проекта.)*
````

---

## 3. Шаблон `components-index.md`

```markdown
# Reusable Components Index — <project-name>

> Компактный каталог готовых компонентов репозитория (1 строка на компонент). `$swift-craft` проверяет этот список до проектирования, чтобы не изобретать велосипеды. Пути актуализируются через `$swift-learn compact`.

## DesignSystem
- `DSButton` — `Modules/DesignSystem/Buttons/DSButton.swift` — основная/вторичная кнопка со встроенным состоянием загрузки и токенами стиля; не писать кастомные `Button` с нуля.
- `DSBadgeView` — `Modules/DesignSystem/Badges/DSBadgeView.swift` — компактная плашка статуса/скидки с системными цветами и типографикой.
- `DSShimmerModifier` — `Modules/DesignSystem/Modifiers/DSShimmerModifier.swift` — стандартный скелетон загрузки; не создавать локальные shimmer-анимации.

## SharedUI & Extensions
- `AsyncImageCard` — `Modules/SharedUI/Media/AsyncImageCard.swift` — обёртка загрузки изображений с кешем, плейсхолдером и fallback-иконкой.
- `CurrencyFormatting` — `Modules/SharedUI/Formatting/CurrencyFormatting.swift` — единое форматирование сумм и валют (использовать в `ViewModel`/`Mapper`, не в `View.body`).

## BDUI Core
- `BDUIActionDispatcher` — `Modules/BDUI/Core/BDUIActionDispatcher.swift` — единая точка обработки серверных экшенов и аналитики для всех виджетов.
- `BDUIContainerView` — `Modules/BDUI/Core/BDUIContainerView.swift` — базовый контейнер отступов/фона виджета; не модифицировать без явного требования в задаче.
```

---

## 4. Шаблон `gotchas.md` (опционально, ≤ 20 записей)

```markdown
# Project Gotchas & MR Traps — <project-name>

> Только невыводимые из соседнего кода проектные грабли и повторяющиеся причины возврата MR (не обзоры архитектуры и не правила линтера). Лимит: ≤ 20 записей. Обновляется через ACE micro-delta (`$swift-learn from-mr` / `note` / Inline Compound Hook).

- **`Modules/BDUI/**`** · `source: MR #389` — Любой новый BDUI-виджет обязан регистрироваться в `BDUIWidgetRegistry.swift` и использовать стабильный `widget.id` с бэкенда (не `UUID()`).
- **`Features/Checkout/**`** · `source: MR #418` — Не добавлять защитные `guard`/фоллбэки на пустой `cartId` внутри `View`: валидация гарантируется на входе координатора, лишние ветки заворачивают на MR.
```
