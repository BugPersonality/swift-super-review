# Swift Super Review

**Swift-only плагин для OpenAI Codex CLI и Codex App**, объединяющий **proof-by-trace код-ревью**, **spec-gated разработку в вашем стиле (`$swift-craft`)** и **самообучаемую локальную память стиля без следов в рабочем репозитории (`$swift-learn`)** для `SwiftUI`, `UIKit`-гибридов и `BDUI` / Server-Driven UI (`iOS 15–27`, `Swift 5.9–6.4`).

Построен по принципам zero-runtime (без своих MCP-серверов, демонов и npm-зависимостей): все навыки опираются на единое ядро Phase 0 (`ios_min` Hard Target Lock, флаги Swift Concurrency, по-модульные зоны), опциональную внешнюю память `~/.codex/swift-craft/<project-slug>/` и **слепой 5-линейный Challenger**, который отсекает галлюцинации, чужую архитектуру и API выше вашего минимального iOS-таргета.

---

## Ключевые особенности

- **100% Swift / iOS:** никаких чужих языков, лишних адаптеров и шума.
- **Замкнутый цикл обучения под прохождение командных MR без следов в корпоративном репо:**
  `$swift-learn bootstrap` / `$swift-learn from-mr` → `$swift-craft` → `$swift-review` → `$swift-learn` (плюс авто-захват доп. замечаний из чата через **Inline Compound Hook**)
  Вся личная память проекта (`profile.md`, `exemplars.md`, `taste-rules.md`, `components-index.md`, опциональный `gotchas.md`) живёт **строго вне рабочего репозитория** — в `~/.codex/swift-craft/<project-slug>/`. Ни одного лишнего файла и ни одной правки `.gitignore` в рабочем git-репо.
- **Жёсткий Target Lock (`iOS 15–27`, `Swift 5.9–6.4`):** Phase 0 читает реальные манифесты сборки (`Package.swift`, `Tuist`, `XcodeGen`, `.xcodeproj`, `.xcconfig`, `Podfile`, `Bazel`), извлекает `ios_min` и различает три состояния флагов конкурентности (`explicit_on` / `explicit_off` / `unset_inherited`) для `SWIFT_APPROACHABLE_CONCURRENCY` и `SWIFT_DEFAULT_ACTOR_ISOLATION`. На проектах с `ios_min: 15.0` или `16.0` **все** iOS 17+ API (`@Observable`, `ScrollPosition`, Liquid Glass, `Observations`, `@State`-макрос) строго заблокированы.
- **По-модульная адаптация и теговая загрузка памяти (без догматизма):** один репозиторий может совмещать `BDUI`, нативный `SwiftUI` (MV / MVVM / TCA / кастом) и `UIKit`-гибрид. Контекст резолвится по строгому приоритету:
  `~/.codex/swift-craft/<project-slug>/` → опциональный `.super-review/profile.md` → `AGENTS.md`/`ARCHITECTURE.md` → `.swiftlint.yml`/`.swiftformat` → 3–5 свежих соседних файлов.
  Из `taste-rules.md` подгружаются **только теги, совпадающие с файлами задачи** (`[dto]`, `[bdui-widget]`, `[swiftui-view]`, `[uikit-hybrid]`, `[architecture]`, `[reuse]`, `[scope]`, `[naming]`, `[tests]`), с жёстким бюджетом **≤ 10–12 правил на тег**.
