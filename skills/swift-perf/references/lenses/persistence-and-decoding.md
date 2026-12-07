# Линза: Persistence & Decoding (`persistence-and-decoding`)

Ищите узкие места производительности в слое хранения данных (`SwiftData`, `CoreData`, `GRDB`/`SQLite`) и при декодировании больших сетевых/BDUI-структур. Строго соблюдайте `ios_min` и реальный стек проекта из Phase 0.

## 1. SwiftData `[iOS 17+]` (ПРИМЕНЯТЬ ТОЛЬКО ПРИ `ios_min >= 17` И НАЛИЧИИ `SwiftData`)

1. **Ловушка инициализации `@ModelActor` на `@MainActor` (частый источник фризов):**
   - Макрос `@ModelActor` генерирует `DefaultSerialModelExecutor(modelContext:)`, который привязывается к текущему контексту исполнения в момент вызова `init(modelContainer:)`.
   - Создание `let actor = SyncModelActor(modelContainer: container)` прямо на `@MainActor` (в `App.init`, `View.init`, `@MainActor ViewModel`) привязывает «фонового» актёра к главному потоку и вызывает фризы UI при массовых записях/чтениях.
   - **Исправление:** создавать `@ModelActor` из `Task.detached` или `@concurrent`-фабрики (`[Swift 6.2+]`).
2. **`save()` внутри цикла:**
   - Вызов `try modelContext.save()` на каждой итерации импорта/синхронизации вызывает SQLite `fsync` на каждую строку (деградация на 2–3 порядка). Батчируйте сохранения (например, раз в 500–1 000 записей или один раз по завершении батча).
3. **Неограниченные выборки на главном потоке:**
   - `@Query` или `FetchDescriptor` без `fetchLimit`, без `#Predicate` (фильтрация всей таблицы уже в памяти Swift!) и без `#Index` (`[iOS 18+]`) по полям фильтрации/сортировки на растущих таблицах.

## 2. CoreData `[All iOS]`

1. **Тяжёлые выборки и записи на `viewContext` (`mainQueueConcurrencyType`):**
   - Массовый импорт/обновление/удаление записей через `viewContext` вместо `container.newBackgroundContext()` / `performBackgroundTask`.
   - `NSFetchRequest` на больших таблицах без `fetchBatchSize` (обычно 20–50) и без `propertiesToFetch` / `resultType` при чтении только превью-полей.
2. **N+1 Relationship Faulting:**
   - Перебор списка `NSManagedObject` в ячейках или цикле с обращением к не предзагруженной связи (`object.items.count`) без `relationshipKeyPathsForPrefetching` → отдельный SQLite-запрос на каждый элемент.
3. **`context.save()` в цикле:** та же проблема `fsync` на каждую строку.

## 3. GRDB / SQLite `[All iOS]`

1. **Отсутствие транзакционного батчинга:** многократные одиночные `INSERT`/`UPDATE` вне единого `dbQueue.write { db in ... }` / `dbPool.write { db in ... }` (каждая запись — отдельная транзакция + `fsync`).
2. **Блокирующие чтения на главном потоке:** синхронные тяжёлые `dbQueue.read` / `dbPool.read` на `@MainActor` (в `dbQueue` чтение дополнительно блокируется активной фоновой записью — при тяжёлой конкурентной нагрузке нужен `DatabasePool` в WAL-режиме и асинхронное чтение).
3. **Полное сканирование таблиц (Full Table Scan):** регулярные `WHERE`/`ORDER BY`/`JOIN` по неиндексированным колонкам растущих таблиц (проверьте миграции схемы).

## 4. Декодирование и маппинг BDUI / JSON `[All iOS]`

1. **Декодинг и трансформация больших BDUI-деревьев на `@MainActor`:**
   - Вызов `JSONDecoder().decode(BDUIScreenResponse.self, from: data)` + рекурсивный обход и маппинг десятков/сотен виджетов прямо внутри `@MainActor ViewModel` или `View` при открытии экрана / пагинации.
   - На `[iOS 15–26]` выносится в фоновый `actor`/сервис (на `[Swift 6.2+]` с `SE-0461` — явно с `@concurrent`).
2. **Повторное создание `JSONDecoder` / `DateFormatter` внутри циклов декодинга:**
   - Создание `ISO8601DateFormatter()` или нового `JSONDecoder()` внутри `init(from:)` на каждом элементе массива из N виджетов/строк.
3. **Лишние проходы сериализации (double decode / `JSONSerialization` → `Data` → `JSONDecoder`):**
   - Перекодирование поддерева каждого виджета BDUI через `JSONSerialization.data` + новый `JSONDecoder` в цикле там, где достаточно декодировать напрямую через `Decoder` / `KeyedDecodingContainer`.

## 5. Обязательная трассировка

Укажите: (1) место вызова и поток/актёр исполнения, (2) объём данных/цикл (`N` элементов, размер БД/BDUI-ответа), (3) конкретную операцию I/O или декодинга, (4) минимальное исправление, совместимое с `ios_min` и текущим стеком persistence проекта.
