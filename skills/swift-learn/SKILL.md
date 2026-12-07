---
name: swift-learn
description: "Self-learning personal Swift/SwiftUI/BDUI style & MR-blocker distiller that learns from your own git history, manual post-AI edits, past MR/PR review comments (from-mr), and inline chat corrections into zero-footprint out-of-repo local memory (~/.codex/swift-craft/<project-slug>/)."
disable-model-invocation: true
metadata:
  version: "1.4.0"
---

# Swift Learn (`$swift-learn`)

**Самообучаемый дистиллятор вашего личного Swift / SwiftUI / BDUI / UIKit стиля и эталонов.** Извлекает компактные, переиспользуемые правила (`❌ / ✅` + короткий Swift-сниппет), ссылки на ваши живые эталонные файлы и индекс готовых компонентов, чтобы `$swift-craft` сразу писал код в вашем стиле, а `$swift-review` проверял правки по вашим правилам без лишнего шума.

## Строгое правило нулевого следа (Zero-Footprint)

- **Запись ТОЛЬКО вне рабочего репозитория:** единственная разрешённая директория для записи и обновлений — `~/.codex/swift-craft/<project-slug>/` (`profile.md`, `exemplars.md`, `taste-rules.md`, `components-index.md`, опциональный `gotchas.md`), резолвинг описан в [локальной памяти проекта](references/shared/project-memory.md).
- **НИКОГДА не создавайте, не редактируйте и не удаляйте файлы внутри рабочего репозитория** — ни исходный код, ни `.gitignore`, ни `.super-review/`, ни `AGENTS.md`, ни `.swiftlint.yml`/`.swiftformat`, ни файлы сборки.
- **Только после подтверждения пользователя (ACE Micro-Delta):** сначала покажите точный черновик / diff предлагаемых изменений на русском языке (с тегами, `applies_to:`, сниппетами и списком отброшенного шума) и запишите в `~/.codex/swift-craft/<project-slug>/` **ТОЛЬКО одобренные пункты**, внося точечные микро-дельты без полной перезаписи файлов памяти.
- **В рабочем репозитории — строго read-only:** не запускайте сборку (`xcodebuild`, `swift build`, `tuist generate`), тесты, `git commit` или переключение веток; допустимы только read-only git/CLI/MCP-запросы и чтение файлов.
- **Анти-слоп, Affirmative Reflex, CMI и ETH Zurich фильтр:** формулируйте правила **утвердительно** (позитивный Swift-сниппет + 1 текстовая строка `❌ Вместо:`, без многострочных блоков плохого кода — защита от эффекта «розового слона»); проверяйте конфликты по всем тегам (CMI), привязывайте локальные правила узким `applies_to:` и ставьте `added: YYYY-MM` для отзыва устаревших правил в `compact`. Никогда не сохраняйте «обзоры репозитория», очевидные факты из соседних файлов или правила, провоцирующие защитный слоп внутри слоёв приложения.
- **Hard Target Lock:** ни одно сохранённое правило и ни один Swift-сниппет не имеют права нарушать `ios_min` и toolchain проекта из [матрицы версий](references/shared/version-gates.md).
- **Язык общения и черновиков по умолчанию:** русский (если пользователь явно не ведёт диалог на другом языке).

## Режимы работы (Entry Contract)

| Режим | Как вызвать | Что делает |
| :--- | :--- | :--- |
| **`from-diff`** *(по умолчанию)* | `$swift-learn` или `$swift-learn from-diff` | Сравнивает AI-базу с вашими ручными правками перед коммитом и дистиллирует 1–3 переиспользуемых правила (+ новые компоненты/эталоны). |
| **`from-mr`** | `$swift-learn from-mr [MRs / ссылки / текст]` | Извлекает **реальные причины возврата MR** из прошлых комментариев коллег (через ваш GitLab/GitHub/Bitbucket MCP, read-only `glab`/`gh` или вставленные треды) с пометкой `source: MR #...` и `applies_to:`. |
| **`bootstrap`** | `$swift-learn bootstrap [author]` | Первичное обучение строго по **вашим** прошлым коммитам (`git log --author=...`) и выбранным golden-файлам + каталог `DesignSystem`/`SharedUI`/`BDUI/Core`. |
| **`note`** | `$swift-learn запомни ...` / `$swift-learn note ...` | Моментально превращает явное предпочтение из чата в компактное `❌ / ✅` правило с `applies_to:` в нужном каноническом теге (или запись в `gotchas.md`). |
| **`compact`** | `$swift-learn compact` | Гигиена памяти: проверяет битые пути в `exemplars.md`/`components-index.md`, объединяет дубли, держит бюджет ≤ 10–12 правил на тег, вычищает slop-правила и эскалирует хронически нарушаемые. |

## Запуск

1. Если пользователь запросил справку — кратко объясните 5 режимов и гарантию zero-footprint, затем остановитесь.
2. Определите `<project-slug>` по [локальной памяти проекта](references/shared/project-memory.md), снимите минимальный read-only контекст (`ios_min`, флаги Swift, линтеры) по [Phase 0](references/shared/phase0-profile.md) и [матрице версий](references/shared/version-gates.md).
3. Выполните выбранный режим строго по [workflow](references/workflow.md), отфильтруйте сигнал от шума по [рубрике дистилляции](references/distillation-rubric.md) и оформите файлы по [шаблонам памяти](assets/memory-templates.md).
4. Покажите пользователю компактный черновик / diff на русском языке и дождитесь явного ответа (`да / только п.1 / правки`).
5. **Только после подтверждения** сохраните одобренные изменения в `~/.codex/swift-craft/<project-slug>/`.
