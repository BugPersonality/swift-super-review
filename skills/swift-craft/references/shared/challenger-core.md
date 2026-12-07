# Blind 5-Line Challenger Protocol

Every candidate finding produced by a Reader must survive an independent **Blind Challenger** before reaching the final report. A Reader believes the issue it found; the Challenger tries honestly, with source code in hand, to disprove it.

## Blindness Contract

Give the Challenger **only**:
1. The stripped candidate claims (fields from `finding-template.md`: `Anchor`, `Claim`, `Evidence Trace`, `Impact`, `Fix Sketch`) and the lens name.
2. Exact file paths needed to inspect code, callers, shared roots, build manifests, linter configs, and (when `local_memory_path` is set) `~/.codex/swift-craft/<project-slug>/{taste-rules.md,exemplars.md,components-index.md,gotchas.md}`.
3. The Phase 0 `Context Packet` (`Project Profile` including `local_memory_path` and `loaded_taste_tags`, `Zone Map`, `Task Scope Contract`, `Shared UI Roots`).

**NEVER pass:** the Reader's internal reasoning chain, confidence persuasion, or any hint of the desired verdict. The Challenger reads the source directly and independently.

## Five Mandatory Lines of Attack

Evaluate **every** candidate against all 5 lines in order:

### Line 1 — Proof-by-Trace Verification
- Open the exact files and re-walk the trace independently.
- Do the quoted symbols, lines, and control flow actually exist?
- Did the Reader skip a `guard`, early `return`, actor hop, weak capture, fallback decoder, or lock between two steps?
- If the claim relies on a third-party dependency or shared component, verify the actual implementation in `shared_ui_roots` or `dependency_roots` (never accept guessed library behavior).

### Line 2 — Caller & Context Verification
- Inspect real callers, parent views, coordinators, mappers, or DI factories.
- Is the precondition or invariant already enforced upstream?
- Is the claimed state unreachable, or is the shared component change actually required by callers/task?
- For `Reinvented Component` claims: open the cited existing component in `shared_ui_roots` and verify it genuinely supports the required layout, states, accessibility, and iOS target — a superficial name match that cannot fulfill the requirement fails (`falls`).

### Line 3 — Deletion Test & Proportionality
- Apply the **Deletion Test** to the Reader's suggested fix itself: is the fix minimal, local, and proportional to the real risk?
- Reject speculative refactors, "cleanups while you're here", or large architectural rewrites outside `Task Scope Contract`.
- If a simpler local wrapper solves the issue better than refactoring a shared component, narrow the remedy or mark a bloated claim `falls`.

### Line 4 — Real Risk vs Noise & Reasoned Tradeoffs
- Who observes the harm, and what breaks or degrades because of it?
- Check pre-existing docs, ADRs, comments, or pinning tests (note: a self-ratifying comment added in the *same* diff does not excuse a bug).
- If the behavior is an explicit, documented, reasoned tradeoff whose premise still holds, mark `disputed` or `tradeoff` instead of `stands`.

### Line 5 — Anti-Dogma & Hard Target Lock (Automatic Kill Switch)

**Policy Hierarchy (Level 1 > Level 2 > Level 3):**
- **Level 1 (Hard Target Lock):** `ios_min`, compiler/Swift concurrency flags, and platform bans (`version-gates.md`). Cannot be overridden by any taste rule or exemplar.
- **Level 2 (Authoritative Project & Personal Policy):** verified rules from the user's `~/.codex/swift-craft/<project-slug>/taste-rules.md` and `gotchas.md` (see [project-memory.md](project-memory.md)) — **when the rule's canonical tag or `applies_to:` glob matches the file under review AND the rule obeys Level 1 `ios_min` Target Lock** — plus `~/.codex/swift-craft/<project-slug>/profile.md`, optional `.super-review/profile.md`, repo docs (`AGENTS.md`, `ARCHITECTURE.md`), and linter configs. Rules tagged `source: MR #...` represent proven team MR blockers. A finding backed by a verified, tag/path-matching `taste-rules.md` or `gotchas.md` rule and a sound Lines 1–4 code trace **`stands`** (it is NOT generic dogma).
- **Level 3 (Local Sibling Evidence):** 3–5 recent sibling `.swift` files in the same module/folder and live files referenced by `exemplars.md`.

You **MUST** mark `falls` if the candidate violates **any** of these rules:
1. **Hard Target Lock violation (Level 1):** suggests an API, syntax, or pattern requiring a higher OS than `ios_min` (e.g., `@Observable`, `ScrollPosition`, Liquid Glass, `Observations`, `@State` macro on an iOS 15/16 target), an unconfirmed Swift/Xcode toolchain feature, or Swift Testing Exit Tests on an iOS target — **even if a stale `taste-rules.md` entry mentioned it**.
2. **Misapplied taste tag / `applies_to:` or fabricated rule:** cites `taste-rules.md`, `gotchas.md`, or `exemplars.md`, but the rule does not actually exist in `~/.codex/swift-craft/<project-slug>/`, its tag or `applies_to:` glob does not apply to the file/zone under review (e.g., applying `[bdui-widget]` to a `native-swiftui` screen or `[dto]` to a `View`), or the cited exemplar path does not support the claim.
3. **Alien architecture imposition:** pushes MV, MVVM, TCA, VIPER, or Clean idioms that contradict `~/.codex/swift-craft/<project-slug>/{profile.md,taste-rules.md}`, `.super-review/profile.md`, `AGENTS.md`, or the touched module's 3–5 sibling files / BDUI contract.
4. **Linter duplication or contradiction:** flags formatting/style already enforced by `.swiftlint.yml` / `.swiftformat` / `.swift-format` / `.editorconfig`, OR complains about a rule the repo explicitly disabled.
5. **Invented scope or slop-inducing hardening (System Boundary Rule):** demands features, speculative `guard`/`if` checks, defensive fallbacks inside internal layers (`View`, `ViewModel`, `Mapper`) where Swift types or upstream boundaries already guarantee the invariant, or model/protocol wrappers absent from `Task Scope Contract` (FFD/MCP ticket), absent from matching `taste-rules.md`/siblings, and not causing an actual runtime defect. Validation belongs strictly at system boundaries (external BDUI/API payloads, deep links, raw user input, migrations).

## Verdicts

| Verdict | Meaning | Required Output |
| :--- | :--- | :--- |
| `stands` | Survives all 5 lines with verified code proof. | Brief verification notes across Lines 1–5 (including independent trace check). |
| `falls` | Disproved on one or more lines (including Line 5 kill switch). | Exact line number(s) that failed + quoted counter-evidence with file path and symbol. |
| `tradeoff` | Real engineering tension with no strictly dominant answer in current context. | Both sides grounded in inspected source; goes to section `4. Требует подтверждения`. |
| `disputed` | Real effect, but backed by a prior documented team decision whose reason still holds. | Quoted prior decision + verification that its premise remains true. |
| `no verdict` | Required source/dependency file could not be read. | Exact unreadable path/symbol; never upgrade uncertainty into `stands`. |

Do **not** invent new findings or rewrite the PR during the challenge pass.
