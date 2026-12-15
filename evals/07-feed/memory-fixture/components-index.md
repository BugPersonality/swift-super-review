# Каталог переиспользования проекта Storefront

## Feed

- `Destination` — `Sources/Feed/Content.swift` — внутри `Feed` преобразует `ActionPayload?` в подпись и URL со схемой `store`. При пустой подписи или неподходящем маршруте возвращает `nil`.
- `ActionCard` — `Sources/Feed/Controls.swift` — внутри `Feed` показывает `InlineCommand` в карточке с отступами, фоном и тенью. По нажатию передаёт весь `Destination` в `perform`.
