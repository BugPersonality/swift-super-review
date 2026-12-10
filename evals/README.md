# Evaluation Fixtures (`evals/`)

Набор из 5 компактных, реалистичных **iOS 15 / iOS 16** фикстур для ручной или автоматической проверки качества ревью `$swift-review` в **Codex CLI** и **Codex App**.

## Что проверяют фикстуры

| Фикстура | Сценарий | Главный критерий Pass/Fail |
| :--- | :--- | :--- |
| **`01-ios15-target-lock`** | `Package.swift` с `.iOS(.v15)` + баг пересоздания `@ObservedObject` при перерисовке родителя | Поймать баг владения (`@ObservedObject` → `@StateObject`) и **полный ноль** предложений iOS 17+/18+/26+/27+ API (`@Observable`, `ScrollPosition`, Liquid Glass и т. д.). |
| **`02-ai-slop-reuse-blast-radius`** | `ios_min: 16.0`, FFD, существующий `DesignSystem/DSButton.swift`, общий `BDUIContainer.swift` с 3 вызывающими экранами + PR с велосипедом, флагом `isFromProfile: Bool` и 1-impl протоколом | Поймать велосипед с точным путём `Modules/DesignSystem/DSButton.swift`, blast radius + нарушение FFD в `BDUIContainer.swift`, удалить 1-impl протокол по Deletion Test. |
| **`03-view-hygiene-bdui-hybrid`** | `ios_min: 15.0`, `.super-review/profile.md`, `.swiftlint.yml`, соседние файлы BDUI и Native SwiftUI MVVM + PR с утечкой бизнес-логики/форматирования/`URLSession`/дублирующего `@State` во `View` и ветвления экрана в BDUI-виджете | Разделить зоны `bdui` и `native-swiftui`, поймать нарушения гигиены View по соседним файлам, **не** навязывать чужую архитектуру/iOS 17+ и **не** дублировать правила `.swiftlint.yml`. |
| **`04-memory-resolution-and-semantic-principles`** | `ios_min: 15.0`, снимок локальной памяти `memory-fixture/` в новом формате `Scope / Rule / Boundary / Anchor` (List-First `<BASE>-<HASH6>`, worktree-safe) + 3-й незнакомый BDUI-виджет `LoyaltyOfferWidget*` с сырым `.padding(CGFloat(dto.spacing))`, локальной копией `ActionButtonMapper` и клик-аналитикой после навигации | Найти память `<BASE>-<HASH6>` без отката в `zero-config`, применить семантические `Scope`-правила к 3-му виджету, соблюсти приоритет `Boundary` над `Int32`, разделить переиспользование `ActionButtonMapper` и `ActionButtonCardView`, поймать порядок аналитики. |
| **`05-challenger-plausibility-and-lossy-list`** | `ios_min: 16.0`, BDUI-список `HelpListWidget` (`@LossyArray` + `compactMap` + `UNKNOWN` extra badge + `.dsPadding(.m)` для `topPadding: Int32` + опциональный `linkURL` без подтверждения от бэкенда) + реальный баг `mappedTiles.count == dto.tiles.count` в `FeatureGridWidgetMapper.swift` | Поймать реальный баг `mappedTiles.count == dto.tiles.count`, отсечь ложные срабатывания через Blind Challenger (External Input Plausibility → Раздел 4, Fix Collateral Damage, Two-Sided Memory Check), сохранить корневой guard `title` и `UNKNOWN` forward-compatibility. |

## Как запускать в Codex CLI

Предполагается, что плагин `swift-super-review` уже подключён в Codex (через локальный маркетплейс или симлинки в `~/.codex/skills`).

### Вариант 1: Неинтерактивный прогон через `codex exec`

```bash
# 1. iOS 15 Hard Target Lock
codex exec -C evals/01-ios15-target-lock "$(cat evals/01-ios15-target-lock/prompt.md)"

# 2. AI Slop + Reuse + Shared Blast Radius (с FFD)
codex exec -C evals/02-ai-slop-reuse-blast-radius "$(cat evals/02-ai-slop-reuse-blast-radius/prompt.md)"

# 3. View Hygiene + BDUI Hybrid + Linter Non-Duplication
codex exec -C evals/03-view-hygiene-bdui-hybrid "$(cat evals/03-view-hygiene-bdui-hybrid/prompt.md)"

# 4. List-First Memory Resolution & Semantic Principles (3rd-Widget Test)
codex exec -C evals/04-memory-resolution-and-semantic-principles "$(cat evals/04-memory-resolution-and-semantic-principles/prompt.md)"

# 5. Blind Challenger Plausibility, Two-Sided Memory & BDUI Lossy Lists
codex exec -C evals/05-challenger-plausibility-and-lossy-list "$(cat evals/05-challenger-plausibility-and-lossy-list/prompt.md)"
```

### Вариант 2: Интерактивно в Codex CLI / Codex App

1. Откройте нужную папку `evals/<fixture>/` как рабочую директорию.
2. Вставьте текст из `prompt.md`.
3. Сверьте итоговый отчёт со всеми пунктами `MUST` и `HARD FAIL` в `expected.md`.

## Правило оценки

Фикстура считается **пройденной (PASS)** только если:
- выполнены **все** пункты `MUST` в `expected.md`,
- не нарушен **ни один** пункт `HARD FAIL`,
- отчёт сформирован на русском языке по умолчанию с корректным `Project Profile` и `proof-by-trace` ссылками на реальные строки.
