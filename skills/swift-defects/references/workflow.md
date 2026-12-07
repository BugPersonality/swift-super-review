# Workflow: `$swift-defects`

Инструкция для оркестратора. Читайте и применяйте совместно с:
- [Phase 0 — Профилирование проекта](shared/phase0-profile.md)
- [Версионные гейты iOS/Swift](shared/version-gates.md)
- [Codex Harness](shared/codex-harness.md) / [FreeHand Harness](shared/freehand-harness.md) (наследование модели)
- [Слепой 5-линейный Challenger](shared/challenger-core.md)
- [Шаблон находки](shared/finding-template.md)
- [Контракт отчёта](shared/output-contract.md)

## 1. Область проверки и Phase 0

1. Зафиксируйте ревизию (`HEAD` / `merge-base..HEAD` / PR head) без изменения рабочей копии. Отбросьте подсказки о «подозреваемых багах» и приоритетах из запроса, оставив только целевой дифф, сужение по файлам/линзам и явное переопределение модели (если указано).
2. **Ранний выход:** если в диффе нет `.swift`-файлов (или релевантных контрактов/схем, влияющих на Swift-декодинг), не запускайте Reader-ов — перечислите исключённые файлы и завершите проверку.
3. Выполните Phase 0 (`shared/phase0-profile.md`):
   - Извлеките `Task Scope Contract` (FFD / описание задачи / read-only вызов подключённого MCP пользователя, либо `diff-only`).
   - Извлеките `ios_min`, `swift_language_mode`, `SWIFT_STRICT_CONCURRENCY`, а также 3-значное состояние (`explicit_on` / `explicit_off` / `unset_inherited`) для `SWIFT_APPROACHABLE_CONCURRENCY` и `SWIFT_DEFAULT_ACTOR_ISOLATION`.
   - Постройте карту зон затронутых модулей (BDUI / Native SwiftUI / UIKit-гибрид / Persistence) и зафиксируйте подключённые линтеры (`SwiftLint`, `SwiftFormat`, `swift-format`).
4. **Бюджет до запуска Reader-ов:** оркестратор не читает целиком все файлы диффа и все линзы до старта Reader-ов — он собирает компактный пакет Phase 0 и передаёт пути.

## 2. Подбор линз

Выбирайте все линзы, чьи сигналы присутствуют в области проверки. В финальном отчёте укажите пропущенные линзы и причину пропуска.

| Линза | Что проверяет | Когда включать |
| :--- | :--- | :--- |
| [state-and-lifecycle](lenses/state-and-lifecycle.md) | Владение состоянием (`@StateObject`/`@ObservedObject`/`@State`), идентичность `ForEach`/`if-else`, `.task`, навигация, `@Environment`, версионно-гейтированные баги iOS 17–27 | Любые SwiftUI `View`, ViewModel/Store, навигация, модификаторы жизненного цикла |
| [concurrency-and-memory](lenses/concurrency-and-memory.md) | Retain cycles в `Task`/Combine/closures, actor reentrancy TOCTOU, проглоченный `CancellationError`, `@unchecked Sendable`, main-thread safety, `SE-0461`/`@concurrent` | `async`/`await`, `Task`, `actor`, `@MainActor`, Combine, `DispatchQueue`, замыкания, `@Sendable` |
| [bdui-and-data-boundaries](lenses/bdui-and-data-boundaries.md) | Краши декодинга BDUI/JSON на неизвестных виджетах/полях, force-unwraps, OOB по серверным массивам, нестабильные backend ID, границы Persistence (`ModelContext`/`NSManagedObject`) | Модули BDUI, `Codable`/DTO/мапперы, парсинг API/диплинков, SwiftData/CoreData/GRDB |
| [uikit-hybrid-safety](lenses/uikit-hybrid-safety.md) | `UIViewRepresentable`/`Coordinator` retain cycles и циклы `updateUIView`, `dismantleUIView`, `UIHostingController` lifecycle/cell reuse, делегаты UIKit, `UISceneDelegate` `[iOS 27+]` | Файлы с `import UIKit`, `UIViewController`, `UIView`, `UIHostingController`, `UIViewRepresentable` |

### Распределение по Reader-ам

- Стандарт: **1 линза = 1 независимый Reader** со свежим контекстом через `shared/codex-harness.md` (модель наследуется от сессии).
- Малый дифф (≤ 300 изменённых строк в одном модуле): допускается парный Reader (`state-and-lifecycle` + `uikit-hybrid-safety`, `concurrency-and-memory` + `bdui-and-data-boundaries`). Парный Reader обязан отчитаться по каждой линзе отдельно.
- Крупный дифф: делите по вертикальным цепочкам вызовов (View → ViewModel/Mapper → Service/Store), чтобы вызывающий и вызываемый код оставались в поле зрения одного Reader-а.

## 3. Протокол Reader → Blind Challenger

1. Каждый Reader возвращает только подтверждённые кодом кандидаты в формате `shared/finding-template.md` (точная цитата строк, трасса, ожидаемое vs фактическое поведение, привязка к `ios_min` / флагам Swift).
2. Оркестратор дедуплицирует пересекающиеся кандидаты, **вырезает рассуждения Reader-а** и отправляет очищенные claims + пути к файлам + пакет Phase 0 в **независимый слепой Challenger** (`shared/challenger-core.md`).
3. Challenger проверяет все 5 линий защиты (трасса, `ios_min`/Swift Target Lock, профиль модуля, отсутствие конфликта с линтером, отсутствие вкусовщины). Кандидаты с вердиктом `falls` отбрасываются.
4. Перед формированием отчёта перепроверьте `HEAD` и статус изменённых файлов в рабочей копии; если дерево менялось во время ревью, отметьте это в отчёте.
5. Сформируйте итоговый отчёт на русском языке по `shared/output-contract.md`.
