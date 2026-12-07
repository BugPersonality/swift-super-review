# Пример `taste-rules.md` (`~/.codex/swift-craft/<project-slug>/taste-rules.md`)

> **Zero-footprint:** храните этот файл **вне рабочего репозитория** — по пути `~/.codex/swift-craft/<project-slug>/taste-rules.md` (генерируется и обновляется через `$swift-learn bootstrap`, `$swift-learn from-mr`, `$swift-learn` по вашему diff или `$swift-learn запомни ...`).
>
> **Правила гигиены памяти (Affirmative Reflex + Anti–Pink Elephant + ETH Zurich):**
> - Пишите правила **утвердительно**: `✅` директива + 1 короткая текстовая строка `❌ Вместо:` + **только позитивный** Swift-сниппет (без многострочных `// ❌` блоков плохого кода, чтобы не активировать запрещённый паттерн в attention модели).
> - Каждое правило имеет узкий `applies_to:` и `added: YYYY-MM` (плюс `source: MR #...`, если пришло из ревью).
> - Навыки `$swift-craft` и `$swift-review` загружают **только совпавшие теги и `applies_to:`** (бюджет: **≤ 10–12 правил на тег**, устаревшее отзывается в `$swift-learn compact`).
> - Любое правило здесь — это **Level 2 Policy**: оно **не может** нарушать `ios_min` Hard Target Lock (Level 1) или дублировать `.swiftlint.yml` / `.swiftformat`.

---

## `[dto]`

### 1. Один корневой `Response` + `private extension` для вложенных подмоделей
- **applies_to:** `**/*Response.swift`, `**/*DTO.swift` · **added:** `2026-12` · **source:** `MR #412`
- ✅ Объявляйте один корневой `Response` с `private` декодируемыми полями, складывайте подмодели в `private extension` того же файла (или `extension RootResponse`, если они нужны соседнему `Mapper.swift`) и отдавайте наружу `toDomain()`.
- ❌ Вместо: россыпи из 5–6 верхнеуровневых структур `*Response` на один эндпоинт.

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
- **Эталон:** `Modules/Features/Checkout/Data/CheckoutSummaryResponse.swift`

### 2. Неизвестные серверные enum-значения на границе декодинга сводятся в `.unknown`
- **applies_to:** `**/*DTO.swift`, `**/*Response.swift` · **added:** `2026-12`
- ✅ На внешней границе JSON-декодинга предусматривайте `case unknown` через `init(from:)`, чтобы новое значение бэкенда не роняло экран.
- ❌ Вместо: строгого `String, Decodable` enum без fallback на границе ответа API.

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

### 1. Неизвестный тип виджета или экшена на границе BDUI -> `.unknown` fallback
- **applies_to:** `Modules/BDUI/**/*DTO.swift`, `Modules/BDUI/**/*Action*.swift` · **added:** `2026-12` · **source:** `MR #389`
- ✅ Декодируйте каждый элемент ленты BDUI с безопасным `case unknown(type: String)` и логированием схемы, чтобы новый серверный виджет не ломал весь экран.
- ❌ Вместо: падения декодинга всей ленты при неизвестном типе виджета.

```swift
enum BDUIWidgetDTO: Decodable {
    case promoBanner(PromoBannerPayload)
    case productCarousel(ProductCarouselPayload)
    case unknown(type: String)
}
```
- **Эталон:** `Modules/BDUI/Core/BDUIWidgetDTO.swift`

### 2. Чистый BDUI-рендерер со стабильным `id` с бэкенда и делегированием экшена
- **applies_to:** `Modules/BDUI/**/*View.swift` · **added:** `2026-12`
- ✅ Передавайте стабильный серверный `\.id` в `ForEach` и делегируйте тап/аналитику в `BDUIActionDispatcher`.
- ❌ Вместо: `UUID()` в `body` и вызовов аналитики/навигации прямо внутри BDUI-вьюхи.

```swift
ForEach(widgets, id: \.id) { widget in
    PromoBannerWidgetView(model: widget, onAction: dispatcher.handle)
}
```
- **Эталон:** `Modules/BDUI/Widgets/PromoBanner/PromoBannerWidgetView.swift`

---

## `[swiftui-view]`

### 1. Готовое состояние из `ViewModel` вместо форматирования и зеркального `@State` во `View` (`ios_min: 15/16`)
- **applies_to:** `Features/**/*View.swift` · **added:** `2026-12`
- ✅ Читайте предформатированные строки и состояния напрямую из `ViewModel` / `ViewState` и отправляйте интенты действием кнопки.
- ❌ Вместо: форматирования цен, бизнес-вычислений и копирования полей VM в локальный `@State` через `.onChange`.

```swift
struct CheckoutTotalView: View {
    @ObservedObject var viewModel: CheckoutViewModel

    var body: some View {
        Text(viewModel.state.totalPriceText)
        DSButton(title: viewModel.state.ctaTitle, action: viewModel.didTapPay)
    }
}
```
- **Эталон:** `Modules/Features/Checkout/Presentation/CheckoutScreenView.swift`

### 2. Предсказуемая структура `View` с секциями `// MARK:` и computed subviews
- **applies_to:** `**/*View.swift` · **added:** `2026-12`
- ✅ Группируйте файл секциями `// MARK: - Properties`, `// MARK: - Body`, `// MARK: - Subviews` с осмысленными `private var` подвьюхами.
- ❌ Вместо: цепочки мелких функций `makeTopRow()` / `buildSubtitle()` / `renderSpacer()`.

```swift
struct PromoCardView: View {
    // MARK: - Properties
    let model: PromoCardViewModel.State
    let onTap: () -> Void

    // MARK: - Body
    var body: some View {
        VStack(alignment: .leading, spacing: DSSpacing.sm) {
            headerSection
            DSButton(title: model.buttonTitle, style: .primary, action: onTap)
        }
    }

    // MARK: - Subviews
    private var headerSection: some View { /* ... */ }
}
```

---

## `[reuse]`

### 1. Переиспользование `DesignSystem` / `SharedUI` с локальной конфигурацией на уровне фичи
- **applies_to:** `Features/**/*.swift`, `Modules/**/*.swift` · **added:** `2026-12` · **source:** `MR #421`
- ✅ Используйте существующие стили `DSButtonStyle` или локальную обёртку в фиче, оставляя общий API `DesignSystem` чистым.
- ❌ Вместо: самописных кнопок и экранно-специфичных булевых флагов (`isFromCheckoutPromo`) в общих компонентах.

```swift
DSButton(title: state.ctaTitle, style: .primaryCompact, action: onTap)
```

---

## `[scope]`

### 1. Прямые value-type мапперы и доверие типам Swift внутри слоёв (System Boundary Rule)
- **applies_to:** `Modules/**/*.swift`, `Features/**/*.swift` · **added:** `2026-12` · **source:** `MR #435`
- ✅ Пишите прямой `struct` маппер и доверяйте гарантиям типов Swift внутри приложения; протокол вводите только при реальной второй реализации или тестовой I/O границе.
- ❌ Вместо: 1-impl протоколов (`PromoBannerMapperProtocol`) и спекулятивных внутренних `guard !dto.id.isEmpty` на уже гарантированные поля.

```swift
struct PromoBannerMapper {
    func map(_ dto: PromoBannerResponse) -> PromoBannerModel {
        PromoBannerModel(id: dto.id, title: dto.title)
    }
}
```
