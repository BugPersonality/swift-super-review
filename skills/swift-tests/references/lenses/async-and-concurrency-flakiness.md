# Линза: Async & Concurrency Flakiness (`async-and-concurrency-flakiness`)

Ищите конкретные механизмы недетерминизма в асинхронных тестах, которые проходят локально на быстром Mac, но падают на перегруженном CI.

## 1. Тайминговые гонки (`Task.sleep`, `asyncAfter`, `usleep`)

- **Антипаттерн «поспим 100 мс и проверим состояние»:**
  - `try await Task.sleep(for: .milliseconds(100))` / `Task.sleep(nanoseconds: ...)` / `DispatchQueue.main.asyncAfter` в расчёте, что фоновый `Task` в ViewModel или Combine-пайплайн успеет завершиться. На медленном CI задача не успевает → случайный красный билд; при завышенном таймауте тесты ползут минутами.
  - **Детерминированные альтернативы:** дождаться явного `Task` handle (или `await sut.load()`), подписаться на `AsyncStream` / Combine publisher / `Observations` (`[iOS 26+]`), внедрить управляемые часы (`Clock` / `TestClock` из `swift-clocks`, если он есть в проекте), либо использовать `XCTestExpectation` + `await fulfillment(of:)` / `confirmation`.
- **Жёсткие зависимости на `Date()` / `Locale.current` / `TimeZone.current`:**
  - Тесты форматирования дат, дедлайнов, TTL кеша или валют без фиксированной даты, `Locale` и `TimeZone` — падают на CI с другой локалью/часовым поясом или в полночь/переход месяца.

## 2. Параллельный запуск в Swift Testing (`[Swift 6.0+]`)

1. **Гонки по общему глобальному состоянию:**
   - Swift Testing запускает `@Test` **параллельно по умолчанию**, даже внутри одного `@Suite`!
   - Если тесты читают и мутируют `UserDefaults.standard`, `URLCache.shared`, `FileManager.default.temporaryDirectory` с фиксированным именем файла, `NotificationCenter.default`, глобальный `URLProtocol` или статический синглтон (`.shared`) без изоляции/DI и без `@Suite(.serialized)` — это гарантированный race condition в CI.
2. **Ошибка области действия `confirmation`:**
   - В отличие от `XCTestExpectation(timeout:)`, функция `await confirmation(expectedCount: N) { confirm in ... }` **НЕ ждёт** асинхронных коллбеков после выхода из своего замыкания!
   - Если внутри `confirmation` лишь запускается fire-and-forget `Task` или ставится коллбек без `await` его завершения внутри блока — тест флакает или падает с `Confirmation was confirmed 0 times`.
3. **`class` вместо `struct` в `@Suite` без причины:**
   - Для `struct` Swift Testing создаёт свежий экземпляр на каждый `@Test`. Использование `class` с мутабельными полями (без реальной нужды в `deinit`) повышает риск утечки состояния между параллельными тестами.

## 3. Утекающие фоновые задачи и XCTest-ловушки

- **Неотменённые бесконечные циклы SUT:** SUT запускает в `init()` или `start()` бесконечный `for await` / `Timer` / реконнект WebSocket, и тест не останавливает/не отменяет его в teardown — задача продолжает жить и мутировать общие ресурсы или моки в соседних тестах.
- **Старые синхронные `wait(for:timeout:)` в `async`-тестах `XCTest`:** вызов блокирующего `wait(for: [exp], timeout: 1)` внутри `func testFoo() async` способен заблокировать кооперативный пул Swift Concurrency и вызвать дедлок — используйте `await fulfillment(of: [exp], timeout: 1)`.

## 4. Обязательная трассировка

Процитируйте: (1) конкретную строку с гонкой (`Task.sleep`, синглтон, `confirmation`, блокирующий `wait`), (2) сценарий переупорядочивания на CI, приводящий к падению, (3) детерминированное исправление в рамках зависимостей и `ios_min` проекта.
