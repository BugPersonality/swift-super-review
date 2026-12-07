# Spec Gate Template (Step 2)

Present this blueprint in **Russian** before creating or editing any application file. Target
length: **10–15 dense lines**. Every path and symbol must come from Step 0–1 reads (zero
placeholders, zero guessed components).

References:
- [Project memory contract](shared/project-memory.md)
- [Version gates & Hard iOS Target Lock](shared/version-gates.md)

## Template (Copy & Fill)

```markdown
### Spec Gate — <короткое название задачи> (`ios_min: <X.Y>`, `<zone>`)
- **Создаём / меняем:**
  - `<Path/NewFile.swift>` — <роль 1 строкой>
  - `<Path/EditedFile.swift>` — <точечная правка 1 строкой>
- **Общие компоненты / файлы, которые НЕ трогаем:** `<DesignSystem/...>`, `<BDUI/Core/...>` *(нулевой blast radius)*
- **Переиспользуем готовое:** `<DesignSystem/.../Component.swift>` (`Symbol`), `<SharedUI/.../Helper.swift>` (`Symbol`)
- **Скелет типов и слоёв:**
  - DTO/данные: `1 root <Name>Response` + вложенные модели в `private extension <Name>Response` *(или точный паттерн эталона)*
  - UI/логика: `<Name>View` (чистый рендер, без бизнес-логики и дублирующего `@State`) ← `<Name>ViewModel` / `<Name>Mapper`
- **Эталон и правила:** `<path/to/GoldenExemplar.swift>` · теги/`applies_to:` из `taste-rules.md`: `[dto]`, `[swiftui-view]`
- **Допущения (Think Before Coding):** <1–2 явных допущения / развилки, если в FFD что-то не уточнено, либо `неоднозначностей нет`>
- **НЕ выдумываем (Out of Scope):** валидируем только на внешних границах (BDUI JSON / API / ввод), внутри слоёв доверяем типам Swift; прямые типы без 1-impl протоколов и обёрток, строго в рамках `ios_min: <X.Y>` и без попутных правок.

План ок или что-то поправить перед тем, как писать код?
```

## Filling Rules

1. **Keep it to 10–15 lines:** compress to file paths, root types, reused symbols, and concrete
   exclusions — never paste full code drafts into the Spec Gate.
2. **Concrete reuse only:** list only components you actually opened in `shared_ui_roots` or
   `components-index.md`. If none apply, write `подходящих готовых компонентов в <shared_ui_roots> не найдено`.
3. **Explicit blast-radius lock:** always name the shared directories/files you will **not** touch.
   If modifying a shared component is genuinely unavoidable, add a separate bullet:
   `- **Затрагиваем общий код (требует подтверждения):** <SharedPath.swift> (<N> вызовов по репо; совместимость дефолтов сохранена)`.
4. **Honest memory status:** if `~/.codex/swift-craft/<project-slug>/` is absent, cite the 2–3
   sibling files opened in Step 1 and note `taste-rules.md: нет (калибровка по соседям)`.
5. **Hard stop:** end with the approval question and **wait** for the user's «ок» or corrections
   before calling any file-editing tool.