- **Прицельная борьба со «слопом» и переусложнением (и при написании, и при ревью):**
  - *Spec Gate с явными допущениями (`$swift-craft`, Karpathy Think Before Coding):* короткий план на 10–15 строк с выбранным Golden Exemplar, готовыми компонентами из `DesignSystem`/`SharedUI`, явными допущениями и списком файлов, которые **не трогаем**.
  - *System Boundary Rule (Trust Internal Code):* валидация и `.unknown`-фоллбэки ставятся **строго на внешних границах** (BDUI/API JSON, диплинки, ввод пользователя, миграции); внутри `View` / `ViewModel` / `Mapper` доверяем типам Swift без параноидальных `guard`/`if`.
  - *Автоматический Verify Harness + изолированный `De-Slop / Code-Simplifier` (`$swift-craft`):* сам прогоняет локальные `swiftlint`/`swiftformat`/`swift-format` по изменённым файлам, а на диффах `> ~50` LOC запускает отдельный чистый проход упростителя (без истории рассуждений генератора — против Self-Conditioning), который **только режет и упрощает** по Снифф-тесту сеньора.
  - *Affirmative Reflex + CMI + ETH Zurich + ACE Micro-Delta (`$swift-learn`):* правила хранятся в утвердительном формате (только позитивный Swift-сниппет, без многострочных `// ❌` блоков — защита от эффекта «розового слона»), проходят перекрёстную проверку конфликтов (CMI) по всем тегам, привязываются узким `applies_to:`, помечаются `added: YYYY-MM` (с отзывом устаревших правил в `compact`) и `source: MR #...`, и обновляются только точечными микро-дельтами.
  - *AI Slop & Deletion Test / Велосипед vs Blast Radius / Гигиена View (`$swift-review`):* ловит протоколы ради 1 реализации, внутренние спекулятивные `guard`/условия, переусложнение моделей, велосипеды (с точным путём аналога), правки общих компонентов и логику/лишний `@State` во `View`.
- **Слепой 5-линейный Challenger:** получает только очищенные claims + код + `Project Profile` (без рассуждений Reader-а). Верифицированные правила из `taste-rules.md` (с совпавшим тегом и соблюдением `ios_min`) признаются авторитетной **Level 2 Policy** (`stands`), а ошибки трассировки, API выше `ios_min`, чужие теги, навязывание чужой архитектуры и дублирование `SwiftLint`/`SwiftFormat` гарантированно отклоняются (`falls`).
- **Наследование модели сессии Codex:** никакой зашитой модели — все дочерние агенты используют текущую модель и reasoning effort вашей сессии Codex CLI / Codex App.
- **Русский язык по умолчанию** (термины, пути, символы и Swift-сниппеты на английском; по явному запросу переключается на английский).

---

## Состав плагина (8 навыков)

| Навык | Назначение | Граница записи |
| :--- | :--- | :--- |
| **`$swift-review`** | **Единая точка входа для ревью.** Полное ревью PR/диффа: Phase 0 + локальная память (`taste-rules.md`/`exemplars.md`/`gotchas.md`, zero-config если нет) + 4 базовые линзы + условные Perf/Tests + зонные профили + Blind Challenger + Inline Compound Hook для ваших доп. замечаний. | Read-only в репо (микро-дельта в `~/.codex/swift-craft/` только по подтверждению) |
| **`$swift-craft`** | **Spec-gated разработка в вашем стиле.** Читает Golden Exemplar, нужные теги/`applies_to:` из `taste-rules.md` и `DesignSystem`/`components-index.md`, показывает 10–15-строчный Spec Gate, пишет код после «ок», сам прогоняет локальный `swiftlint`/`swiftformat` по изменённым файлам + Complexity-Parity self-check. | Код приложения **только после Spec Gate** (ноль конфигов в репо) |
| **`$swift-learn`** | **Самообучаемая память стиля и MR-блокеров.** 5 режимов: `from-diff` (по ручным правкам поверх AI), **`from-mr`** (майнинг принятых комментов коллег из прошлых MR/PR), `bootstrap` (по вашим git-коммитам), `note` (`$swift-learn запомни ...`), `compact` (анти-слоп чистка и бюджет ≤ 10–12 правил/тег). | **Только** `~/.codex/swift-craft/<slug>/` (ACE micro-delta после подтверждения; ноль правок в репо) |
| **`$swift-defects`** | Глубокий точечный аудит багов, крашей, утечек памяти/`Task`, actor reentrancy, lifecycle и BDUI-декодинга. | Read-only |
| **`$swift-design`** | Глубокий аудит архитектуры, оверинжиниринга, переиспользования и blast radius общих компонентов. | Read-only |
| **`$swift-perf`** | Глубокий аудит производительности SwiftUI/iOS: инвалидации `body`, `List` vs `LazyVStack`, декодирование картинок, SwiftData `@ModelActor`/CoreData/GRDB, main-thread нагрузка. | Read-only |
| **`$swift-tests`** | Аудит `XCTest` и `Swift Testing`: «тесты для галочки», async-флаки, уважение фреймворка репо, запрет Exit Tests на iOS Simulator/Device. | Read-only |
| **`$swift-profile-init`** | Генератор/обновитель `profile.md` проекта (система сборки, `ios_min`, флаги Swift, зоны BDUI/SwiftUI/UIKit, `DesignSystem`). Показывает черновик и пишет только после подтверждения. | По умолчанию `~/.codex/swift-craft/<slug>/profile.md` (`.super-review/profile.md` только с `--in-repo`) |

