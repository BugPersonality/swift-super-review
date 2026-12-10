# Workflow Router: `$swift-learn`

Thin entry router for `~/.codex/swift-craft/<project-slug>/`. Read [project-memory.md](shared/project-memory.md), [distillation-rubric.md](distillation-rubric.md), and [memory-templates.md](../assets/memory-templates.md) as needed, and load **only one** mode file below per run so fast commands like `note` never load `bootstrap` or `rebuild`.

## Phase 0: Read-Only Discovery (Every Run)

1. **List-First Memory Discovery:** resolve `~/.codex/swift-craft/<project-slug>/` per [project-memory.md](shared/project-memory.md) — start with `ls -d "$HOME/.codex/swift-craft/${BASE}"* 2>/dev/null || ls "$HOME/.codex/swift-craft" 2>/dev/null` and, on multiple matches, disambiguate with `SHA-256` of canonical `git rev-parse --git-common-dir` (worktree-safe, unified read/write precedence). Note which of the 5 files (`profile.md`, `taste-rules.md`, `exemplars.md`, `components-index.md`, `gotchas.md`) exist, and flag duplicate `<BASE>` vs `<BASE>-<HASH6>` folders if both are present.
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
- Write inside `~/.codex/swift-craft/<project-slug>/` **only** after explicit user approval (`да / правки / отмена`).
