---
name: swift-tests
description: "Глубокий read-only аудит XCTest и Swift Testing: AI-тесты «для галочки», слабые проверки (мутационная стойкость), флаки в async/concurrency-тестах и платформенные ограничения iOS (жёсткий запрет Exit Tests на iOS Simulator/Device)."
disable-model-invocation: true
metadata:
  version: "1.0.0"
---

# Swift Tests Review (`$swift-tests`)

**Цель — отличать тесты, реально защищающие от регрессий, от декоративных «галочек» и генераторов флаков в CI.** Проверяйте тест-файлы и тестовое покрытие изменённого продакшен-кода: доказывайте, какой конкретный баг пройдёт мимо теста незамеченным или какой конкретный механизм вызовет флак в параллельном прогоне.

Каждое замечание подтверждается **proof-by-trace** (точные строки теста и SUT) и проверяется независимым слепым Challenger-ом.

## Границы навыка

- **Строго read-only:** не редактируйте тесты/код, не запускайте `xcodebuild test` / `swift test` и не публикуйте комментарии в PR.
- **Уважение к выбранному фреймворку:** если в репозитории принят `XCTest`, не требуйте переписывать тесты на `Swift Testing` (и не помечайте `XCUITest`, `XCTMetric`-бенчмарки и ObjC-тесты как legacy).
- **Жёсткий iOS-запрет на Exit Tests:** Swift Testing Exit Tests (`#expect(processExitsWith:)`) **НЕ работают на iOS Simulator и физических iOS-устройствах** (требуют `posix_spawn`, только macOS/Linux/Windows/BSD). Запрещено требовать их в iOS test targets!
- **Hard Target Lock:** соблюдайте `ios_min`, версию Swift/Xcode и стек тестирования (например, наличие `swift-clocks` / `swift-snapshot-testing`) из Phase 0 и [матрицы версий](references/shared/version-gates.md).
- **Язык ответа по умолчанию:** русский (если пользователь явно не ведёт диалог на другом языке).

## Запуск

1. Если пользователь запросил справку — кратко объясните область проверки и остановитесь. Если не определена цель (дифф, PR, тест-таргет или файлы) — уточните только её.
2. Выполните Phase 0 по [профилированию проекта](references/shared/phase0-profile.md) и [матрице версий](references/shared/version-gates.md), зафиксировав используемый тест-фреймворк (`XCTest` / `Swift Testing` / смешанный), наличие DI/snapshot-библиотек и версию Swift/Xcode.
3. Проведите аудит по [workflow](references/workflow.md) через [Codex-оркестрацию](references/shared/codex-harness.md) (модель наследуется от сессии).
4. Каждому Reader выдайте одну линзу (или пару на малом диффе), пакет Phase 0 и [шаблон находки](references/shared/finding-template.md).
5. Все непустые кандидаты прогоните через независимый слепой Challenger по [протоколу Challenger](references/shared/challenger-core.md) — **без рассуждений Reader-а**.
6. Выпустите финальный отчёт по [контракту вывода](references/shared/output-contract.md). Если сабагенты недоступны, выполните однопроходный аудит и явно отметьте отсутствие независимого Challenger-а.