---

## Замкнутый цикл и Zero-Footprint память (`~/.codex/swift-craft/<project-slug>/`)

Вся память хранится локально на вашей машине, отдельно для каждого репозитория (`<project-slug>` = `<sanitized-repo-basename>-<sha256-hash6>` от корня `git rev-parse --show-toplevel`):

```text
~/.codex/swift-craft/<project-slug>/
├── profile.md           # ios_min, система сборки, флаги Swift Concurrency, зоны BDUI/SwiftUI/UIKit
├── exemplars.md         # Ссылки на живые эталонные файлы в рабочем репо + 1–2 строки «почему эталон»
├── taste-rules.md       # Компактные ❌ / ✅ правила по тегам и applies_to: (макс. 10–12 правил/тег)
├── components-index.md  # Каталог готовых компонентов DesignSystem / SharedUI / BDUI/Core (1 строка = 1 компонент)
└── gotchas.md           # Опционально: невыводимые проектные грабли и причины возврата MR (≤ 20 записей)
```

> **Гарантия zero-footprint:** ни `$swift-learn`, ни `$swift-craft`, ни `$swift-review`, ни `$swift-profile-init` (без `--in-repo`) **никогда** не создают файлы конфигурации/памяти и не трогают `.gitignore` внутри корпоративного репозитория. Если папки `~/.codex/swift-craft/<project-slug>/` ещё нет, `$swift-review` и `$swift-craft` автоматически работают в 100% zero-config режиме по манифестам и соседним файлам.

### Как работает замкнутый цикл

1. **Старт на проекте (один раз — по своим коммитам и прошлым MR):**
   ```text
   $swift-learn bootstrap
   $swift-learn from-mr
   ```
   `bootstrap` сканирует **только ваши** прошлые Swift-коммиты (`git log --author=...`), а `from-mr` вытаскивает **принятые повторяющиеся замечания коллег из прошлых MR/PR** (через подключённый GitLab/GitHub/Bitbucket MCP, read-only `glab`/`gh` или вставленные треды) и сохраняет с пометкой `source: MR #...` и `applies_to:` в `~/.codex/swift-craft/<project-slug>/`.
2. **Написание новой фичи или виджета:**
   ```text
   $swift-craft реализуй BDUI-виджет промо-баннера по тикету IOS-1422
   ```
   Открывает подходящий Golden Exemplar, подгружает только нужные теги (`[bdui-widget]`, `[dto]`, `[reuse]`, `[scope]`), проверяет `components-index.md`, показывает 10–15-строчный **Spec Gate** и пишет код только после подтверждения.
3. **Независимое ревью перед PR:**
   ```text
   $swift-review проверь мои текущие локальные изменения по задаче IOS-1422
   ```
   Автоматически проверяет не только баги, Target Lock и AI-slop, но и соответствие активным тегам вашего `taste-rules.md` и эталонам `exemplars.md` через Blind Challenger.
4. **Дообучение на ваших ручных правках (перед коммитом):**
   ```text
   $swift-learn
   ```
   Сравнивает базовый AI-код с тем, что вы поправили руками, отсекает одноразовую бизнес-логику и предлагает 1–3 компактных `❌ / ✅` правила.
   Также в любой момент можно сохранить правило одной фразой или почистить разросшуюся память:
   ```text
   $swift-learn запомни для DTO: не плодить 6 top-level Response, делать 1 корневой Response + private extension
   $swift-learn compact
   ```

