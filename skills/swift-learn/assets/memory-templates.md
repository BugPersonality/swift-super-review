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
- **Бюджет:** максимум **10–12 правил на тег** (при переполнении — сливать или чистить через `$swift-learn compact`).
- **Загрузка:** `$swift-craft` и `$swift-review` читают **только теги, релевантные текущей задаче/файлам**.

---

## [dto]

### Один корневой Response + вложенные модели в `private extension`
- **applies_to:** `**/*Response.swift`, `**/*DTO.swift`
- ❌ Не создавать 5–6 верхнеуровневых структур/файлов для вложенных частей одного ответа API.
- ✅ Объявлять один корневой `struct ...Response: Decodable`, а вложенные подмодели помещать в `private extension`.
```swift
struct CatalogResponse: Decodable {
    let title: String
    let items: [Item]
}

private extension CatalogResponse {
    struct Item: Decodable { let id: String; let price: Decimal }
}
```
- **Эталон:** `Features/Profile/Data/ProfileResponse.swift` · **source:** `MR #412`

---

## [bdui-widget]

### Безопасный fallback для неизвестных виджетов и экшенов
- ❌ Не бросать ошибку декодинга всего экрана при появлении нового серверного типа виджета или action.
- ✅ Предусматривать `case unknown` (или безопасный пропуск) с дефолтным безопасным поведением.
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

---

## [swiftui-view]

### Чистый `View.body` и вынос подвью в `private extension`
- ❌ Не держать форматирование строк, фильтрацию и длинные вложенные блоки прямо внутри `body`.
- ✅ Готовить данные в `ViewModel` / `ViewState`, а вспомогательные блоки выносить в `private extension` с `// MARK:`.
```swift
struct SummaryCardView: View {
    let state: SummaryCardState
    let onAction: () -> Void

    var body: some View {
        VStack(alignment: .leading, spacing: 8) { headerView; actionButton }
    }
}
```

---

## [uikit-hybrid]

*(Добавьте правила для `UIHostingController`, `UIViewRepresentable`, `Coordinator`, навигации UIKit ↔ SwiftUI — только если в проекте есть гибридная зона.)*

---

## [architecture]

### Чёткий порядок секций `// MARK:` в ViewModel и View
- ❌ Не перемешивать публичные свойства, `init`, `body` и приватные хэлперы в случайном порядке.
- ✅ Держать единый порядок секций: свойства/состояние → `init` → публичный интерфейс / `body` → `private extension` с хэлперами.

---

## [reuse]

### Сначала `components-index.md` и `DesignSystem`, потом новый компонент
- ❌ Не писать локальные аналоги кнопок, бейджей, лоадеров и карточек с нуля внутри фичи.
- ✅ Переиспользовать существующие компоненты из `DesignSystem`/`SharedUI`/`BDUI/Core` и не добавлять в их общее API экранно-специфичные флаги.

---

## [scope]

### Никаких протоколов с одной реализацией и правок «заодно»
- ❌ Не вводить `protocol FooMapperProtocol` ради одного единственного `struct FooMapper` и не рефакторить несвязанные строки.
- ✅ Делать минимально достаточную реализацию строго в рамках задачи; абстракцию добавлять только при реальной второй реализации или тестовой границе I/O.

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
