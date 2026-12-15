# Mode: `bootstrap` (Initial Style Extraction From Your Git History)

Seed initial local memory in `~/.codex/swift-craft/<project-slug>/` strictly from the user's own commits and verified shared UI roots. Use alongside [project-memory.md](../shared/project-memory.md), [phase0-profile.md](../shared/phase0-profile.md), [version-gates.md](../shared/version-gates.md), [distillation-rubric.md](../distillation-rubric.md), and [memory-templates.md](../../assets/memory-templates.md).

## 1. Author-Only Identity Guardrail

1. If an author was passed explicitly (`$swift-learn bootstrap "<author>"`), use it.
2. Otherwise read local git identity (strictly read-only):
   ```bash
   git config user.email
   git config user.name
   ```
3. Inspect **strictly the user's own commits**:
   ```bash
   git log --author="<author>" -n 25 --no-merges --stat -- '*.swift'
   ```
   - Never mine colleagues' commits for personal style unless the user explicitly names a specific file as an exemplar.
   - If `user.email` returns zero commits, retry with `user.name`. If still empty, report cleanly in Russian and ask the user for an `--author` value or explicit exemplar file paths.

## 2. Targeted Read-Only Repo Sampling

1. Select representative, substantial recent `.swift` files authored by the user (plus any files the user named), skipping generated files and trivial one-line fixes, covering the architectural zones actually present in the repository:
   - BDUI widget / decoder / mapper / action handler (`[bdui-widget]`)
   - DTO / `Response` / mapper (`[dto]`)
   - Native SwiftUI screen + `ViewModel` / `Store` (`[swiftui-view]`, `[architecture]`)
   - UIKit / `UIHostingController` / `UIViewRepresentable` hybrid (`[uikit-hybrid]`, if present)
   - Tests (`[tests]`, if authored recently)
2. Do not scan the entire repository; read only the sampled files.
3. Follow the selected files' calls to reusable module-local helpers, mappers, formatters and public declarations in `shared_ui_roots` (`DesignSystem/`, `SharedUI/`, `CoreUI/`, `Components/`, `BDUI/Core/`, or paths listed in `profile.md`) to seed `components-index.md`.

## 3. Distill Initial Memory Drafts

Apply [distillation-rubric.md](../distillation-rubric.md) (the 3rd-Widget Test and `ios_min` lock from [version-gates.md](../shared/version-gates.md)) and format per [memory-templates.md](../../assets/memory-templates.md):

1. **`exemplars.md`:** live paths to the user's cleanest sampled files with zone, code role, canonical tags and a concrete pattern another feature can follow.
2. **`taste-rules.md`:** high-signal transferable rules in the semantic format (`Scope / Rule / Boundary / Anchor`, optional positive-only Swift snippets obeying `ios_min`, optional 1-line `Pitfall:`, `added: YYYY-MM`; zero bad-code Swift blocks and zero filename allowlists). Keep only non-obvious, simplifying conventions not already enforced by active linters.
3. **`components-index.md`:** one line per verified symbol with declaration path, capability, module scope and constraints per [project memory](../shared/project-memory.md).
4. **`gotchas.md`:** draft only if concrete non-inferable project traps surfaced; otherwise omit.
5. **`profile.md`:** draft from [phase0-profile.md](../shared/phase0-profile.md) **only if `profile.md` does not already exist** in `~/.codex/swift-craft/<project-slug>/`.

## 4. Russian Preview & Confirmed Write

1. Present the complete preview in **Russian** (Swift symbols, paths, and snippets in English):
   - target path `~/.codex/swift-craft/<project-slug>/`;
   - resolved `--author` and list of sampled files;
   - proposed `exemplars.md`, `taste-rules.md`, `components-index.md` (and `gotchas.md` / `profile.md` if drafted).
2. Stop and ask for explicit approval (`да / правки / отмена`).
3. Only after confirmation, create `~/.codex/swift-craft/<project-slug>/` if needed and write exclusively the approved files. Never touch the work repository.

## Done When

- Only the user's own commits (or user-named exemplars) and verified live paths informed the drafts.
- Every rule passes the 3rd-Widget Test, obeys `ios_min`, uses semantic `Scope / Rule / Boundary`, and contains zero negative Swift blocks.
- Only explicitly confirmed files were written inside `~/.codex/swift-craft/<project-slug>/`.
