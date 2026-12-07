<p align="center">
  <img src="assets/hero.jpg" alt="Swift Super Review" width="360" />
</p>

# Swift Super Review

**Набор скилов для OpenAI Codex CLI / Codex App и Microsoft FreeHand**, который помогает **писать и ревьюить Swift / iOS код** (`SwiftUI`, `UIKit`-гибрид, `BDUI`) так, чтобы он выглядел как код вашей команды и спокойно проходил MR — без нейрослопа, лишних проверок и советов из недоступных версий iOS.

- **Подстраивается под ваш проект**, а не навязывает чужую архитектуру (`BDUI`, нативный `SwiftUI`, `MVVM`, `TCA`, `UIKit` спокойно живут в одном репо).
- **Уважает ваш минимальный iOS-таргет** (`iOS 15–27`): если в проекте `iOS 15/16`, агент не будет предлагать `@Observable` или фичи из `iOS 18/26`.
- **Учится вашему стилю и причинам возврата MR** — по вашим прошлым коммитам, комментариям коллег из MR и вашим правкам.
- **Ноль следов в рабочем репозитории:** вся память хранится локально на вашем компьютере в `~/.codex/swift-craft/<project-slug>/`. Ни одного лишнего файла и никаких правок `.gitignore` в корпоративном git.

---

## Быстрый старт (1 минута)

Склонируйте репозиторий и подключите скилы сразу в **Codex** и/или **Microsoft FreeHand**:

```bash
git clone https://github.com/BugPersonality/swift-super-review.git ~/tools/swift-super-review

# Поставить сразу в оба инструмента (~/.codex/skills и ~/.freehand/skills):
~/tools/swift-super-review/scripts/install.sh --all

# Или выборочно:
# ~/tools/swift-super-review/scripts/install.sh --codex
# ~/tools/swift-super-review/scripts/install.sh --freehand
```

Откройте новый чат в папке вашего iOS-проекта:
- в **Codex CLI / Codex App** вызывайте через `$`: `$swift-craft`, `$swift-review`, `$swift-learn`;
- в **Microsoft FreeHand** вызывайте через `/`: `/swift-craft`, `/swift-review`, `/swift-learn` *(общая память `~/.codex/swift-craft/<project-slug>/` работает в обоих инструментах!)*.

Чтобы обновиться позже, достаточно одной команды: `git -C ~/tools/swift-super-review pull`.

<details>
<summary>Подключение к Microsoft FreeHand (подписка ChatGPT / Codex + MCP)</summary>

1. Установите `freehand-ai` и войдите через свою подписку ChatGPT Plus / Pro (Codex):
   ```bash
   pip install freehand-ai   # или: curl -LsSf https://raw.githubusercontent.com/microsoft/FreeHand/main/install.sh | sh
   freehand login            # браузерный OAuth-вход (токены сохраняются в ~/.freehand/auth.json)
   ```
2. При необходимости подключите рабочий MCP через `freehand mcp` и запускайте `freehand` в корне iOS-репозитория.
3. В FreeHand плагин автоматически переключается на `freehand-harness.md`: спавнит параллельных Readers, слепого Challenger-а и De-Slop Simplifier-а через `freehand -p`, чистит сырые логи в редактируемой истории и сверяет `git status` до/после ревью.

> ⚠️ **Безопасность:** FreeHand — альфа-инструмент **без встроенного sandbox** (`bash` запускается с правами вашего пользователя). Используйте его только в доверенных рабочих репозиториях (и держите `Spec Gate` включённым).

</details>

<details>
<summary>Альтернативный способ: установка как локального плагина в Codex App / CLI</summary>

В репозитории уже подготовлены манифесты `.codex-plugin/plugin.json` и `.agents/plugins/marketplace.json`.

- **Codex App:** откройте **Plugins / Marketplace → Add Local Plugin / Marketplace**, выберите папку `~/tools/swift-super-review` и включите **Swift Super Review**.
- **Codex CLI:** добавьте локальный маркетплейс из `~/tools/swift-super-review` через `/plugins`.

</details>

---

## 3 главные команды на каждый день

В обычной работе достаточно помнить всего три команды:

