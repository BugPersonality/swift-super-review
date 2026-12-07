# Swift Super Review

**Read-only, proof-by-trace код-ревью плагин для OpenAI Codex CLI и Codex App**, созданный специально под **Swift / iOS** (`SwiftUI`, `UIKit`-гибрид, `BDUI` / Server-Driven UI, `iOS 15–27`, `Swift 5.9–6.4`).

Построен по принципам zero-runtime (без своих MCP-серверов, демонов и npm-зависимостей): единая точка входа `$swift-review` сначала профилирует ваш проект и задачу (Phase 0), затем запускает независимых профильных Readers и прогоняет каждую находку через **слепой 5-линейный Challenger**, который отсекает галлюцинации, чужую архитектуру и API выше вашего минимального iOS-таргета.

---

## Ключевые особенности

- **100% Swift / iOS:** никаких чужих языков, лишних адаптеров и шума.
- **Жёсткий Target Lock (`iOS 15–27`, `Swift 5.9–6.4`):** Phase 0 читает реальные манифесты сборки (`Package.swift`, `Tuist`, `XcodeGen`, `.xcodeproj`, `.xcconfig`, `Podfile`, `Bazel`), извлекает `ios_min` и различает три состояния флагов конкурентности (`explicit_on` / `explicit_off` / `unset_inherited`) для `SWIFT_APPROACHABLE_CONCURRENCY` и `SWIFT_DEFAULT_ACTOR_ISOLATION`. На проектах с `ios_min: 15.0` или `16.0` **все** iOS 17+ API (`@Observable`, `ScrollPosition`, Liquid Glass, `Observations`, `@State`-макрос) строго заблокированы.
- **По-модульная адаптация (без догматизма):** один репозиторий может совмещать `BDUI`, нативный `SwiftUI` (MV / MVVM / TCA / кастом) и `UIKit`-гибрид. Профиль строится отдельно для каждой затронутой папки по приоритету: `.super-review/profile.md` → `AGENTS.md`/`ARCHITECTURE.md` → `.swiftlint.yml`/`.swiftformat` → 3–5 свежих соседних файлов.
- **Прицельная ловля «выдумок AI»:**
  - *AI Slop & Deletion Test:* протоколы ради одной реализации, лишние прокладки, непрошенные правки вне задачи, `try?` и `@unchecked Sendable` ради заглушения ошибок.
  - *Велосипед vs Blast Radius:* поиск готовых компонентов в `DesignSystem`/`CoreUI`/`BDUI/Core` с точным путём и проверка всех вызовов, если PR трогает общий компонент.
  - *Гигиена View:* бизнес-логика, форматирование и лишний `@State` внутри `SwiftUI View` в сравнении с соседними экранами модуля.
- **Слепой 5-линейный Challenger:** получает только очищенные claims + код + `Project Profile` (без рассуждений Reader-а) и обязан отклонить (`falls`) любую находку с ошибкой трассировки, API выше `ios_min`, навязыванием чужой архитектуры или дублированием `SwiftLint`/`SwiftFormat`.
- **Наследование модели сессии Codex:** никакой зашитой модели — все дочерние агенты используют текущую модель и reasoning effort вашей сессии Codex CLI / Codex App.
- **Русский отчёт по умолчанию** (термины, пути, символы и Swift-сниппеты на английском; по явному запросу переключается на английский).

---

## Состав плагина (навыки)

| Навык | Назначение | Режим |
| :--- | :--- | :--- |
| **`$swift-review`** | **Основная единая точка входа.** Полное ревью PR/диффа: Phase 0 + 4 базовые линзы + условные Perf/Tests + зонные профили (`bdui`, `native-swiftui`, `uikit-hybrid`) + Blind Challenger. | Read-only |
| **`$swift-defects`** | Глубокий точечный аудит багов, крашей, утечек памяти/`Task`, actor reentrancy, lifecycle и BDUI-декодинга. | Read-only |
| **`$swift-design`** | Глубокий аудит архитектуры, оверинжиниринга, переиспользования и blast radius общих компонентов. | Read-only |
| **`$swift-perf`** | Глубокий аудит производительности SwiftUI/iOS: инвалидации `body`, `List` vs `LazyVStack`, декодирование картинок, SwiftData `@ModelActor`/CoreData/GRDB, main-thread нагрузка. | Read-only |
| **`$swift-tests`** | Аудит `XCTest` и `Swift Testing`: «тесты для галочки», async-флаки, уважение фреймворка репо, запрет Exit Tests на iOS Simulator/Device. | Read-only |
| **`$swift-profile-init`** | Опциональный генератор/обновитель `.super-review/profile.md` по текущему проекту. Показывает черновик и записывает файл **только после вашего подтверждения**. | Write `.super-review/profile.md` only |

---

## Установка и запуск в Codex CLI и Codex App

> Требуется установленный **Codex CLI** или **Codex App**. Для пересборки/валидации самого репозитория плагина достаточно **Node.js ≥ 22.6** (внешние npm-пакеты не нужны).

### Вариант 1: Установка как локального плагина Codex (Codex App и Codex CLI)

В репозитории уже подготовлены стандартные манифесты `.codex-plugin/plugin.json` и `.agents/plugins/marketplace.json`.

1. Клонируйте репозиторий локально (например, в `~/tools/swift-super-review`):
   ```bash
   git clone <URL_вашего_репозитория> ~/tools/swift-super-review
   ```
2. **В Codex App:**
   - Откройте **Plugins / Marketplace → Add Local Plugin / Marketplace** и укажите путь `~/tools/swift-super-review`.
   - Включите плагин **Swift Super Review**.
