# Workflow Router: `$swift-learn`

Thin entry router for `~/.codex/swift-craft/<project-slug>/`. Read [project-memory.md](shared/project-memory.md), [distillation-rubric.md](distillation-rubric.md), and [memory-templates.md](../assets/memory-templates.md) as needed, and load **only one** mode file below per run so fast commands like `note` never load `bootstrap` or `rebuild`.

## Phase 0: Read-Only Discovery (Every Run)

1. Resolve the exact `<BASE>-<HASH6>` target via [Phase 0 §0.3](shared/phase0-profile.md) and follow [project-memory.md](shared/project-memory.md). Never import by basename.
2. **Target Lock & Linters:** read existing `profile.md` or run a minimal read-only [phase0-profile.md](shared/phase0-profile.md) check for `ios_min`, Swift concurrency settings, and active `.swiftlint.yml` / `.swiftformat` / `.swift-format`. Every rule and Swift snippet must obey [version-gates.md](shared/version-gates.md) and stay out of linter-owned formatting.

## Mode Auto-Routing (Load ONE Mode Only)

Match explicit subcommands or natural Russian/English phrasing, then read **only** the corresponding mode guide:

| Mode | Explicit Command & Natural Phrases (RU / EN) | Load Reference |
| :--- | :--- | :--- |
| **`rebuild`** | `rebuild`, «пересобери память», «мигрируй память», «обнови всю память», «rebuild memory» | [modes/rebuild.md](modes/rebuild.md) |
| **`bootstrap`** | `bootstrap [author]`, «инициализируй память», «изучи мой стиль по коммитам», «init memory from git» | [modes/bootstrap.md](modes/bootstrap.md) |
| **`from-mr`** | `from-mr [links/IDs/text]`, «разбери комменты из MR», «изучи замечания ревьюеров», «mine MR comments» | [modes/from-mr.md](modes/from-mr.md) |
| **`note`** | `note ...`, «запомни…», «правило: …», «всегда/никогда …», «remember ...» | [modes/note.md](modes/note.md) |
| **`compact`** | `compact`, «почисти память», «сожми правила», «убери дубли», «clean up memory» | [modes/compact.md](modes/compact.md) |
| **`from-diff`** *(default)* | `from-diff [range]`, «обобщи правки», «чему научиться из диффа», or bare `$swift-learn` | [modes/from-diff.md](modes/from-diff.md) |

## Non-Negotiable Output & Write Gate

- Keep the work repository strictly read-only at all times.
- Present every preview, `Из правки → Принцип` abstraction diff, migration report, and confirmation prompt in **Russian** (Swift symbols, file paths, and code snippets in English) unless the user asks for another language.
- Keep each entry useful to a future implementation. For a rule name the role and exception. For an exemplar name the pattern. For a component verify the symbol, capability and consumption scope in live source per [project memory](shared/project-memory.md). Keep this distinction in every mode.
- Number independent changes and show their destinations. Stop for confirmation. Apply only the selected numbers on partial approval. Cancellation, ambiguity or requested revisions authorize no writes, including directory creation.
- Write inside `~/.codex/swift-craft/<project-slug>/` **only** after explicit user approval (`да / правки / отмена`).
