# Пример `taste-rules.md` (`~/.codex/swift-craft/<project-slug>/taste-rules.md`)

> **Zero-footprint:** храните этот файл **вне рабочего репозитория** — по пути `~/.codex/swift-craft/<project-slug>/taste-rules.md` (создаётся и обновляется через `$swift-learn bootstrap`, `$swift-learn from-mr`, `$swift-learn`, `$swift-learn rebuild` или подтверждённый Batch Inline Learning Footer).
>
> **Семантический формат правил v2.0.0 (`Scope / Rule / Boundary / Anchor`):**
> - **`Scope`** задаёт архитектурную зону и роль кода (а не список имён файлов), чтобы правило срабатывало и на третьем новом виджете в другом пакете.
> - **`Rule`** формулирует позитивную цель и инженерный смысл.
> - **`Boundary`** фиксирует границы применимости и закрывает обходные лазейки (например, типовой `int32` в proto не отменяет токены DesignSystem).
> - **`Anchor`** — необязательный живой ориентир в репозитории (иллюстрация, не фильтр).
> - **`Pitfall`** и короткий **позитивный** Swift-сниппет под `ios_min` добавляются опционально (многострочный плохой код и `// ❌` внутри Swift-блоков запрещены).
> - Любое правило здесь — **Level 2 Policy**: оно не переопределяет `ios_min` Hard Target Lock (Level 1) и не дублирует `.swiftlint.yml` / `.swiftformat`.

---

## `[dto]`

### 1. Один корневой `Response` + `private extension` для вложенных подмоделей
- **Scope:** `networking · API response DTOs` · **added:** `2026-12` · **source:** `MR #412`
- **Rule:** Объявляйте один корневой `Response` с `private` декодируемыми полями, складывайте вложенные подмодели в `private extension` того же файла (или `extension RootResponse`, если они нужны соседнему `Mapper.swift`) и отдавайте наружу `toDomain()` — так не засоряется публичное пространство имён модуля.
- **Boundary:** Применяется к response-моделям конкретных эндпоинтов; общие доменные типы, переиспользуемые между несколькими фичами, выносятся в отдельный файл.
- **Anchor:** `Modules/Features/Checkout/Data/CheckoutSummaryResponse.swift`

```swift
struct CheckoutSummaryResponse: Decodable {
    let id: String
    private let delivery: Delivery
    private let promo: Promo?
    private let badges: [Badge]

    func toDomain() -> CheckoutSummary { /* маппинг в доменную модель */ }
}

private extension CheckoutSummaryResponse {
    struct Delivery: Decodable { let etaText: String; let cost: Decimal }
    struct Promo: Decodable { let code: String; let discount: Decimal }
    struct Badge: Decodable { let title: String; let style: String }
}
```

### 2. Неизвестные серверные enum-значения на границе декодинга сводятся в `.unknown`
- **Scope:** `networking & bdui · external Decodable enums` · **added:** `2026-12`
- **Rule:** На внешней границе JSON/proto-декодинга предусматривайте `case unknown` через `init(from:)`, чтобы новое серверное значение не роняло экран.
- **Boundary:** Только на внешней границе декодинга; внутри доменных и презентационных слоёв доверяйте внутренним enum без лишних default-веток.

```swift
enum DeliveryStatusDTO: String, Decodable {
    case pending, shipped, delivered, unknown

    init(from decoder: Decoder) throws {
        let raw = try decoder.singleValueContainer().decode(String.self)
        self = Self(rawValue: raw) ?? .unknown
    }
}
```

---

## `[bdui-widget]`

### 1. Раздельное переиспользование общих BDUI мапперов/моделей и рендереров
- **Scope:** `bdui · widget DTO→ViewState mappers` · **added:** `2026-12` · **source:** `MR #389`
- **Rule:** Переиспользуйте общие BDUI-мапперы и модели подэлементов, оценивая совместимость **маппера/модели** отдельно от **визуального рендерера** — так сохраняется единый серверный контракт без дублирования парсинга.
- **Boundary:** Берите общий маппер/модель даже если общий View-рендерер не подходит по дизайну; локальный маппер допустим только если серверный контракт принципиально не ложится в общую модель. Не относится к non-BDUI модулям.
- **Anchor:** `Modules/BDUI/Widgets/PromoBanner/PromoBannerWidgetMapper.swift`

### 2. Клик-аналитика отправляется до вызова навигации / action handler
- **Scope:** `bdui · clickable widget ViewModels and action handlers` · **added:** `2026-12` · **source:** `MR #401`
- **Rule:** Отправляйте событие клик-аналитики **до** вызова навигации или `actionHandler`, чтобы переход или закрытие экрана не оборвали отправку метрики.
- **Boundary:** Для BDUI-виджетов с серверными экшенами и навигацией; в нативных экранах следуйте локальному контракту модуля.
- **Anchor:** `Modules/BDUI/Widgets/PromoBanner/PromoBannerWidgetViewModel.swift`

