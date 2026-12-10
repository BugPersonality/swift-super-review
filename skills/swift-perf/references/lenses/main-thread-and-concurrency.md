# Lens: Main Thread & Concurrency Perf (`main-thread-and-concurrency`)

Find `@MainActor` stalls, accidental main-actor saturation from Swift Concurrency isolation flags, priority inversions, and unthrottled task storms. Verify 3-state `SWIFT_APPROACHABLE_CONCURRENCY` and `SWIFT_DEFAULT_ACTOR_ISOLATION` from Phase 0 ([version gates](../shared/version-gates.md)) first.

## 1. Synchronous `@MainActor` Blocking (`[All iOS]`)

Flag inside `@MainActor` types, ViewModels, `View.body`, `.task`, `UIViewController`, or `DispatchQueue.main.async`:
- **Synchronous disk/network I/O:** `Data(contentsOf:)`, recursive `FileManager` traversal, archive compression/extraction, or large cache read/write.
- **Heavy CPU on main thread:** Decoding large JSON/BDUI responses (hundreds of KB+), deep recursive widget tree mapping, `CryptoKit`/file hashing, HTML/Markdown parsing (`NSAttributedString` with `.html`), complex regex compilation/matching on large strings, or image resizing/filtering.
- **Main-thread blocking primitives:** `DispatchSemaphore.wait()`, locking around long background work, or `DispatchQueue.sync` onto a busy background queue — causes priority inversion and watchdog terminations (`0x8badf00d`).

## 2. Swift Concurrency Traps (Flag-Gated)

1. **`[Swift 6.2+]` `SE-0461` (`SWIFT_APPROACHABLE_CONCURRENCY = explicit_on`):** `nonisolated async` inherits caller isolation (`nonisolated(nonsending)`). Calling heavy CPU/decoding/crypto `nonisolated async` from `@MainActor` stays on the main actor and stalls UI; require `@concurrent` (`@concurrent nonisolated func ... async`) or a dedicated non-main `actor`.
2. **`[Swift 6.2+]` `SE-0466` (`SWIFT_DEFAULT_ACTOR_ISOLATION = MainActor`):** New parsers, decoders, and mappers without explicit `nonisolated` / `@concurrent` silently execute on `@MainActor`. Audit every heavy utility added to such targets.
3. **Task storms & unbounded serial/parallel I/O:** Launching uncancelled network or search tasks on every keystroke (`.onChange(of: query)` / `didSet`) without cancelling the previous `Task` and debouncing; serial `for item in items { await fetch(item) }` for independent I/O where bounded concurrency in `withThrowingTaskGroup` eliminates linear wait without spawning hundreds of simultaneous tasks.
4. **Actor bottlenecks & priority inversion:** A shared `actor` mixing quick cache reads with long synchronous CPU loops stalls UI callers; high-priority UI tasks (`.userInitiated`) awaiting `.background`/`.utility` tasks or low-priority queues.

## 3. False-Positive Guardrails

- Do not flag moving tiny infrequent `JSONDecoder().decode` calls (< a few KB on a rare tap) off `@MainActor` when hop overhead rivals decode time.
- Never cite `SE-0461` / `@concurrent` on Swift < 6.2 or when `SWIFT_APPROACHABLE_CONCURRENCY = explicit_off`.