| Команда | Зачем нужна | Пример запуска |
| :--- | :--- | :--- |
| **`$swift-craft`** | **Писать код** в стиле проекта и без выдумок | `$swift-craft сделай BDUI-виджет промо-баннера по тикету IOS-1422` |
| **`$swift-review`** | **Проверить свой дифф или PR** перед MR | `$swift-review проверь мои изменения относительно develop` |
| **`$swift-learn`** | **Научить агента** вашему стилю и правилам MR | `$swift-learn` *(или `bootstrap` / `from-mr` / `запомни ...`)* |

### Как выглядит обычный рабочий цикл

1. **Один раз в начале работы с проектом** обучите память на своих коммитах и прошлых MR:
   ```text
   $swift-learn bootstrap
   $swift-learn from-mr
   ```
2. **Пишете новую фичу через `$swift-craft`:**
   - Агент сначала открывает ваш живой файл-эталон, проверяет готовые компоненты `DesignSystem` / `BDUI/Core` и показывает короткий **чертёж на 10–15 строк ДО кода** (какие файлы создаёт, что переиспользует, какие общие файлы **не трогает** и какие есть допущения).
   - После вашего «ок» пишет код, сам прогоняет локальный `swiftlint` / `swiftformat` по изменённым файлам и отдельным чистым проходом вырезает лишние `guard`, обёртки и переусложнённые модели.
3. **Проверяете изменения перед MR через `$swift-review`:**
   - Работает в режиме **read-only** (код не трогает).
   - Ловит реальные баги, выдумки AI, велосипеды (с точным путём готового компонента), опасные правки общих модулей, бизнес-логику во `View` и нарушения ваших правил.
   - Каждая находка проходит через **слепого Challenger-а**, который выкидывает галлюцинации, вкусовщину и советы выше вашего `ios_min`.
4. **Закрепляете правки через `$swift-learn`:**
   - Если поправили что-то руками до коммита — вызовите `$swift-learn`, чтобы агент запомнил паттерн.
   - Если дописали поправку прямо в чате после `$swift-review` или `$swift-craft` — агент сам предложит сохранить её одной строкой в память.

---

## Как устроено самообучение (`$swift-learn`)

| Команда | Когда запускать | Что делает |
| :--- | :--- | :--- |
| **`$swift-learn bootstrap`** | 1 раз на старте проекта | Сканирует **только ваши** прошлые коммиты (`git log --author`), выбирает эталонные файлы и собирает стартовые правила. |
| **`$swift-learn from-mr`** | 1 раз + периодически | Вытаскивает повторяющиеся принятые замечания коллег из прошлых MR (через ваш GitLab/GitHub/Bitbucket MCP, `glab`/`gh` или вставленный текст). |
| **`$swift-learn`** | После ручных правок за AI | Сравнивает «что написал AI vs как вы поправили руками» и предлагает 1–3 коротких правила. |
| **`$swift-learn запомни: ...`** | В любой момент в чате | Сразу сохраняет конкретное правило (например: *«для DTO один `Response` + `private extension`, а не 6 структур»*). |
| **`$swift-learn compact`** | Раз в пару недель | Убирает дубли, битые пути эталонов, конфликты между правилами и устаревшие записи. |

### Где хранится память

Всё лежит локально у вас на машине (отдельно для каждого репозитория):

```text
~/.codex/swift-craft/<project-slug>/
├── profile.md           # iOS-таргет, сборка (SPM / Tuist / XcodeGen / Xcode), зоны модулей
├── exemplars.md         # Ссылки на ваши лучшие живые файлы-эталоны в проекте
├── taste-rules.md       # Короткие позитивные правила по тегам и маскам файлов (applies_to:)
├── components-index.md  # Каталог готовых компонентов DesignSystem / SharedUI / BDUI
└── gotchas.md           # Неочевидные грабли проекта и частые причины возврата MR
```

- Плагин ничего не записывает без вашего подтверждения — сначала всегда показывает короткий черновик на русском.
- Если памяти ещё нет, `$swift-review` и `$swift-craft` всё равно работают сразу (ориентируясь на манифесты, линтеры и 3–5 соседних файлов).
- Посмотреть живые примеры: [examples/taste-rules-example.md](examples/taste-rules-example.md) и [examples/profile-bdui-hybrid.md](examples/profile-bdui-hybrid.md).

---

## Работа с задачами (ваш MCP и FFD)

Плагин не ставит свои MCP-серверы, но умеет **читать** тикеты через MCP, который уже подключён у вас в Codex (Jira, YouTrack, Linear, GitHub, GitLab, Notion), или из локального FFD-файла:

