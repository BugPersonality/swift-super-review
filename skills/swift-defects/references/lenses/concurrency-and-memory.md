# Линза: Concurrency & Memory (`concurrency-and-memory`)

Ищите гонки данных, утечки памяти, actor reentrancy, поломки кооперативной отмены и ошибки изоляции потоков. Перед любым замечанием сверьте `swift_language_mode`, `SWIFT_STRICT_CONCURRENCY`, `SWIFT_APPROACHABLE_CONCURRENCY` и `SWIFT_DEFAULT_ACTOR_ISOLATION` из Phase 0.

## 1. Базовые дефекты `[All Swift / iOS 15+]`

1. **Retain cycles в `Task`, Combine и замыканиях:**
   - Сохранение `self.task = Task { ... self.update() }` или бесконечный `for await event in stream { self.handle(event) }` с сильным захватом `self` в `class`/ViewModel/Controller без `[weak self]` и без гарантированной внешней отмены (`deinit` никогда не вызовется).
   - Combine-подписки `.sink { self.x = $0 }` или `.assign(to: \.x, on: self)` (использует сильную ссылку на `self`, в отличие от `.assign(to: &$published)`!) без `[weak self]`.
   - Циклы удержания через `NotificationCenter.addObserver(forName:using:)`, `Timer.scheduledTimer`, коллбеки делегатов/координаторов, хранимые замыкания сервисов.
   - Несохранённый `AnyCancellable` (мгновенная отмена подписки до прихода события) или неаккуратная отмена предыдущего `Task` при перезапуске запроса (гонка «старый ответ перезаписал новый»).
2. **Actor Reentrancy (TOCTOU / cache stampede):**
   - Проверка условия до `await` и запись/мутация после `await` без перепроверки инварианта (`if cache[k] == nil { cache[k] = await fetch(k) }`, проверка баланса/лимита/флага `isLoading` через `await`).
   - Между `await` другой вызов может войти в актёр, пробить проверку и породить дублирующийся сетевой запрос, двойное списание или перезапись актуального состояния устаревшим.
3. **Сломанная кооперативная отмена:**
   - Проглатывание `CancellationError` в широком `catch { state = .error(error) }` или `try?`: экран показывает ложный алерт об ошибке при быстром закрытии или перезапуске `.task(id:)`, либо фоновая операция продолжает мутировать состояние после отмены.
   - Длинные синхронные циклы внутри `async`-функции без `Task.isCancelled` / `try Task.checkCancellation()`.
4. **Небезопасный обход Data-Race Safety:**
   - `@unchecked Sendable` или `nonisolated(unsafe)` на типе/переменной с мутабельным состоянием **без** подтверждённого в коде примитива синхронизации (`NSLock`, `OSAllocatedUnfairLock`, `Mutex` `[iOS 18+]`, serial `DispatchQueue`) и без защищённого инварианта.
   - Злоупотребление `Task.detached`: теряет изоляцию, приоритет, task-locals и структурированную отмену — отмечайте, когда это приводит к утечке выполнения после закрытия экрана или гонке со связанным состоянием.
5. **Нарушение `@MainActor` / главного потока:**
   - Мутация `@Published` свойств (подписанных в SwiftUI), `UIView`/`UIViewController` или `CALayer` из фоновой очереди `DispatchQueue.global`, completion-хендлера `URLSession` или `nonisolated` контекста без переключения на `@MainActor` / `DispatchQueue.main`.
   - Потенциальный дедлок `DispatchQueue.main.sync` или рекурсивного `sync` на одной serial-очереди.

## 2. Версионно-гейтированные проверки (СТРОГО ПО ФЛАГАМ ИЗ PHASE 0!)

- **`[Swift 6.2+]` Раздельный учёт `SWIFT_APPROACHABLE_CONCURRENCY` и `SWIFT_DEFAULT_ACTOR_ISOLATION`:**
  - Если `SWIFT_APPROACHABLE_CONCURRENCY = explicit_on` (включает `SE-0461` `NonisolatedNonsendingByDefault`): обычная `nonisolated async func` **наследует актёр вызывающего кода** и **остаётся на `@MainActor`**. Вызов тяжёлого парсинга/декодинга/криптографии в `nonisolated async func` с `@MainActor` в расчёте на «фоновый поток» без `@concurrent` — реальный дефект (насыщение main-actor).
  - Если `SWIFT_DEFAULT_ACTOR_ISOLATION = MainActor`: **НЕ жалуйтесь** на отсутствие явного `@MainActor` у ViewModel/View; вместо этого проверяйте тяжёлый CPU/IO-код без явного выхода с `MainActor`.
  - Если статус флагов `unset_inherited`: проверяйте по контексту таргета и не выдумывайте ошибки `SE-0461` на проектах Swift 5.x / 6.0 / 6.1!
- **`[Swift 6.2+ / iOS 26+]` `Task.immediate` (`SE-0472`):**
  - Код до первого `await` выполняется синхронно на актёре вызывающего — ловите неожиданную синхронную реентерабельность (мутация состояния внутри `init`/коллбека до возврата управления).
- **`[Swift 6.4+]` `async defer` (`SE-0493`):**
  - Асинхронная очистка ресурса через fire-and-forget `defer { Task { await close() } }`, которая не гарантирует завершение до выхода из функции и допускает гонку при повторном открытии ресурса (когда доступен `defer { await close() }`).

## 3. Обязательная трассировка

Для каждой находки процитируйте: (1) точку создания задачи/подписки/актёра, (2) конкретный путь утечки, гонки или пересечения границы `await`, (3) наблюдаемый отказ (краш, утечка экрана, двойная мутация, ложная ошибка UI).
