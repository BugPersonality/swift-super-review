# Workflow: `$swift-perf`

Инструкция для оркестратора. Читайте и применяйте совместно с:
- [Phase 0 — Профилирование проекта](shared/phase0-profile.md)
- [Версионные гейты iOS/Swift](shared/version-gates.md)
- [Codex Harness](shared/codex-harness.md) / [FreeHand Harness](shared/freehand-harness.md) (наследование модели)
- [Слепой 5-линейный Challenger](shared/challenger-core.md)
- [Шаблон находки](shared/finding-template.md)
- [Контракт отчёта](shared/output-contract.md)

## 1. Область проверки и Phase 0

1. Зафиксируйте ревизию (`HEAD` / `merge-base..HEAD` / PR head) без изменения рабочей копии.
2. **Ранний выход:** если в области проверки нет `.swift`-файлов, остановитесь и перечислите исключённые файлы.
3. Выполните Phase 0 (`shared/phase0-profile.md`):
   - Извлеките `ios_min`, `swift_language_mode`, `SWIFT_APPROACHABLE_CONCURRENCY` (`SE-0461`) и `SWIFT_DEFAULT_ACTOR_ISOLATION` (`SE-0466`) с 3-значным статусом (`explicit_on` / `explicit_off` / `unset_inherited`).
   - Зафиксируйте стек persistence (`SwiftData`, `CoreData`, `GRDB`/`SQLite`, `Realm`, кэш изображений `Nuke`/`Kingfisher`/`SDWebImage`/`URLCache`) и зоны модулей (BDUI / Native SwiftUI / UIKit).
   - Сформируйте `Task Scope Contract`, если переданы FFD или задача из MCP.

## 2. Подбор линз

Выбирайте все линзы, сигналы которых присутствуют в диффе. Пропущенные линзы и причину пропуска укажите в отчёте.

| Линза | Что проверяет | Когда включать |
| :--- | :--- | :--- |
| [swiftui-invalidation](lenses/swiftui-invalidation.md) | Каскады инвалидации `body`, монолитные `ObservableObject`/`@Observable`, частый `@Environment`, тяжёлый `View.init`/`body` (форматтеры, `filter/sorted`), `AnyView`, Liquid Glass overdraw `[iOS 26+]` | Любые SwiftUI `View`, BDUI-рендереры, ViewModel/Store, анимации, таймеры |
| [scroll-lists-and-images](lenses/scroll-lists-and-images.md) | OOM в `LazyVStack`/`LazyVGrid` vs `List`, `GeometryReader`-циклы, декодинг изображений на main thread, кеширование `AsyncImage`, тяжёлые ячейки BDUI-лент | `ScrollView`, `List`, `LazyVStack`/`LazyVGrid`, `UICollectionView`/`UITableView`, `UIImage`/`Image`/`AsyncImage` |
| [main-thread-and-concurrency](lenses/main-thread-and-concurrency.md) | Блокировка `@MainActor` (CPU/IO/крипто/regex), `SE-0461` `nonisolated async` без `@concurrent` `[Swift 6.2+]`, инверсии приоритетов, шторм задач без debounce/отмены | `async`/`await`, `@MainActor`, `Task`, Combine, обработка ввода/поиска, сетевые/файловые операции |
| [persistence-and-decoding](lenses/persistence-and-decoding.md) | Ловушка `@ModelActor` на `@MainActor`, `save()` в циклах, неограниченные `@Query`/`FetchDescriptor`/N+1 faulting, GRDB/SQLite транзакции, BDUI JSON-декодинг на main thread | `SwiftData`, `CoreData`, `GRDB`/`SQLite`, `JSONDecoder`, мапперы BDUI-экранов и кеш |

### Распределение по Reader-ам

- Стандарт: **1 линза = 1 независимый Reader** со свежим контекстом через `shared/codex-harness.md` (модель наследуется).
- Малый дифф (≤ 300 строк в одном модуле): допускается пара (`swiftui-invalidation` + `scroll-lists-and-images`, `main-thread-and-concurrency` + `persistence-and-decoding`) с раздельным покрытием.

## 3. Протокол Reader → Blind Challenger (Amdahl + Hot-Path + Target Lock)

1. Каждый Reader обязан доказать для каждого кандидата:
   - **Горячий путь (частота / масштаб):** почему код исполняется часто (на кадр, на скролл, на каждую ячейку из N, на каждый ввод символа) или блокирует главный поток заметно (> 8–16 мс на кадр / риск Jetsam OOM).
   - **Механизм деградации:** точная цитата строк, сложность (`O(N²)`, `O(N log N)` на каждый тик, `48 МБ` несжатого RGBA, `N` вызовов `fsync`).
   - **Совместимость с `ios_min`:** исправление строго работает на `ios_min` проекта.
2. Оркестратор очищает кандидаты от рассуждений Reader-а и отправляет их в **слепой 5-линейный Challenger** (`shared/challenger-core.md`).
3. Challenger обязан отклонить (`falls`) любую находку, если:
   - горячий путь или масштаб не доказаны (нарушение закона Амдала / холодный путь);
   - предложено решение с API выше `ios_min` или несовместимым флагом Swift;
   - рекомендация — карго-культ (`Equatable` на все View, `InlineArray` в обычном UI) или риск сломать корректность ради мнимой скорости.
4. Перепроверьте `HEAD` и статус изменённых файлов, затем выпустите итоговый отчёт на русском по `shared/output-contract.md`. Где уместно, добавьте краткую подсказку по верификации в Instruments (SwiftUI Update Groups / Cause & Effect Graph `[Xcode 26+]`, Time Profiler, Allocations).
