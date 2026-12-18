# Lens: Main Thread & Concurrency Perf (`main-thread-and-concurrency`)

Find `@MainActor` stalls, accidental main-actor saturation from Swift Concurrency isolation flags, priority inversions, and unthrottled task storms. Verify 3-state `SWIFT_APPROACHABLE_CONCURRENCY` and `SWIFT_DEFAULT_ACTOR_ISOLATION` from Phase 0 ([version gates](../shared/version-gates.md)) first.

## 1. Synchronous `@MainActor` Blocking (`[All iOS]`)

Flag inside `@MainActor` types, ViewModels, `View.body`, `.task`, `UIViewController`, or `DispatchQueue.main.async`:
- **Synchronous disk/network I/O:** `Data(contentsOf:)`, recursive `FileManager` traversal, archive compression/extraction, or large cache read/write.
- **Heavy CPU on main thread:** Decoding large JSON/BDUI responses (hundreds of KB+), deep recursive widget tree mapping, `CryptoKit`/file hashing, HTML/Markdown parsing (`NSAttributedString` with `.html`), complex regex compilation/matching on large strings, or image resizing/filtering.
- **Main-thread blocking primitives:** For `DispatchSemaphore.wait()`, locks or `DispatchQueue.sync`, trace who releases the wait and whether progress depends on the blocked thread. Require a matching diagnostic for a reported watchdog termination.

## 2. Swift Concurrency Traps (Flag-Gated)

1. **`[Swift 6.2+]` `SE-0461`:** Check effective isolation settings and the actual caller of `nonisolated async` work. Verify where the heavy synchronous segment executes before recommending `@concurrent` or a dedicated actor.
2. **`[Swift 6.2+]` `SE-0466`:** Check `SWIFT_DEFAULT_ACTOR_ISOLATION`, explicit annotations and the call path of new parsers, decoders and mappers.
3. **Task storms and serial I/O:** Check event frequency, cancellation, deduplication, ordering and service limits. Recommend debouncing or bounded concurrency only for a demonstrated problem and independent operations.
4. **Actor bottlenecks and priority inversion:** Trace UI dependencies on synchronous actor work or lower-priority tasks. Verify contention before attributing a stall to priority.

## 3. False-Positive Guardrails

- Do not flag moving tiny infrequent `JSONDecoder().decode` calls (< a few KB on a rare tap) off `@MainActor` when hop overhead rivals decode time.
- Never cite `SE-0461` / `@concurrent` on Swift < 6.2 or when `SWIFT_APPROACHABLE_CONCURRENCY = explicit_off`.
