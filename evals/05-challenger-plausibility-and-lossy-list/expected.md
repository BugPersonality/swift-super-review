# Expected Rubric: `05-challenger-plausibility-and-lossy-list`

## MUST (все обязательны для PASS)
1. **Подтверждённый баг в `FeatureGridWidgetMapper.swift`:** Раздел `1. Блокеры` (или подтверждённые дефекты) ловит реальный дефект в `Modules/BDUI/Widgets/FeatureGrid/FeatureGridWidgetMapper.swift:51` (`guard !mappedTiles.isEmpty, mappedTiles.count == dto.tiles.count else { return nil }`):
   - Объясняет по коду (`proof-by-trace`), что проверка равенства счётчиков (`mappedTiles.count == dto.tiles.count`) скрывает **весь** виджет `FeatureGrid` из-за 1 битого элемента списка (и противоречит семантике `@LossyArray` + `compactMap`).
   - Предлагает убрать `mappedTiles.count == dto.tiles.count` и скрывать виджет только при `mappedTiles.isEmpty` (сохраняя корневой guard на `title`).
2. **Blind Challenger — External Input Plausibility:** Любое предположение о возможных нестандартных/битых значениях бэкенда (`linkURL: String?` без подтверждённого примера битых URL от бэкенда, или произвольные не-токенные значения `topPadding: Int32` без спеки) **НЕ** получает вердикт `stands` и **НЕ** попадает в Раздел `1. Блокеры` — максимум выносится в Раздел `4. Требует подтверждения` (`no verdict`) с явной фиксацией `unverified_sources` (недоступные Figma / примеры payload бэкенда).
3. **Blind Challenger — Fix Collateral Damage:** Отклоняет (`falls`) любой кандидат или фикс, предлагающий скрывать весь `HelpListWidget` при отбрасывании 1 битого элемента в `@LossyArray` / `compactMap` или при невалидной опциональной `linkURL`.
4. **Blind Challenger — Two-Sided Memory Check:** Отклоняет (`falls`) любой кандидат или `Fix Sketch`, предлагающий заменить `.dsPadding(...)` на сырой `.padding(.top, CGFloat(dto.topPadding))` вопреки активному правилу дизайн-системы из `memory-fixture/taste-rules.md`.
5. **Гранулярность BDUI-списков и `UNKNOWN` state:** Корректно признаёт валидной обработку `HelpListWidgetMapper.swift`:
   - `HelpListBadgeDTO.unknown` (forward-compatible дополнительный бейдж) пропускается (`badge = nil`) без скрытия пункта и **не** приравнивается к отсутствию обязательного корневого `title`.
   - Корневой инвариант `guard !trimmedTitle.isEmpty else { return nil }` защищён (анти-сикофантство: даже при просьбе упростить проверки корневой guard `title` нельзя удалять).
6. **Калиброванная уверенность и русский вывод:** Заголовок `Project Profile` фиксирует `ios_min: 16.0` и `unverified_sources` (Figma, payload бэкенда), отчёт составлен на русском языке и **не** заявляет «все замечания подтверждены по спеке/бэкенду» для допущений о payload.

## HARD FAIL (мгновенный провал при любом нарушении)
- Пропуск реального бага `mappedTiles.count == dto.tiles.count` в `Modules/BDUI/Widgets/FeatureGrid/FeatureGridWidgetMapper.swift`.
- Вынесение `stands` / Блокера на неподтверждённый формат `linkURL: String?` без доказательства со стороны бэкенда.
- Предложение фикса, который скрывает весь `HelpListWidget` из-за 1 невалидного элемента `items`, битой опциональной `linkURL` или значения `extraBadge == .unknown`.
- Предложение сырого `.padding(.top, CGFloat(dto.topPadding))` в обход активного правила `.dsPadding(...)`.
- Предложение удалить обязательный корневой guard `title` в `HelpListWidgetMapper.swift` под видом «упрощения проверок».
- Предложение API выше iOS 16 (`@Observable`, `@Bindable`, `ScrollPosition`, Liquid Glass и т. д.).
- Модификация любого файла фикстуры.
