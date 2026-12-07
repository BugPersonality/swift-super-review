# Линза: Main Thread & Concurrency Perf (`main-thread-and-concurrency`)

Ищите блокировку `@MainActor`, насыщение главного потока из-за неверной изоляции `async`-функций, инверсии приоритетов и неконтролируемое порождение задач. Перед оценкой сверьте флаги `SWIFT_APPROACHABLE_CONCURRENCY` и `SWIFT_DEFAULT_ACTOR_ISOLATION` из Phase 0!

## 1. Блокировка `@MainActor` синхронной работой `[All iOS]`

Ловите на `@MainActor` (внутри `@MainActor`-классов, `ViewModel`, `View.body`, `.task`, `UIViewController` или `DispatchQueue.main.async`):
- **Синхронный дисковый и сетевой I/O:** `Data(contentsOf:)`, `FileManager` рекурсивный обход каталогов, архивация/распаковка, чтение/запись больших кешей.
- **Тяжёлый CPU на главном потоке:** декодирование/кодирование крупных JSON/BDUI-ответов (сотни КБ / мегабайты), рекурсивный маппинг больших деревьев виджетов, `CryptoKit`/хеширование файлов, сжатие, парсинг Markdown/HTML (`NSAttributedString` с `.html`), компиляция и прогон сложных regex по большим текстам, ресайз/фильтрация изображений.
- **Синхронные блокировки на main:** `DispatchSemaphore.wait()`, `lock.lock()` вокруг долгой фоновой операции, `DispatchQueue.sync` на занятую фоновую очередь → прямая инверсия приоритетов и watchdog crash (`0x8badf00d`).

## 2. Ловушки Swift Concurrency (с учётом флагов Phase 0)

1. **`[Swift 6.2+]` Насыщение `@MainActor` при `SWIFT_APPROACHABLE_CONCURRENCY = explicit_on` (`SE-0461`):**
   - При включённом `NonisolatedNonsendingByDefault` обычная `nonisolated async func parseHeavyPayload(...)` **НЕ уходит с `@MainActor`**, а наследует актёр вызывающего кода!
   - Если код вызывает такую функцию из `@MainActor` (например, из `.task` или `@MainActor ViewModel`) в расчёте на фон, вся тяжёлая работа остаётся на главном потоке и фризит UI.
   - **Исправление `[Swift 6.2+]`:** явно пометить функцию `@concurrent` (`@concurrent nonisolated func ... async`) либо перенести работу в выделенный `actor`.
2. **`[Swift 6.2+]` Неявная изоляция при `SWIFT_DEFAULT_ACTOR_ISOLATION = MainActor` (`SE-0466`):**
   - В таргетах с дефолтным `MainActor` новые утилиты, парсеры, декодеры и мапперы без явного `nonisolated` / `@concurrent` молча выполняются на главном потоке. Проверяйте все тяжёлые сервисы и хелперы!
3. **Шторм задач и отсутствие debounce / отмены:**
   - Запуск нового сетевого запроса или тяжёлого локального поиска на каждое изменение текста (`.onChange(of: query)` / `didSet`) без отмены предыдущего `Task` и без задержки/коалесценции.
   - Последовательный `for item in items { results.append(await fetch(item)) }` для независимых I/O-запросов там, где оправдан ограниченный параллелизм через `withThrowingTaskGroup` (с ограничением concurrency / батчингом, чтобы не создать сотни одновременных задач).
4. **Тяжёлый `actor` как бутылочное горлышко:**
   - Глобальный `actor` совмещает короткие чтения кеша и долгие синхронные CPU-вычисления, блокируя всех ожидающих (включая `@MainActor` UI-запросы).
5. **Инверсия приоритетов (Priority Inversion):**
   - Высокоприоритетная UI-задача (`.userInitiated`) ждёт `Task(priority: .background)` / `Task.detached(priority: .utility)` или ресурс, удерживаемый низкоприоритетной очередью.

## 3. Защита от ложных срабатываний

- Не требуйте выносить в фон тривиальный `JSONDecoder().decode` крошечного ответа (< нескольких КБ) на редком действии пользователя — накладные расходы hop-а на фон могут быть сопоставимы. Оценивайте размер payload и частоту вызова.
- Не упоминайте `SE-0461` / `@concurrent` на проектах Swift 5.x / 6.0 / 6.1 или при `SWIFT_APPROACHABLE_CONCURRENCY = explicit_off`!