```text
# Задача через ваш подключённый MCP
$swift-review проверь diff относительно develop по тикету IOS-1422 (прочитай задачу через мой MCP)

# Спецификация файлом
$swift-craft реализуй экран промокода по FFD docs/ffd/promo-details.md

# Фокус только на конкретной проблеме
$swift-review проверь текущие изменения, фокус: ai-slop и reuse
```

Если тикет не передавать, ревью работает в режиме `diff-only` и не додумывает бизнес-требования.

---

## Дополнительные точечные команды

Нужны не каждый день — используйте, когда хочется глубоко проверить только одну область:

- **`$swift-defects`** — глубокий поиск багов, крашей, утечек памяти/`Task`, проблем конкурентности и BDUI-декодинга.
- **`$swift-design`** — архитектура, границы модулей, оверинжиниринг и проверка blast radius общих компонентов.
- **`$swift-perf`** — тормоза SwiftUI: лишние перерисовки `body`, `List` vs `LazyVStack`, картинки, main thread, SwiftData / CoreData / GRDB.
- **`$swift-tests`** — аудит `XCTest` и `Swift Testing` (ловит «тесты для галочки» и async-флаки; помнит, что Exit Tests не работают на iOS).
- **`$swift-profile-init`** — отдельно создать/обновить `profile.md` (по умолчанию в `~/.codex/swift-craft/<project-slug>/profile.md`; с флагом `--in-repo` — в `.super-review/profile.md` для команды).

---

<details>
<summary>Как это устроено под капотом (защита от нейрослопа и деградации памяти)</summary>

- **Dual-Harness (Codex + FreeHand):** один и тот же набор из 8 навыков и одна общая память стиля работают в Codex CLI/App (`codex-harness.md`) и Microsoft FreeHand (`freehand-harness.md` с параллельными `freehand -p` воркерами, самоочисткой истории и Read-Only `git status` guard).
- **Zero-runtime и наследование модели:** чистые Markdown-инструкции без демонов и npm-зависимостей; все сабагенты наследуют вашу текущую модель и effort в Codex или `~/.freehand/config.json` (никакого хардкода моделей).
- **Утвердительные правила (*Affirmative Reflex*):** в `taste-rules.md` хранятся только позитивные Swift-сниппеты (без многострочных блоков плохого кода), чтобы не срабатывал эффект «розового слона» в attention модели.
- **Правило системной границы:** валидация и `.unknown`-фоллбэки ставятся на внешних границах (BDUI/API JSON, диплинки, ввод пользователя); внутри слоёв приложение доверяет типам Swift без лишних `guard`/`if`.
- **Изолированный `De-Slop / Code-Simplifier`:** в `$swift-craft` на нетривиальных диффах (`> ~50` LOC) запускается свежий субагент без истории генерации, чья единственная задача — упрощать и удалять лишнее.
- **Гигиена памяти:** лимит 10–12 правил на тег, привязка к маскам путей (`applies_to:`), перекрёстная проверка конфликтов между тегами, дата `added: YYYY-MM` для отзыва устаревших правил и точечные обновления без перезаписи файла целиком.
- **Автоматическая адаптация к сборке:** сам понимает `SPM`, `Tuist`, `XcodeGen`, `.xcodeproj` / `.xcconfig`, `CocoaPods` и `Bazel`, а также локальные `SwiftLint` / `SwiftFormat` / `swift-format`.

</details>

<details>
<summary>Для тех, кто дорабатывает сам плагин (build, validate, tests)</summary>

Требуется только **Node.js ≥ 22.6** (внешние пакеты и `npm install` не нужны). Общие модули лежат в `shared/*.md` и раскладываются во все 8 навыков скриптом сборки:

```bash
npm run build     # синхронизирует shared/ -> skills/*/references/shared/ и версии манифестов
npm run validate  # проверяет схемы, ссылки, отсутствие дрифта, хардкода моделей и /Users/
npm test          # запускает контрактные тесты
```

> Не редактируйте файлы внутри `skills/*/references/shared/` вручную — меняйте исходники в `shared/` и запускайте `npm run build`.

</details>

---

## Лицензия и благодарности

Лицензия: [MIT](LICENSE).  
Архитектурные идеи read-only многопроходного ревью и слепого Challenger вдохновлены [Dankosik/super-review](https://github.com/Dankosik/super-review) — подробности в [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
