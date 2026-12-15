# Output Contract & Report Format

## Language Rule

- **Default output language: Russian.**
- Write all user-facing prose (review report, caveats, questions, follow-up dialogue, and Batch Inline Learning Footer) strictly in **Russian**.
- Keep technical Swift/iOS terms, API names, file paths, symbol names, build settings, and Swift code snippets in English (e.g., `@StateObject`, `nonisolated async`, `UIHostingController`, `Features/Checkout/CheckoutView.swift:42`).
- Switch prose to another language only when the user explicitly requests it.

## Calibrated Confidence & Context Header

Open every review with a compact **Контекст ревью** block:

```markdown
## Контекст ревью
- **Цель / Scope:** `<PR / ветка / локальный diff>` · **Задача:** `<MCP ticket / FFD / diff-only>`
- **Project Profile:** `ios_min: <X.Y>` · `SDK <build_sdk>` · `Swift <compiler> / <mode>` · `Strict: <level>` · `Approachable: <state>` · `DefaultIsolation: <state>`
- **Локальная память:** `<~/.codex/swift-craft/<slug>/ · активные правила: <tags/count> | не найдена (zero-config)>`
- **Затронутые зоны:** `<path -> bdui | native-swiftui | uikit-hybrid>`
- **Покрытие:** `<N/N файлов прочитано>`, линзы: `<list + явное раскрытие группировки, если линзы объединялись>`, Challenger: `<blind independent | single-agent fallback>`, отфильтровано Challenger-ом: `<K>`
- **Непроверенные источники:** `<Figma / внешний контракт / схема бэкенда — если есть, иначе опустить строку>`
- **Git-индекс:** `<предупреждение в 1 строку при MM/AM рассинхроне индекса и working tree — иначе опустить строку>`
```

**Confidence calibration:** Never write blanket claims like «все замечания доказаны» when `unverified_sources` is non-empty or when any assumption rests on unconfirmed backend/spec behavior. Route every unconfirmed assumption (`no verdict`, `tradeoff`, `disputed` per [challenger-core.md](challenger-core.md)) strictly to Section 4 (`Требует подтверждения`).

## Report Sections

Use `— не обнаружено` for empty checked sections so coverage stays explicit.

### Standard Sections (`$swift-review`, `$swift-defects`, `$swift-design`)

```markdown
### 1. Блокеры (баги, краши, утечки, регрессии общих компонентов)
*(Только `stands` с доказанным риском рантайм-дефекта, data race, утечки памяти/Task, потери состояния, краша декодинга BDUI или регрессии общего компонента.)*

### 2. Выдумки AI, Scope Creep и переиспользование
*(Только `stands`: лишний код вне Task Scope Contract, велосипеды с путём к готовому компоненту в `shared_ui_roots` / `components-index.md`, непрошенные правки общих модулей или leaky flags.)*

### 3. Гигиена View и соответствие стилю модуля
*(Только `stands`: бизнес-логика/форматирование/зеркальный `@State` во View, расхождение с `active_rules_inline` / `exemplars.md` и локальными соседями модуля — без дублирования линтеров.)*

### 4. Требует подтверждения
*(Только `tradeoff`, `disputed` и `no verdict` из-за недоступных внешних источников/контрактов — с точным вопросом команде.)*
```

### Adapted Sections for `$swift-perf`

1. `### 1. Блокеры производительности (фризы Main Thread, OOM, тяжёлый I/O и декодинг)`
2. `### 2. Перерисовки SwiftUI, списки и медиа (invalidation, List/LazyVStack, изображения)`
3. `### 3. Персистентность, аллокации и фоновая работа`
4. `### 4. Требует профилирования в Instruments / подтверждения`

### Adapted Sections for `$swift-tests`

1. `### 1. Ложно-зелёные тесты и блокеры платформы (в т.ч. запрет Exit Tests на iOS)`
2. `### 2. Async-флаки, изоляция и гонки в тестах`
3. `### 3. Пропущенные инварианты и соответствие тестовым конвенциям модуля`
4. `### 4. Требует подтверждения`

## Per-Finding Format (Sections 1–3)

```markdown
#### [<ID>] <Короткий заголовок сути проблемы>
- **Где:** `path/to/File.swift:L42-L58` (`SymbolName`)
- **Доказательство (proof-by-trace):** короткая трассировка с цитатой ключевых строк. Для переиспользования укажите путь и проверенную сигнатуру API, для правил модуля — правило или примеры из соседних файлов.
- **Риск / почему важно:** наблюдаемый эффект для пользователя, памяти, других экранов или сопровождения.
- **Минимальное исправление (строго под `ios_min: <X.Y>`):** проверенное действие или `needs-decision` с конкретным вопросом.
```

## Delivery & Post-Review Guardrails

Route by Claim verdict alone in every review skill. Keep each `stands` in Sections 1–3 even with a rejected or missing fix. Recheck the original `verified` fix or a separately verified replacement against the trace, callers, valid data, policy, SDK and target. If neither passes, print only `needs-decision` and the precise repair question in that same finding. Never print rejected advice or count it as a filtered claim. Uncertain claims stay in Section 4 without prescriptive fixes.

1. **Zero-Invention Snippets:** Every Swift snippet must obey `ios_min` ([version-gates.md](version-gates.md)), local module architecture, and `active_rules_inline` (no APIs above `ios_min`, no `// ❌` lines inside fenced Swift blocks).
2. **Evidence-Only Delivery:** Never include `falls` items in Sections 1–4; report only the aggregate filtered count unless the user asks to inspect rejected candidates.
3. **Clean Review:** If zero findings survive Challenger, state clearly that no verified defects remain across the inspected lenses and list exact coverage and any gaps — never manufacture nitpicks.
4. **Anti-Sycophancy Simplification Guardrail:** If the user pushes back on checks or asks to simplify during follow-up discussion, classify each check as **(a) корневой инвариант контракта**, **(b) фильтр элемента списка**, or **(c) дублирующая внутренняя проверка** — never remove (a) together with (b)/(c), and test the proposed change against edge counterexamples before endorsing it.
5. **Review → Follow-up Edit Transition:** Reviews stay read-only; if the user explicitly asks to apply edits in the same chat, switch to `$swift-craft` coding discipline per [codex-harness.md](codex-harness.md) or [freehand-harness.md](freehand-harness.md) (closest siblings per package, root-invariant protection, sibling sweep, file-scoped linters, honest `Проверено / Не проверено`).
6. **Batch Inline Learning Footer:** When follow-up discussion surfaces transferable corrections or policy rejections, append the compact confirmed-only Russian footer per [memory-read-contract.md](memory-read-contract.md) (writes **only** to `~/.codex/swift-craft/<project-slug>/` and **only after** user approval).
