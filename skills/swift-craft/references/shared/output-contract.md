# Output Contract & Report Format

## Language Rule

- **Default output language: Russian.**
- Keep technical Swift/iOS terms, API names, file paths, symbol names, build settings, and Swift code snippets in English (e.g., `@StateObject`, `nonisolated async`, `UIHostingController`, `Features/Checkout/CheckoutView.swift:42`).
- Switch prose to English **only** if the user explicitly asks for English output.

## Required Report Structure

Always open with a compact **Контекст ревью** block, followed by the four fixed sections (omit empty sections only if replacing with `— не обнаружено`, so the user knows every category was checked):

```markdown
## Контекст ревью
- **Цель / Scope:** `<PR / ветка / локальный diff>` · **Задача:** `<MCP ticket / FFD / diff-only>`
- **Project Profile:** `ios_min: <X.Y>` · `Swift <mode>` · `Strict: <level>` · `Approachable: <state>` · `DefaultIsolation: <state>`
- **Локальная память:** `<~/.codex/swift-craft/<slug>/ · теги: [dto], [bdui-widget] | не найдена (zero-config)>`
- **Затронутые зоны:** `<path -> bdui | native-swiftui | uikit-hybrid>`
- **Покрытие:** `<N/N файлов прочитано>`, линзы: `<list>`, Challenger: `<blind independent | single-agent fallback>`, отфильтровано Challenger-ом: `<K>`

---

### 1. Блокеры (баги, краши, утечки, регрессии общих компонентов)
*(Только `stands` с доказанным риском рантайм-дефекта, data race, утечки памяти/Task, потери состояния, краша декодинга BDUI или регрессии в общем компоненте.)*

### 2. Выдумки AI, Scope Creep и переиспользование
*(Только `stands`: оверинжиниринг и лишний код вне Task Scope Contract, велосипеды с точным путём к существующему компоненту в `shared_ui_roots` / `components-index.md`, непрошенные правки общих компонентов / leaky flags.)*

### 3. Гигиена View и соответствие стилю модуля
*(Только `stands`: бизнес-логика, форматирование, лишний `@State`, хаотичное разбиение методов во View или расхождение с активными тегами `taste-rules.md` / эталонами `exemplars.md` и 3–5 соседними файлами того же модуля — без дублирования SwiftLint/SwiftFormat.)*

### 4. Требует подтверждения
*(Пункты с вердиктом `tradeoff`, `disputed`, либо `no verdict` из-за недоступного внешнего контекста/зависимости — с чётким вопросом команде.)*
```

## Per-Finding Rendering Rules

Every item in sections 1–3 must be compact, evidence-backed, and immediately actionable:

```markdown
#### [<ID>] <Короткий заголовок сути проблемы>
- **Где:** `path/to/File.swift:L42-L58` (`SymbolName`)
- **Доказательство (proof-by-trace):** 2–4 коротких шага трассировки с цитатой ключевых строк / пути существующего компонента / соседнего эталона.
- **Риск / почему важно:** конкретный эффект для пользователя, памяти, других экранов или сопровождения.
- **Минимальное исправление (строго под `ios_min: <X.Y>`):** конкретное действие + при необходимости короткий Swift-сниппет (5–15 строк).
```

## Zero-Invention Snippet & Clean-Pass Rules

1. **Zero-Invention Snippets:** Every code snippet must compile conceptually against `ios_min`, respect the module's existing architecture/types/imports, and never introduce APIs above `ios_min`, new dependencies, or unrelated refactors.
2. **Evidence-Only Delivery:** Never include findings marked `falls` in sections 1–4. You may mention only the aggregate count (`отфильтровано Challenger-ом: K`) unless the user explicitly asks to inspect rejected candidates.
3. **Clean Review:** If zero issues survive Challenger, state explicitly that no verified findings remain across the inspected lenses and list exact coverage (files read, zones checked, any unread/skipped gaps). Never invent nitpicks to fill space.
