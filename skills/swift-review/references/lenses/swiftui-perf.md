# Lens: SwiftUI & iOS Performance

Find verifiable hot-path performance and memory regressions (scroll hitches, body invalidation cascades, `@MainActor` stalls, Jetsam OOM, persistence hot loops). Skip cold-path micro-optimizations (Amdahl filter).

**Hard Target Lock:** Verify `ios_min` and Swift flags in `Project Profile` and [version gates](../shared/version-gates.md) before recommending any API.

## What to Check

### 1. Invalidation Cascades & Speculative `View.init` / `body` Work
- **Broad state fan-out:** A monolithic `ObservableObject` (`@Published` invalidates all subscribers) or shared `@Observable` collection queried in every row (`vm.favorites.contains(item.id)`) invalidates all visible rows on a single-item change. Pass scoped primitives (`let isFavorite: Bool`) or per-row models.
- **High-frequency root / `@Environment` updates:** Injecting scroll offset, timer ticks, animation progress, or per-keystroke input into `.environment(...)` or reading it in a parent `body` invalidates the entire subtree; isolate into small leaf `struct` subviews (or `Canvas`/`TimelineView`).
- **Layout feedback loops:** `GeometryReader` + `PreferenceKey` mutating parent state on every layout pass. Check the exact action signature and SDK in [version gates](../shared/version-gates.md). Otherwise guard state writes with a meaningful threshold or equality check.
- **Expensive `View.init` / `body` allocations:** Allocating `DateFormatter()`, `NumberFormatter()`, `ISO8601DateFormatter()`, `NSRegularExpression`, or `JSONDecoder()` inside `View.init` (called speculatively even off-screen) or `body`; inline `O(N log N)` `.filter/.sorted` or heavy BDUI mapping inside `body`/`ForEach`; `AnyView` churn inside hot scrolling feeds (respecting BDUI registry constraints).

### 2. Lists, Scroll Containers & Media Memory
- **`LazyVStack` / `LazyVGrid` non-recycling OOM:** Unlike `List` (`UICollectionView`-backed on `[iOS 16+]`), `LazyVStack` in `ScrollView` never unloads materialized rows, causing monotonic memory growth to Jetsam OOM on long or media-heavy feeds. On `[iOS 27+]`, audit migrations from `List` to `LazyVStack` for `.reorderable()` / `.swipeActionsContainer()`.
- **Main-thread image decoding & `AsyncImage` limits:** Synchronous `UIImage(data:)` or full-resolution bitmaps in scroll cells cause main-thread hitches and RAM spikes; require off-main-actor ImageIO downsampling (`CGImageSourceCreateThumbnailAtIndex` with `kCGImageSourceShouldCache: false`, `kCGImageSourceCreateThumbnailFromImageAlways: true`, `kCGImageSourceThumbnailMaxPixelSize`) or `byPreparingForDisplay()` (`[iOS 15+]`). On `[iOS 15–26]`, flag bare `AsyncImage` in scrolling feeds when the repo already provides an image cache/loader (`Nuke`/`Kingfisher`/`SDWebImage` or `Shared UI Roots`).

### 3. Main-Thread Stalls & GPU Overdraw
- Synchronous large JSON/BDUI decoding, double decoding (`JSONSerialization` → `Data` → `JSONDecoder`), `Data(contentsOf:)`, crypto, or `DispatchSemaphore.wait()` on `@MainActor` — including `[Swift 6.2+]` `nonisolated async` missing `@concurrent` when `SWIFT_APPROACHABLE_CONCURRENCY = explicit_on` (`SE-0461`) or heavy utilities implicitly isolated under `SWIFT_DEFAULT_ACTOR_ISOLATION = MainActor` (`SE-0466`).
- **`[iOS 26+]` Liquid Glass overdraw:** `.glassEffect()` inside scrolling rows or one giant `GlassEffectContainer` wrapping scroll regions.

### 4. Persistence Hot Loops (`SwiftData`, `CoreData`, `GRDB`/`SQLite`)
- **`[iOS 17+]` `@ModelActor` main-actor trap:** Constructing `@ModelActor(modelContainer:)` on `@MainActor` binds `DefaultSerialModelExecutor` to main-actor contention; construct from `Task.detached` or a `@concurrent` factory (`[Swift 6.2+]`).
- **`save()` inside loops:** Per-item `save()` or unbatched SQLite writes cause repeated `fsync` stalls; batch in transactions.
- **Unbounded queries & N+1 faulting:** Main-actor `@Query`/`FetchDescriptor` without limits/predicates (`#Index` only when `ios_min >= 18`), CoreData `NSManagedObject` loops without `relationshipKeyPathsForPrefetching` or `fetchBatchSize`, or blocking `dbQueue.read` on `@MainActor` under heavy concurrent writes.

## Proof & Guardrails

- Trace: **hot-path frequency/scale → exact quoted lines → concrete cost (O(N) invalidation, main-thread stall, unbounded RAM, N× `fsync`) → `ios_min`-safe fix**.
- Do **not** recommend blanket `: Equatable` on `View` structs (stale-UI hazard), `InlineArray`/`Span`/`~Copyable` on ordinary UI/networking, or optimizations on small static screens.
