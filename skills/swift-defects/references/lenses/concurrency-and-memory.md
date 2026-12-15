# Lens: Concurrency & Memory (`concurrency-and-memory`)

Find data races, memory leaks, actor reentrancy bugs, broken cooperative cancellation, and actor-isolation failures. Verify `swift_language_mode`, `SWIFT_STRICT_CONCURRENCY`, `SWIFT_APPROACHABLE_CONCURRENCY`, and `SWIFT_DEFAULT_ACTOR_ISOLATION` from Phase 0 ([version gates](../shared/version-gates.md)) before emitting any finding.

## 1. Baseline Defects (`[All Swift / iOS 15+]`)

1. **Retain cycles & dead subscriptions:**
   - Stored `self.task = Task { ... self.update() }` or infinite `for await` loops strongly capturing `self` in a reference type without `[weak self]` or guaranteed external cancellation (`deinit` never runs).
   - Combine `.sink { self.x = $0 }` or `.assign(to: \.x, on: self)` (strongly retains `self`, unlike `.assign(to: &$published)`) without `[weak self]`, or an unstored `AnyCancellable` cancelling immediately.
   - Strong `self` capture in `NotificationCenter.addObserver(forName:using:)`, `Timer.scheduledTimer`, stored callbacks, or missing cancellation of a superseded `Task` (stale response overwriting newer state).
2. **Actor reentrancy (TOCTOU / cache stampede):**
   - Checking an invariant before `await` (`if cache[k] == nil`, balance/limit check, `isLoading`) and mutating after `await` without re-validating or coalescing in-flight `Task` handles — interleaving callers bypass the guard, duplicate requests, or overwrite fresher state.
   - For shared requests, trace a subscriber joining during cancellation, late attachment of a task handle and completion after replacement. Check atomicity across the entire state transition even when each individual access is synchronized.
3. **Broken cooperative cancellation:**
   - Swallowing `CancellationError` in a broad `catch { state = .error(error) }` or `try?` — fast dismissals or `.task(id:)` restarts flash false error alerts or commit cancelled work.
   - Heavy synchronous loops inside `async` functions lacking `Task.isCancelled` / `try Task.checkCancellation()`.
4. **Unsafe data-race bypass & main-actor violations:**
   - `@unchecked Sendable` or `nonisolated(unsafe)` on mutable state without a verified synchronization primitive (`NSLock`, `OSAllocatedUnfairLock`, `Mutex` `[iOS 18+]`, serial `DispatchQueue`) and protected invariant.
   - `Task.detached` dropping actor isolation, priority, task-locals, and structured cancellation when it causes leaked execution or state races after screen dismissal.
   - Mutating `@Published` UI state, `UIView`, `UIViewController`, or `CALayer` off `@MainActor`; `DispatchQueue.main.sync` or recursive `sync` on a serial queue causing deadlocks.

## 2. Version-Gated Checks (Verify Phase 0 Flags First!)

- **`[Swift 6.2+]` Independent `SWIFT_APPROACHABLE_CONCURRENCY` (`SE-0461`) & `SWIFT_DEFAULT_ACTOR_ISOLATION` (`SE-0466`):**
  - When `SWIFT_APPROACHABLE_CONCURRENCY = explicit_on`, `nonisolated async` inherits caller isolation (`nonisolated(nonsending)`): calling heavy CPU/decoding/crypto `nonisolated async` from `@MainActor` without `@concurrent` saturates the main actor.
  - When `SWIFT_DEFAULT_ACTOR_ISOLATION = MainActor`, do not flag missing `@MainActor` on Views/ViewModels; instead verify heavy CPU/IO services opt out explicitly (`nonisolated` / `@concurrent`).
  - When flags are `unset_inherited` or Swift < 6.2, never invent `SE-0461` findings.
- **`[Swift 6.2+ / iOS 26+]` `Task.immediate` (`SE-0472`):** Code before the first `await` executes synchronously on the caller's actor — catch unintended synchronous reentrancy mutating state before the caller finishes setup.
- **`[Swift 6.4+]` `async defer` (`SE-0493`):** Flag fire-and-forget `defer { Task { await close() } }` where teardown ordering races with subsequent re-opening and `defer { await close() }` is available.

## 3. Proof Requirement

Quote: (1) creation site of the task/subscription/actor, (2) concrete leak, interleaving, or `await`-boundary trace, and (3) observable failure (crash, leaked controller, double mutation, false UI error).
