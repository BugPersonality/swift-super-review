# Lens: SwiftUI & iOS Performance

Find verifiable, hot-path performance and memory regressions (scroll jank,
invalidation cascades, main-thread stalls, Jetsam OOM, persistence hot loops).
Skip cold-path micro-optimizations.

**HARD TARGET LOCK:** Check `Project Profile` and
[version gates](../shared/version-gates.md) before recommending any fix API.

## What to Check

### 1. View `body` Invalidation Cascades & State Over-Broadcasting
- **Monolithic state fan-out:** an `ObservableObject` (`@Published` triggers
  whole-object invalidation) or shared `@Observable` collection read inside
  every row (e.g., `vm.favorites.contains(item.id)`) causes all N visible rows
  to re-evaluate when 1 item changes. Pass scoped primitives
  (`let isFavorite: Bool`) or per-row models so SwiftUI's diff skips unchanged
  rows.
- **High-frequency root / `@Environment` updates:** injecting scroll offset,
  timer ticks, animation progress, or per-keystroke search state into
  `.environment(...)` or reading it at a high parent `body` invalidates the
  entire subtree. Isolate high-frequency reads into small leaf subviews (or
  `Canvas`/`TimelineView`).
- **Layout feedback loops:** `GeometryReader` + `PreferenceKey` mutating parent
  state on every layout pass (suggest `.onGeometryChange` /
  `.onScrollGeometryChange` **only** if `ios_min >= 18`).

### 2. Expensive Work Inside `View.init` & `body`
- **Formatter / parser allocations:** instantiating `DateFormatter()`,
  `NumberFormatter()`, `ISO8601DateFormatter()`, `NSRegularExpression`, or
  `JSONDecoder()` inside `View.init` or `body` (SwiftUI calls `View.init`
  speculatively even for off-screen rows). Use cached/static formatters or
  `.formatted(...)` (`[iOS 15+]`).
- **Inline collection / BDUI work in `body` / `ForEach`:** `O(N log N)`
  `.filter { ... }.sorted { ... }`, dictionary grouping, or heavy BDUI widget/
  attribute mapping inside `body` re-executes on every unrelated state tick.
- **`AnyView` in hot lists / BDUI feeds:** type-erasing dynamic rows inside
  scrolling containers defeats static structural diffing and forces extra
  allocations/rebuilds (flag when hot-path churn is provable, respecting BDUI
  registry constraints).

### 3. Lists, Scroll Containers & Memory Growth
- **`LazyVStack` / `LazyVGrid` non-recycling OOM:** unlike `List` (backed by
  `UICollectionView` cell recycling on `[iOS 16+]`), `LazyVStack` inside
  `ScrollView` lazily creates views but **does not unload materialized views**
  as the user scrolls. On long or media-heavy feeds, memory grows monotonically
  to Jetsam OOM.
- **`[iOS 27+]` watch-item:** migrating long feeds off `List` to `ScrollView` +
  `LazyVStack` just to use `.reorderable()` or `.swipeActionsContainer()`
  re-introduces unbounded memory growth — verify feed bounds.

### 4. Main-Thread Blocking, Images & Rendering
- **Main-thread image decoding:** synchronous `UIImage(data:)` or rendering
  full-resolution images into small scroll cells decodes multi-megabyte bitmaps
  on the main thread. Recommend background ImageIO downsampling
  (`CGImageSourceCreateThumbnailAtIndex` with `kCGImageSourceShouldCache: false`,
  `kCGImageSourceCreateThumbnailFromImageAlways: true`,
  `kCGImageSourceThumbnailMaxPixelSize`) or `byPreparingForDisplay()`
  (`[iOS 15+]`) off main actor.
- **Main-thread CPU/IO stalls:** synchronous `JSONDecoder().decode` of large
  API/BDUI payloads, `Data(contentsOf:)`, or heavy crypto/compression on
  `@MainActor` — including `[Swift 6.2+]` `nonisolated async` missing
  `@concurrent` under `SWIFT_APPROACHABLE_CONCURRENCY = YES` (`SE-0461`).
- **`[iOS 26+]` Liquid Glass GPU overdraw:** `.glassEffect()` on scrolling list
  rows or one giant `GlassEffectContainer` wrapping scroll regions.

### 5. Persistence Hot Loops (SwiftData / CoreData / GRDB / SQLite)
- **`[iOS 17+]` SwiftData `@ModelActor` main-thread init trap:** creating
  `MyModelActor(modelContainer:)` directly on `@MainActor` binds its
  `DefaultSerialModelExecutor` to main-actor contention instead of background
  execution; construct from `Task.detached` or a `@concurrent` factory
  (`[Swift 6.2+]`).
- **Cross-thread context/model misuse:** passing non-`Sendable` `ModelContext`,
  `@Model`, or `NSManagedObject` across threads/actors instead of
  `PersistentIdentifier` / `NSManagedObjectID`.
- **`save()` inside loops:** calling `modelContext.save()` / `context.save()` /
  individual SQLite commits per item causes repeated `fsync` stalls — batch in
  transactions (e.g., per 500–1,000 rows or once at end).
- **Unbounded main-thread queries:** `@Query` / `FetchDescriptor` / CoreData /
  GRDB queries loading entire tables on `@MainActor` without limits/predicates
  (suggest SwiftData `#Index` **only** if `ios_min >= 18`).

## Proof & Guardrails

- **Always trace:** hot path frequency (per scroll frame / per keystroke / per
  row / per N items) → exact quoted lines → concrete cost (O(N) body invalidation,
  main-thread stall, unbounded memory, N× `fsync`).
- **Do NOT flag:**
  - Missing manual `Equatable` conformance on `View` structs (often introduces
    stale-UI bugs when fields are later added).
  - Cargo-cult `InlineArray` / `Span` / `~Copyable` suggestions on normal UI or
    networking code.
  - Cold-path screens (e.g., static 5-row settings screen).