### 3. Безопасный `.unknown` fallback и стабильный серверный `id` в BDUI-лентах
- **Scope:** `bdui · feed widget DTOs and renderer Views` · **added:** `2026-12`
- **Rule:** Декодируйте элементы ленты с `case unknown(type: String)` и используйте стабильный серверный `\.id` в `ForEach`, делегируя экшены в `BDUIActionDispatcher`.
- **Boundary:** Применяется к серверным BDUI-спискам; для корневого обязательного поля виджета отсутствие скрывает виджет, а битый элемент списка пропускается через lossy-декодинг (виджет скрывается только при 0 валидных элементов).
- **Pitfall:** Сравнение `mapped.count == raw.count` превращает потерю одного битого элемента списка в скрытие всего виджета.
- **Anchor:** `Modules/BDUI/Core/BDUIWidgetDTO.swift`

```swift
ForEach(widgets, id: \.id) { widget in
    PromoBannerWidgetView(model: widget, onAction: dispatcher.handle)
}
```

---

## `[swiftui-view]`

### 1. Серверные и макетные отступы маппятся в токены DesignSystem
- **Scope:** `bdui & swiftui · View layout spacing from server payloads` · **added:** `2026-12` · **source:** `MR #418`
- **Rule:** Маппьте отступы в DesignSystem-токены (`.dsPadding(...)` / `DSSpacing`), чтобы экраны оставались согласованными с сеткой дизайн-системы.
- **Boundary:** Общий числовой тип в proto/DTO (`int32`/`Int`) **не разрешает** произвольный `.padding(CGFloat(...))`; отступать от токенов допустимо только при явном требовании в продуктовой спеке/Figma или подтверждённом payload бэкенда.
- **Anchor:** `Modules/BDUI/Widgets/PromoBanner/PromoBannerWidgetView.swift`

```swift
VStack(alignment: .leading, spacing: DSSpacing.sm) {
    headerSection
    DSButton(title: model.buttonTitle, style: .primary, action: onTap)
}
.dsPadding(.m)
```

### 2. Готовое `ViewState` из `ViewModel` и чистая структура `// MARK:` (`ios_min: 15/16`)
- **Scope:** `native-swiftui · screen and card Views` · **added:** `2026-12`
- **Rule:** Читайте предформатированные строки и состояния напрямую из `ViewModel` / `ViewState`, группируя файл секциями `// MARK: - Properties`, `// MARK: - Body`, `// MARK: - Subviews` с осмысленными `private var` подвьюхами.
- **Boundary:** Локальный `@State` во `View` допустим только для чисто эфемерного UI-состояния (раскрытие аккордеона, фокус поля), но не для зеркалирования полей `ViewModel`.
- **Anchor:** `Modules/Features/Checkout/Presentation/CheckoutScreenView.swift`

```swift
struct CheckoutTotalView: View {
    // MARK: - Properties
    @ObservedObject var viewModel: CheckoutViewModel

    // MARK: - Body
    var body: some View {
        VStack(alignment: .leading, spacing: DSSpacing.sm) {
            Text(viewModel.state.totalPriceText)
            DSButton(title: viewModel.state.ctaTitle, action: viewModel.didTapPay)
        }
    }
}
```

---

## `[reuse]`

### 1. Переиспользование `DesignSystem` / `SharedUI` без экранных флагов в общем API
- **Scope:** `shared-ui & features · DesignSystem component consumption` · **added:** `2026-12` · **source:** `MR #421`
- **Rule:** Используйте существующие стили `DSButtonStyle` или тонкую локальную обёртку в фиче, оставляя общий API `DesignSystem` независимым от конкретных экранов.
- **Boundary:** Изменять общий компонент в `DesignSystem` допустимо только если изменение явно входит в задачу/FFD и нужно нескольким экранам; экранно-специфичные булевы флаги в общем API запрещены.

```swift
DSButton(title: state.ctaTitle, style: .primaryCompact, action: onTap)
```

---

## `[scope]`

### 1. Прямые value-type мапперы и доверие типам Swift внутри слоёв
- **Scope:** `all zones · internal mappers and domain services` · **added:** `2026-12` · **source:** `MR #435`
- **Rule:** Пишите прямой `struct` маппер и доверяйте гарантиям типов Swift внутри приложения; протокол вводите только при реальной второй реализации, межмодульной границе или тестовом I/O seam.
- **Boundary:** Внешние системные границы (декодинг API/BDUI, диплинки, ввод пользователя) валидируются явно; внутри приложения не дублируйте уже гарантированные проверки.

```swift
struct PromoBannerMapper {
    func map(_ dto: PromoBannerResponse) -> PromoBannerModel {
        PromoBannerModel(id: dto.id, title: dto.title)
    }
}
```
