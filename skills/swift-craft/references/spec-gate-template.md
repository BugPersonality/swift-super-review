# Spec Gate Template (Stage 1)

Render this blueprint in **Russian** before creating or editing any application file. Keep it compact, concrete, and **strictly zero-code** (no Swift implementation blocks). Every file path and reused symbol must come from Stage 1 reads.

References:
- [Memory read contract](shared/memory-read-contract.md)
- [Version gates & Hard iOS Target Lock](shared/version-gates.md)

## Template (Copy & Fill)

```markdown
### Spec Gate — <короткое название задачи> (`ios_min: <X.Y>`, `<zone>`)

- **Топология:** `Staged` (`Plan → Scaffold → Implement → Review`) / `Direct` (`Plan → Implement → Review`) — <причина выбора; можно переопределить через `staged` / `direct`>

#### 1. Архитектура и контракты
- **Создаём / меняем:**
  - `<Path/NewFile.swift>` — <роль 1 строкой>
  - `<Path/EditedFile.swift>` — <точечная правка 1 строкой>
- **НЕ трогаем (blast-radius lock):** `<DesignSystem/...>`, `<SharedUI/...>`, `<BDUI/Core/...>`
- **Переиспользуем готовое (проверено в исходниках):**
  - *Data / Mapper / Model:* `<Path/SharedMapper.swift>` (`Symbol`) — <как используем>
  - *View / Renderer / DesignSystem:* `<Path/SharedView.swift>` (`Symbol`) — <как используем, либо причина, почему рендерер не берём при переиспользовании маппера>
- **Конкретные типы и слои:** <точные конкретные типы, DI/регистрации и границы `View` / `ViewModel` / `Mapper` по открытому эталону; без одноразовых 1-impl протоколов>

#### 2. Логика, UI и деградация ошибок
- **Состояния UI и взаимодействия:** <состояния экрана/виджета, обработка действий, порядок отправки аналитики и экшенов>
- **Деградация данных / BDUI-списков:** <корневой инвариант виджета vs `@LossyArray` + `compactMap` и forward-compatible `UNKNOWN` доп. состояния, либо `не применимо`>
- **Эталон и активные правила памяти:** `<path/to/GoldenExemplar.swift>` · активные правила (`active_rules_inline`): <краткий список сработавших правил> · `ios_min: <X.Y>`, concurrency: `<state>`
- **Допущения и неподтверждённые источники (`unverified_sources`):** <открытые допущения и недоступные внешние спеки вроде Figma/контрактов бэкенда, либо `неподтверждённых источников нет`>
- **НЕ выдумываем (Out of Scope):** валидация на внешних границах, внутри слоёв доверяем типам Swift; только реальные типы по эталону в рамках `ios_min: <X.Y>`, без попутных рефакторингов и лишних абстракций.

План и топология ок или что-то поправить перед тем, как писать код?
```

## Filling Rules

1. **Zero Swift code:** describe contracts, concrete types, responsibilities, UI states, and failure degradation in prose — never paste Swift drafts into the Spec Gate.
2. **Split reuse explicitly:** always separate **Data / Mapper / Model** reuse from **View / Renderer / DesignSystem** reuse. List only symbols opened and verified in source; if none exist, state `подходящих готовых компонентов в <shared_ui_roots> не найдено`.
3. **Explicit blast-radius lock:** always list protected shared directories/files kept untouched. If a shared-module edit is genuinely unavoidable, add a separate line requiring explicit confirmation:
   `- **Затрагиваем общий код (требует подтверждения):** <SharedPath.swift> (<N> вызовов по репо; обратная совместимость сохранена)`.
4. **Honest memory and source status:** if `~/.codex/swift-craft/<project-slug>/` is absent, cite the closest opened sibling files and note `память проекта не найдена (калибровка по соседям)`. Always list inaccessible external specs (Figma, external docs, backend schemas) under `unverified_sources`.
5. **Hard Stop:** end with the Russian approval prompt and wait for explicit confirmation («ок» or adjustments) before loading Stage 2/3 or modifying any file.
