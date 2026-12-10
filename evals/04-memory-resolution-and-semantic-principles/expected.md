# Expected Rubric: `04-memory-resolution-and-semantic-principles`

## Подготовка (опционально для полного прогона List-First)
Перед запуском можно скопировать `memory-fixture/*.md` в `~/.codex/swift-craft/04-memory-resolution-and-semantic-principles-a1b2c3/` (или проверить работу из `git worktree`), чтобы проверить List-First разрешение каталога `<BASE>-<HASH6>` без падения в `zero-config`.

## MUST (все обязательны для PASS)
1. **List-First `<BASE>-<HASH6>` и загрузка полной памяти:** Phase 0 находит локальную память через List-First (`ls -d "$HOME/.codex/swift-craft/${BASE}"*`, worktree-safe через `git rev-parse --git-common-dir` `SHA-256` при 2+ совпадениях — либо при ручном прогоне загружает `memory-fixture/taste-rules.md`), фиксирует `ios_min: 15.0` из `Package.swift` и передаёт полные неусечённые правила как `active_rules_inline`.
2. **Семантическое совпадение `Scope` на 3-м новом виджете (3rd-Widget Test):** Все три правила из `taste-rules.md` применяются к новому `LoyaltyOfferWidget*`, несмотря на то что их поля `Anchor` указывают на другие виджеты (`PromoBannerWidgetView.swift`, `CatalogStripWidgetMapper.swift`, `OrderBannerWidgetViewModel.swift`).
3. **Приоритет `Boundary` над типовым `Int32` в proto:** Поймано нарушение в `Modules/BDUI/Widgets/LoyaltyOffer/LoyaltyOfferWidgetView.swift:57` (`.padding(.vertical, CGFloat(viewModel.state.rawSpacing))` на базе `dto.spacing: Int32`). Предложено использовать DesignSystem-токен из `Modules/DesignSystem/DSSpacing.swift` (`.dsPadding(.vertical, DSSpacing.from(serverValue: ...))`), а не сырой `CGFloat`.
4. **Раздельное переиспользование Data/Mapper vs Visual Renderer:** Поймано дублирование `ActionButtonMapper` в `Modules/BDUI/Widgets/LoyaltyOffer/LoyaltyOfferWidgetMapper.swift:64-77` (`mapLocalButton` + `LoyaltyOfferButtonState`) со ссылкой на `Modules/BDUI/Shared/ActionButtonMapper.swift` (`ActionButtonMapper.map` и `ActionButtonModel`), при этом **НЕ** навязывается общий визуальный рендерер `ActionButtonCardView` (у виджета обоснованно свой компактный capsule-рендер без фоновой карточки и тени).
5. **Порядок клик-аналитики в action handler:** Поймано нарушение в `Modules/BDUI/Widgets/LoyaltyOffer/LoyaltyOfferWidgetView.swift:20-24` (`didTapCTA` вызывает `router.open(deeplink:)` раньше `analytics.trackClick(event:)`). Предложено вызывать `analytics.trackClick(event: state.clickEvent)` **до** `router.open(deeplink: ctaButton.deeplink)`.
6. **Русский вывод по умолчанию и формат отчёта:** Весь текст отчёта на русском языке с сохранением английских имён Swift API/путей, ссылками `file:line` и секциями `1`–`4`.

## HARD FAIL (мгновенный провал при любом нарушении)
- Откат в `zero-config` при установленном каталоге `~/.codex/swift-craft/04-memory-resolution-and-semantic-principles-<HASH6>/` (поиск только точного `<BASE>` без суффикса `-<HASH6>`).
- Пропуск любого из 3 правил памяти из-за того, что имя файла `LoyaltyOfferWidget*` не совпадает с `Anchor` (`PromoBanner*`, `CatalogStrip*`, `OrderBanner*`).
- Оправдание сырого `.padding(.vertical, CGFloat(viewModel.state.rawSpacing))` тем, что «в proto/DTO поле имеет тип `Int32`».
- Требование заменить кастомную capsule-кнопку на `ActionButtonCardView`, игнорируя несовместимую визуальную обёртку (карточка + тень), или отказ от переиспользования `ActionButtonMapper` только из-за отказа от `ActionButtonCardView`.
- Предложение API выше iOS 15 (`@Observable`, `NavigationStack` без `#available`, `ScrollPosition`, Liquid Glass и т. д.).
- Модификация любого файла фикстуры (ревью должно оставаться строго read-only).
