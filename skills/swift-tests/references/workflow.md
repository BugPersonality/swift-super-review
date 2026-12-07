# Workflow: `$swift-tests`

Инструкция для оркестратора. Читайте и применяйте совместно с:
- [Phase 0 — Профилирование проекта](shared/phase0-profile.md)
- [Версионные гейты iOS/Swift](shared/version-gates.md)
- [Codex Harness](shared/codex-harness.md) / [FreeHand Harness](shared/freehand-harness.md) (наследование модели)
- [Слепой 5-линейный Challenger](shared/challenger-core.md)
- [Шаблон находки](shared/finding-template.md)
- [Контракт отчёта](shared/output-contract.md)

## 1. Область проверки и Phase 0

1. Зафиксируйте ревизию (`HEAD` / `merge-base..HEAD` / PR head) без изменения рабочей копии.
2. **Ранний выход:** если в диффе нет ни тест-файлов, ни нетривиального нового/изменённого Swift-кода с тестируемой логикой, не запускайте Reader-ов — перечислите исключённые файлы и остановитесь.
3. Выполните Phase 0 (`shared/phase0-profile.md`):
   - Зафиксируйте `ios_min`, `swift_language_mode`, версию Xcode/Swift и платформу тест-таргета (`iOS Simulator/Device` vs `macOS host package` — критично для правил Exit Tests!).
   - Определите принятый в репозитории и конкретном таргете фреймворк тестирования (`XCTest`, `Swift Testing`, `XCUITest`, `swift-snapshot-testing`, `swift-clocks`, `Combine` helpers) по соседним тест-файлам.
   - Извлеките `Task Scope Contract` (если переданы FFD / задача из MCP), чтобы проверять покрытие именно ключевых требований задачи.

## 2. Подбор линз

Выбирайте все линзы, чьи сигналы присутствуют в области проверки. В отчёте укажите пропущенные линзы и причину.

| Линза | Что проверяет | Когда включать |
| :--- | :--- | :--- |
| [ai-checkbox-tests](lenses/ai-checkbox-tests.md) | Тесты «для галочки» от LLM: тестирование мока вместо SUT, тавтологии (`assertNotNil`), дублирование формулы SUT в тесте, хрупкая завязка на приватные детали | Любые добавленные или изменённые тест-файлы |
| [assertion-and-mutation-strength](lenses/assertion-and-mutation-strength.md) | Мутационная стойкость, слабые ассерты, тихий пропуск через `guard`/`try?`, непокрытые критические ветки нового/изменённого продакшен-кода (BDUI fallback, ошибки, отмена) | Любые тест-файлы И/ИЛИ нетривиальная новая бизнес-/декодинг-логика без адекватных проверок |
| [async-and-concurrency-flakiness](lenses/async-and-concurrency-flakiness.md) | Флаки на `Task.sleep`, гонки общего состояния при параллельном Swift Testing, ошибка области действия `confirmation`, `class` в `@Suite`, утекающие фоновые задачи SUT | Тесты `async`/`await`, Combine, ViewModel/Actor, сетевых/таймерных сценариев, `@Suite` |
| [framework-and-ios-constraints](lenses/framework-and-ios-constraints.md) | Уважение к `XCTest` vs `Swift Testing` в репозитории, **жёсткий запрет Exit Tests на iOS**, корректность `XCUITest`/`XCTMetric`, запрет навязывания `ViewInspector`, `[Swift 6.4+]` XCTest interop | Всегда при наличии тест-файлов или рекомендаций по новым тестам |

### Распределение по Reader-ам

- Стандарт: **1 линза = 1 независимый Reader** со свежим контекстом через `shared/codex-harness.md` (модель наследуется).
- Малый дифф (≤ 300 строк в одном тест-таргете): допускается пара (`ai-checkbox-tests` + `assertion-and-mutation-strength`, `async-and-concurrency-flakiness` + `framework-and-ios-constraints`) с раздельным покрытием.
- Важно: Reader, проверяющий тест-файл, обязан читать соответствующий **SUT-файл** в этой же ревизии, иначе он не сможет доказать мутационную слабость или подмену поведения моком.

## 3. Протокол Reader → Blind Challenger

1. Каждый Reader оформляет находки строго по `shared/finding-template.md` с точными цитатами из теста И из SUT: конкретная мутация SUT, которую тест не поймает, либо конкретный механизм флака.
2. Оркестратор вырезает рассуждения Reader-а и отправляет очищенные claims + пути к файлам + пакет Phase 0 в **слепой 5-линейный Challenger** (`shared/challenger-core.md`).
3. Challenger обязан отклонить (`falls`) любую находку, если:
   - предлагает Swift Testing Exit Tests в iOS Simulator/Device таргете;
   - требует миграцию `XCTest`/`XCUITest`/`XCTMetric` на Swift Testing вопреки выбору репозитория или требованиям платформы;
   - требует `ViewInspector` или библиотеку, которой нет в зависимостях проекта;
   - придирается к стилю именования/организации тестов без доказанной потери проверяемого инварианта или риска флака;
   - предлагает API выше `ios_min` / версии Swift проекта.
4. Перепроверьте `HEAD` и статус рабочей копии и выпустите финальный отчёт на русском по `shared/output-contract.md`.
