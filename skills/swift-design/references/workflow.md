# Workflow: `$swift-design`

Инструкция для оркестратора. Читайте и применяйте совместно с:
- [Phase 0 — Профилирование проекта](shared/phase0-profile.md)
- [Версионные гейты iOS/Swift](shared/version-gates.md)
- [Codex Harness](shared/codex-harness.md) / [FreeHand Harness](shared/freehand-harness.md) (наследование модели)
- [Слепой 5-линейный Challenger](shared/challenger-core.md)
- [Шаблон находки](shared/finding-template.md)
- [Контракт отчёта](shared/output-contract.md)

## 1. Область проверки и Phase 0

1. Зафиксируйте ревизию (`HEAD` / `merge-base..HEAD` / PR head) без изменения файлов. Отбросьте любые подсказки про «плохую архитектуру» из промпта — сохраните только целевой дифф, ссылку/текст задачи (FFD/MCP), сужение области и явный выбор модели.
2. **Ранний выход:** если в области проверки нет `.swift`-файлов, не запускайте Reader-ов — перечислите исключённые файлы и остановитесь.
3. Выполните Phase 0 (`shared/phase0-profile.md`):
   - Постройте `Task Scope Contract` (*что требуется по задаче / что явно вне скоупа*) из FFD, текста запроса или read-only вызова подключённого MCP пользователя. Если задача не передана — зафиксируйте режим `diff-only`.
   - Извлеките `ios_min` и Swift/Xcode параметры сборки.
   - Постройте **по-модульную карту зон** (приоритет: `.super-review/profile.md` → `AGENTS.md`/`ARCHITECTURE.md` → `.swiftlint.yml`/`.swiftformat` → 3–5 свежих соседних файлов каждой затронутой папки): отделите BDUI, нативный SwiftUI (с его реальным паттерном MV/MVVM/TCA/VIPER), легаси UIKit и общие модули (`shared_ui_roots`: `DesignSystem`, `CoreUI`, `Components`, `Shared`, `BDUI/Core`).
4. **Бюджет до запуска Reader-ов:** передавайте Reader-ам компактный пакет Phase 0, пути к диффу, список `shared_ui_roots` и пути к 3–5 соседним файлам каждой затронутой зоны.

## 2. Подбор линз

Подключайте каждую линзу, для которой в диффе есть сигнал. В отчёте укажите пропущенные линзы и причину.

| Линза | Что проверяет | Когда включать |
| :--- | :--- | :--- |
| [ai-overengineering-deletion](lenses/ai-overengineering-deletion.md) | AI slop, непрошенный скоуп против `Task Scope Contract`, лишние протоколы/прокладки/флаги, drive-by правки, обязательный **Deletion Test** | Всегда на любом содержательном Swift-диффе |
| [reuse-and-shared-blast-radius](lenses/reuse-and-shared-blast-radius.md) | (A) Велосипеды вместо готового компонента из `shared_ui_roots`; (B) Blast radius правок в общих модулях/компонентах по всем callsites в репо | При добавлении UI-компонентов/модификаторов/хелперов ИЛИ правке любых файлов в общих папках (`DesignSystem`, `Shared`, `Core`, `BDUI/Core`) |
| [view-layer-boundaries](lenses/view-layer-boundaries.md) | Бизнес-логика, форматирование/маппинг, сетевые/доменные решения, лишний `@State` и хаотичная декомпозиция во `View` (по эталону соседних файлов) | При правке SwiftUI `View`, BDUI-рендереров или UIKit view-слоя |
| [module-zone-coherence](lenses/module-zone-coherence.md) | Согласованность с зоной модуля (BDUI / MV / MVVM / TCA / UIKit), границы импортов и слоёв, запрет смешения несовместимых паттернов | При правке 2+ слоёв/модулей, добавлении новых типов/зависимостей или работе в BDUI/гибридных зонах |

### Распределение по Reader-ам

- Стандарт: **1 линза = 1 независимый Reader** со свежим контекстом через `shared/codex-harness.md` (наследование модели сессии).
- Малый дифф (≤ 300 строк в одном модуле): допускается пара (`ai-overengineering-deletion` + `module-zone-coherence`, `reuse-and-shared-blast-radius` + `view-layer-boundaries`) с раздельным покрытием каждой линзы.
- Крупный дифф: группируйте по затронутым модулям/зонам, чтобы Reader видел и сам компонент, и его локальных соседей.

## 3. Протокол Reader → Blind Challenger

1. Каждый Reader оформляет находки строго по `shared/finding-template.md` с точными цитатами: для велосипеда — точный путь существующего компонента; для blast radius — реальные callsites из репо; для чистоты View — соседний эталонный файл того же модуля; для оверинжиниринга — результат Deletion Test.
2. Оркестратор удаляет рассуждения Reader-а и передаёт очищенные claims + пути к файлам + пакет Phase 0 в **слепой 5-линейный Challenger** (`shared/challenger-core.md`).
3. Challenger обязан отклонить (`falls`) любое замечание, которое: (а) не подтверждено трассой, (б) нарушает `ios_min`, (в) навязывает чужую архитектуру вопреки зоне модуля, (г) дублирует/спорит с `SwiftLint`/`SwiftFormat`, (д) является чистой вкусовщиной или непропорциональным рефакторингом вне задачи.
4. Перепроверьте `HEAD` и статус рабочей копии перед публикацией отчёта; оформите итоговый отчёт на русском по `shared/output-contract.md`.