Примеры готовых файлов:
- [examples/taste-rules-example.md](examples/taste-rules-example.md) — пример `taste-rules.md` (`[dto]`, `[bdui-widget]`, `[swiftui-view]`, `[reuse]`, `[scope]`).
- [examples/profile-bdui-hybrid.md](examples/profile-bdui-hybrid.md) — пример `profile.md` для гибридного iOS 15/16 проекта (`Tuist` + `SPM` + `BDUI` + `SwiftUI MVVM` + `UIKit` + `DesignSystem`).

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

После этого перезапустите сессию Codex (или откройте новый чат) — все 8 навыков (`$swift-review`, `$swift-craft`, `$swift-learn`, `$swift-defects`, `$swift-design`, `$swift-perf`, `$swift-tests`, `$swift-profile-init`) станут доступны по явному вызову.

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

**Разработка и обучение стилю:**
```text
$swift-learn bootstrap
$swift-craft добавь экран деталей промокода по FFD docs/ffd/promo-details.md
$swift-learn
$swift-learn запомни для BDUI-виджетов: неизвестный тип всегда декодируется в .unknown без краша экрана
$swift-learn compact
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

Сам плагин **не ставит и не запускает никаких MCP-серверов**. Но если в вашей сессии Codex уже подключён MCP (например, Jira, Linear, YouTrack, GitHub, Notion, Confluence), оркестратор `$swift-review` или `$swift-craft` в **Phase 0** выполнит **только read-вызов** для получения описания задачи и критериев приёмки.

**1. Передача тикета через ваш подключённый MCP:**
```text
$swift-review проверь diff относительно develop по задаче IOS-1422 (прочитай тикет через мой MCP)
```

**2. Передача FFD / спецификации файлом или текстом:**
```text
$swift-review проверь текущие изменения по FFD docs/ffd/checkout-promo.md
```

**3. Режим `diff-only` (без тикета и FFD):**
Если задачу не передавать, Phase 0 автоматически включает `task_source: diff-only` — ревьюер **не додумывает** бизнес-требования и проверяет баги, внутреннюю связность кода, переиспользование, ваши `taste-rules.md` и гигиену модуля.

---

## Профиль проекта (`$swift-profile-init`)

Если нужен только быстрый профиль без git-обучения, запустите:
```text
$swift-profile-init
```
Навык просканирует манифесты сборки, линтеры и папки модулей, покажет компактный черновик (35–60 строк) и после вашего одобрения запишет его по умолчанию в **`~/.codex/swift-craft/<project-slug>/profile.md`** (ноль следов в рабочем репо).

Если вы хотите закоммитить профиль для всей команды, передайте явный opt-in:
```text
$swift-profile-init --in-repo
```
Тогда после подтверждения профиль будет сохранён в `.super-review/profile.md` (пример — [examples/profile-bdui-hybrid.md](examples/profile-bdui-hybrid.md)).

---

## Разработка и проверка плагина

Общие правила живут в одном месте — `shared/*.md` (7 модулей). Скрипт сборки копирует их в `skills/<skill>/references/shared/` и синхронизирует версию из `package.json` в `.codex-plugin/plugin.json`, `.agents/plugins/marketplace.json` и `skills/*/SKILL.md`.

```bash
# 1. Собрать shared/ -> skills/*/references/shared/ и синхронизировать манифесты
npm run build

# 2. Проверить схемы, ссылки, отсутствие дрифта shared/, хардкода моделей, /Users/ и чужих языков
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

# Проверка перед пушем
npm run build && npm run validate && npm test

# Коммит
git add .
git commit -m "feat: add swift-craft, swift-learn, and zero-footprint local project memory"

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
   git commit -m "feat: add swift-craft, swift-learn, and zero-footprint local project memory"
   git remote add origin git@github.com:<ВАШ_ЛОГИН>/swift-super-review.git
   git push -u origin main
   ```

---

## Лицензия и благодарности

Лицензия: [MIT](LICENSE). Архитектурные идеи read-only многопроходного ревью и слепого Challenger вдохновлены [Dankosik/super-review](https://github.com/Dankosik/super-review) — подробности в [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
