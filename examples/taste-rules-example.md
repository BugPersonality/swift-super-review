# Пример `taste-rules.md` (`~/.codex/swift-craft/<project-slug>/taste-rules.md`)

> **Zero-footprint:** храните этот файл **вне рабочего репозитория** — по пути `~/.codex/swift-craft/<project-slug>/taste-rules.md` (генерируется и обновляется через `$swift-learn bootstrap`, `$swift-learn` по вашему diff или `$swift-learn запомни ...`).
>
> **Правила гигиены памяти:**
> - Навыки `$swift-craft` и `$swift-review` загружают **только теги, совпадающие с файлами задачи**, а не весь файл целиком.
> - Жёсткий лимит — **не более 10–12 правил на тег** (лишнее объединяйте через `$swift-learn compact`).
> - Любое правило здесь — это **Level 2 Policy**: оно **не может** нарушать `ios_min` Hard Target Lock (Level 1) или дублировать `.swiftlint.yml` / `.swiftformat`.

---

## `[dto]`

### 1. Один корневой `Response` + `private extension` для вложенных подмоделей
- **applies_to:** `**/*Response.swift`, `**/*DTO.swift` · **source:** `MR #412`
Не плодить 5–6 верхнеуровневых структур `*Response` на один эндпоинт: держите один корневой `Response` с `private` вложенными декодируемыми полями, подмодели складывайте в `private extension` внутри того же файла и отдавайте наружу готовый domain/UI-маппинг (если подмодели нужны соседнему `Mapper.swift` в том же модуле — вкладывайте их в `extension RootResponse`, не засоряя глобальное пространство имён).

```swift
// ❌ 6 верхнеуровневых Response-структур засоряют модуль
struct CheckoutSummaryResponse: Decodable {
    let delivery: CheckoutDeliveryResponse
    let promo: CheckoutPromoResponse?
    let badges: [CheckoutBadgeResponse]
}
struct CheckoutDeliveryResponse: Decodable { let etaText: String; let cost: Decimal }
struct CheckoutPromoResponse: Decodable { let code: String; let discount: Decimal }
struct CheckoutBadgeResponse: Decodable { let title: String; let style: String }

// ✅ 1 корневой Response + private extension с подмоделями + toDomain()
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
*Эталон:* `Modules/Features/Checkout/Data/CheckoutSummaryResponse.swift`

### 2. Неизвестные серверные enum-значения декодируются в `.unknown`, а не роняют весь ответ
```swift
// ❌ Новый статус с бэкенда ломает декодирование всего экрана
enum DeliveryStatusDTO: String, Decodable {
    case pending, shipped, delivered
}

// ✅ Безопасный fallback для обратной совместимости с бэкендом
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

### 1. Неизвестный тип виджета или экшена -> `.unknown` fallback без падения ленты
```swift
// ❌ Ошибка одного неизвестного виджета валит декодинг всего BDUI-экрана
let widgets = try container.decode([BDUIWidgetDTO].self, forKey: .widgets)

// ✅ Декодируем каждый элемент с fallback в .unknown и логированием схемы
enum BDUIWidgetDTO: Decodable {
    case promoBanner(PromoBannerPayload)
    case productCarousel(ProductCarouselPayload)
    case unknown(type: String)
}
```
*Эталон:* `Modules/BDUI/Core/BDUIWidgetDTO.swift`

### 2. Чистый BDUI-рендерер со стабильным `id` с бэкенда (без `UUID()` и бизнес-логики во `View`)
```swift
// ❌ UUID() ломает diffing ForEach, а логика аналитики/навигации зашита во View
ForEach(widgets, id: \.self) { widget in
    PromoBannerWidgetView(id: UUID(), widget: widget)
        .onTapGesture { Analytics.log("promo"); router.open(widget.url) }
}

// ✅ Стабильный server-id и делегирование экшена в ActionDispatcher
ForEach(widgets, id: \.id) { widget in
    PromoBannerWidgetView(model: widget, onAction: dispatcher.handle)
}
```
*Эталон:* `Modules/BDUI/Widgets/PromoBanner/PromoBannerWidgetView.swift`

---

## `[swiftui-view]`

### 1. Никакого форматирования, бизнес-правил и зеркального `@State` внутри `View` (`ios_min: 15/16`)
```swift
// ❌ Форматирование цены и копия поля VM в @State прямо во View
struct CheckoutTotalView: View {
    @ObservedObject var viewModel: CheckoutViewModel
    @State private var formattedTotal: String = ""

    var body: some View {
        Text(formattedTotal)
            .onChange(of: viewModel.rawPrice) { formattedTotal = "\(Int($0 * 0.9)) ₽" }
    }
}

// ✅ View читает готовое состояние из ViewModel и шлёт интенты
struct CheckoutTotalView: View {
    @ObservedObject var viewModel: CheckoutViewModel

    var body: some View {
        Text(viewModel.state.totalPriceText)
        DSButton(title: viewModel.state.ctaTitle, action: viewModel.didTapPay)
    }
}
```
*Эталон:* `Modules/Features/Checkout/Presentation/CheckoutScreenView.swift`

### 2. Предсказуемая структура файла с `// MARK:` вместо цепочки `make...()` хелперов
```swift
// ❌ Фрагментированный «суп» из makeTopRow / buildSubtitle / renderSpacer
struct PromoCardView: View {
    var body: some View { VStack { makeHeader(); buildSubtitle(); renderSpacer() } }
    private func makeHeader() -> some View { /* 2 строки */ }
}

// ✅ Чёткие секции // MARK: и осмысленные private computed views / подвьюхи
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

### 1. Переиспользуй `DesignSystem` / `SharedUI`, но не добавляй экранные флаги в общие компоненты
```swift
// ❌ Протекание флага конкретного экрана в общий компонент DesignSystem
struct DSButton: View {
    let title: String
    var isFromCheckoutPromo: Bool = false // запрещено!
}

// ✅ Используй существующий DSButtonStyle или локальную обёртку на уровне фичи
DSButton(title: state.ctaTitle, style: .primaryCompact, action: onTap)
```

---

## `[scope]`

### 1. Никаких протоколов ради одной реализации, лишних `guard`-веток и «улучшений заодно» вне задачи
- **applies_to:** `Modules/**/*.swift`, `Features/**/*.swift` · **source:** `MR #435`
```swift
// ❌ Лишний протокол ради одного маппера и спекулятивный guard на уже гарантированный вход
protocol PromoBannerMapperProtocol { func map(_ dto: PromoBannerResponse) -> PromoBannerModel? }
final class PromoBannerMapper: PromoBannerMapperProtocol {
    func map(_ dto: PromoBannerResponse) -> PromoBannerModel? {
        guard !dto.id.isEmpty else { return nil } // лишняя ветка, не принятая в соседних мапперах
        return PromoBannerModel(id: dto.id, title: dto.title)
    }
}

// ✅ Прямой value-type маппер на уровне простоты соседних файлов; протокол — только при реальной точке подмены
struct PromoBannerMapper {
    func map(_ dto: PromoBannerResponse) -> PromoBannerModel {
        PromoBannerModel(id: dto.id, title: dto.title)
    }
}
```
