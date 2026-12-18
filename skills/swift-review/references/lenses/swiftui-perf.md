# Lens: SwiftUI & iOS Performance

Find verifiable hot-path performance and memory regressions (scroll hitches, body invalidation cascades, `@MainActor` stalls, Jetsam OOM, persistence hot loops). Skip cold-path micro-optimizations (Amdahl filter).

**Hard Target Lock:** Verify `ios_min` and Swift flags in `Project Profile` and [version gates](../shared/version-gates.md) before recommending any API.

## What to Check

### 1. Invalidation Cascades & Speculative `View.init` / `body` Work
- **Broad state fan-out:** Identify the observed object or property and which rows actually read it. Distinguish invalidation from body evaluation and visible redraw.
- **High-frequency updates:** Follow timer, scroll or search changes to dependent views. Check which expensive work repeats before recommending a smaller observation boundary.
- **Layout feedback loops:** `GeometryReader` + `PreferenceKey` mutating parent state on every layout pass. Check the exact action signature and SDK in [version gates](../shared/version-gates.md). Otherwise guard state writes with a meaningful threshold or equality check.
- **Expensive `View.init` / `body` allocations:** Allocating `DateFormatter()`, `NumberFormatter()`, `ISO8601DateFormatter()`, `NSRegularExpression`, or `JSONDecoder()` inside `View.init` (called speculatively even off-screen) or `body`; inline `O(N log N)` `.filter/.sorted` or heavy BDUI mapping inside `body`/`ForEach`; `AnyView` churn inside hot scrolling feeds (respecting BDUI registry constraints).

### 2. Lists, Scroll Containers & Media Memory
- **Row retention:** Check pagination bounds, row state, retained images and eviction. A `LazyVStack`, `LazyVGrid` or migration from `List` alone cannot establish unbounded growth or Jetsam termination.
- **Image cost:** Trace `UIImage(data:)` or `AsyncImage` to actual decode work, pixel sizes, execution context and cache behavior. Verify repeated work and compare the project loader before recommending downsampling or a different loader.

### 3. Main-Thread Stalls & GPU Overdraw
- Synchronous large JSON/BDUI decoding, double decoding (`JSONSerialization` → `Data` → `JSONDecoder`), `Data(contentsOf:)`, crypto, or `DispatchSemaphore.wait()` on `@MainActor` — including `[Swift 6.2+]` `nonisolated async` missing `@concurrent` when `SWIFT_APPROACHABLE_CONCURRENCY = explicit_on` (`SE-0461`) or heavy utilities implicitly isolated under `SWIFT_DEFAULT_ACTOR_ISOLATION = MainActor` (`SE-0466`).
- **`[iOS 26+]` Liquid Glass overdraw:** `.glassEffect()` inside scrolling rows or one giant `GlassEffectContainer` wrapping scroll regions.

### 4. Persistence Hot Loops (`SwiftData`, `CoreData`, `GRDB`/`SQLite`)
- **`[iOS 17+]` `@ModelActor`:** Trace context creation and the executor performing expensive operations. Verify contention before proposing isolation changes.
- **`save()` inside loops:** Check actual transaction boundaries and required durability. Verify repeated writes before proposing batching that preserves failure semantics.
- **Unbounded queries & N+1 faulting:** Main-actor `@Query`/`FetchDescriptor` without limits/predicates (`#Index` only when `ios_min >= 18`), CoreData `NSManagedObject` loops without `relationshipKeyPathsForPrefetching` or `fetchBatchSize`, or blocking `dbQueue.read` on `@MainActor` under heavy concurrent writes.

## Proof & Guardrails

- Trace frequency and workload → quoted lines → demonstrable work → `ios_min`-safe fix. If a concrete concern depends on missing measurements, identify the needed comparison in Section 4.
- Do **not** recommend blanket `: Equatable` on `View` structs (stale-UI hazard), `InlineArray`/`Span`/`~Copyable` on ordinary UI/networking, or optimizations on small static screens.
