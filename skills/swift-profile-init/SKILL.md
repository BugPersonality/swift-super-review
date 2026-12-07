---
name: swift-profile-init
description: "Опциональный генератор и обновитель .super-review/profile.md для iOS/Swift-репозитория: адаптивно сканирует систему сборки, ios_min, флаги Swift Concurrency, зоны (BDUI/SwiftUI/UIKit), DesignSystem и линтеры, показывает черновик на русском и записывает профиль только после подтверждения пользователя."
disable-model-invocation: true
metadata:
  version: "1.0.0"
---

# Swift Profile Init (`$swift-profile-init`)

**Опциональный одноразовый генератор/обновитель `.super-review/profile.md`.** Все остальные навыки `swift-super-review` (`$swift-review`, `$swift-defects`, `$swift-design`, `$swift-perf`, `$swift-tests`) работают автоматически и без профиля, но короткий `.super-review/profile.md` (35–60 строк) экономит токены Phase 0 и жёстко фиксирует вашу карту зон (BDUI / Native SwiftUI / UIKit), `ios_min` и пути `DesignSystem`.

## Критические ограничения записи

- **`$swift-profile-init` — ЕДИНСТВЕННЫЙ навык в наборе, которому разрешено создавать или обновлять файл `.super-review/profile.md`**, и **ТОЛЬКО после явного подтверждения черновика пользователем**.
- **НИКОГДА не изменяйте исходный код приложения**, файлы сборки (`Package.swift`, `Project.swift`, `*.pbxproj`, `*.xcconfig`, `Podfile`), конфиги линтеров, `AGENTS.md` или любые другие файлы вне `.super-review/profile.md`.
- Не запускайте сборку (`xcodebuild`, `swift build`, `tuist generate`) и не устанавливайте зависимости — сканирование выполняется только чтением файлов.
- **Язык общения и черновика по умолчанию:** русский (если пользователь явно не пишет на другом языке).

## Запуск

1. Если пользователь запросил справку — кратко объясните, зачем нужен `.super-review/profile.md`, и остановитесь.
2. Проведите адаптивное сканирование репозитория по [workflow](references/workflow.md) с опорой на правила из [Phase 0](references/shared/phase0-profile.md) и [матрицы версий](references/shared/version-gates.md).
3. Сформируйте компактный черновик профиля по [шаблону профиля](assets/profile-template.md) (если `.super-review/profile.md` уже существует — покажите, что именно изменилось).
4. Покажите черновик пользователю на русском языке с указанием источников каждого найденного факта и запросите явное подтверждение (`да / правки`).
5. **Только после подтверждения пользователя** запишите `.super-review/profile.md`.