3. **В Codex CLI:**
   - Зарегистрируйте плагин/маркетплейс из `~/tools/swift-super-review` через меню плагинов Codex (`/plugins`) либо подключите навыки напрямую в пользовательскую директорию навыков (Вариант 2 ниже — работает в любой версии CLI мгновенно).

### Вариант 2: Быстрое подключение навыков напрямую в `~/.codex/skills`

Подходит для мгновенного запуска в **Codex CLI** и **Codex App** во всех проектах без доп. настройки:

```bash
mkdir -p ~/.codex/skills
for s in ~/tools/swift-super-review/skills/*; do
  ln -sfn "$s" ~/.codex/skills/"$(basename "$s")"
done
```

После этого перезапустите сессию Codex (или откройте новый чат) — навыки `$swift-review`, `$swift-defects`, `$swift-design`, `$swift-perf`, `$swift-tests` и `$swift-profile-init` станут доступны по явному вызову.

### Примеры запуска

**Локальные изменения (unstaged + staged):**
```text
$swift-review проверь мои текущие локальные изменения
```

**PR или ветка с фокусом:**
```text
$swift-review проверь diff относительно main, фокус: ai-slop и reuse
```

**Неинтерактивный запуск в `codex exec`:**
```bash
codex exec '$swift-review проверь git diff origin/main...HEAD'
```

**Точечные проверки:**
```text
$swift-defects проверь PR #418 на утечки Task и баги BDUI-декодинга
$swift-perf проверь экран CatalogFeedView на лишние перерисовки и работу со списком
$swift-design проверь правки в Modules/DesignSystem на blast radius
$swift-tests проверь новые тесты в CheckoutTests
```

---

## Работа с контекстом задачи: ваш MCP и FFD-документы

Сам плагин **не ставит и не запускает никаких MCP-серверов**. Но если в вашей сессии Codex уже подключён MCP (например, Jira, Linear, YouTrack, GitHub, Notion, Confluence), оркестратор `$swift-review` в **Phase 0** выполнит **только read-вызов** для получения описания задачи и критериев приёмки.

**1. Передача тикета через ваш подключённый MCP:**
```text
$swift-review проверь diff относительно develop по задаче IOS-1422 (прочитай тикет через мой MCP)
```

**2. Передача FFD / спецификации файлом или текстом:**
```text
$swift-review проверь текущие изменения по FFD docs/ffd/checkout-promo.md
```

**3. Режим `diff-only` (без тикета и FFD):**
Если задачу не передавать, Phase 0 автоматически включает `task_source: diff-only` — ревьюер **не додумывает** бизнес-требования и проверяет баги, внутреннюю связность кода, переиспользование и гигиену модуля.

---

## Настройка `.super-review/profile.md` (опционально)

Всё работает автоматически и без профиля, но в больших гетерогенных iOS-проектах (где рядом живут `BDUI`, `SwiftUI MVVM`, `TCA`, легаси `UIKit` и несколько общих UI-модулей) один короткий файл `.super-review/profile.md` делает Phase 0 мгновенным и безошибочным.

Сгенерировать его можно прямо в вашем iOS-репозитории:
```text
$swift-profile-init
```
Навык просканирует манифесты сборки, линтеры и папки модулей, покажет вам компактный черновик (30–50 строк) и запишет `.super-review/profile.md` только после вашего одобрения.

Пример готового профиля для гибридного iOS 15/16 проекта (SPM + Tuist + BDUI + Native SwiftUI + UIKit + DesignSystem) лежит в [examples/profile-bdui-hybrid.md](examples/profile-bdui-hybrid.md).

---

## Разработка и проверка плагина

Общие правила живут в одном месте — `shared/*.md`. Скрипт сборки копирует их в `skills/<skill>/references/shared/` и синхронизирует версию из `package.json` в `.codex-plugin/plugin.json` и `.agents/plugins/marketplace.json`.

```bash
# 1. Собрать shared/ -> skills/*/references/shared/ и синхронизировать манифесты
npm run build

# 2. Проверить схемы, ссылки, отсутствие дрифта shared/, хардкода моделей и чужих языков
npm run validate

# 3. Запустить контрактные тесты
npm test
```

> **Правило:** никогда не редактируйте файлы внутри `skills/*/references/shared/` вручную — меняйте источник в `shared/` и запускайте `npm run build`.

---

## Как запушить плагин в личный GitHub-репозиторий

Репозиторий уже инициализирован с веткой `main`. Чтобы сохранить его в свой GitHub:

### Через GitHub CLI (`gh`)
```bash
cd /path/to/swift-super-review

# Проверка перед первым коммитом
npm run build && npm run validate && npm test

# Первый коммит
git add .
git commit -m "feat: initial swift-super-review Codex plugin"

# Создать приватный (или --public) репозиторий и запушить
gh repo create swift-super-review --private --source=. --remote=origin --push
```

### Или вручную через HTTPS/SSH
1. Создайте пустой репозиторий `swift-super-review` на GitHub (без README и `.gitignore`).
2. Выполните:
   ```bash
   cd /path/to/swift-super-review
   npm run build && npm run validate && npm test
   git add .
   git commit -m "feat: initial swift-super-review Codex plugin"
   git remote add origin git@github.com:<ВАШ_ЛОГИН>/swift-super-review.git
   git push -u origin main
   ```

---

## Лицензия и благодарности

Лицензия: [MIT](LICENSE). Архитектурные идеи read-only многопроходного ревью и слепого Challenger вдохновлены [Dankosik/super-review](https://github.com/Dankosik/super-review) — подробности в [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
