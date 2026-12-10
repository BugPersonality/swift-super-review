# Lens: Scroll, Lists & Images (`scroll-lists-and-images`)

Find scroll hitches, unbounded memory growth leading to Jetsam OOM in feeds, layout feedback loops, and main-thread image decoding. Respect `ios_min` in [version gates](../shared/version-gates.md).

## 1. Lists, Cell Recycling & Scroll Geometry (`[All iOS / iOS 15+]`)

1. **`LazyVStack` / `LazyVGrid` non-recycling OOM:** Unlike `List` (`UICollectionView`-backed on `[iOS 16+]`) or `UICollectionView`, `LazyVStack` inside `ScrollView` lazily creates rows but **never unloads or recycles** materialized views — memory grows monotonically to Jetsam OOM on long catalogs, chats, or media feeds.
   - **`[iOS 27+]` Migration watch:** Moving long feeds from `List` to `ScrollView` + `LazyVStack` to adopt `.reorderable()` or `.swipeActionsContainer()` re-introduces unbounded memory growth — verify feed size bounds and cell weight.
2. **Eager `VStack`/`HStack` inside `ScrollView`:** Rendering unbounded dynamic server/BDUI collections in a non-lazy stack materializes all N rows upfront, stalling the first frame and spiking RAM.
3. **`GeometryReader` + `PreferenceKey` feedback loops:** Reporting cell size/offset upward through `PreferenceKey` into parent `@State` on every scroll frame causes repeated layout passes. Suggest `.onGeometryChange` / `.onScrollGeometryChange` **only** when `ios_min >= 18`; on `[iOS 15–17]`, require change thresholds or equality guards before mutating `@State`.
4. **Unstable feed IDs:** Computed `UUID()` or shifting indices on pagination force SwiftUI to tear down cells and restart image loads.

## 2. Image Decoding, Caching & GPU Effects (`[All iOS]`)

1. **Main-thread full-resolution image decoding:** Synchronous `UIImage(data:)` or displaying full-size photos (e.g., 12 MP ≈ 48 MB uncompressed RGBA) directly inside scroll cells causes 20–100 ms hitches and RAM spikes. Require off-main-actor downsampling via ImageIO (`CGImageSourceCreateThumbnailAtIndex` with `kCGImageSourceShouldCache: false`, `kCGImageSourceCreateThumbnailFromImageAlways: true`, `kCGImageSourceThumbnailMaxPixelSize`, `kCGImageSourceCreateThumbnailWithTransform: true`) or background `byPreparingForDisplay()` (`[iOS 15+]`; under `[Swift 6.2+]` `SE-0461`, mark `@concurrent`).
2. **`AsyncImage` limitations in feeds:** On `[iOS 15–26]`, stock `AsyncImage(url:)` lacks disk-cache control, downsampling, and custom headers, causing redundant downloads/decodes across cell recreations — check `Shared UI Roots` and project dependencies (`Nuke`, `Kingfisher`, `SDWebImage`, custom image loaders). On `[iOS 27+]`, `AsyncImage(request: URLRequest)` supports shared `URLSession` cache policies, but full-resolution downsampling still matters.
3. **Per-cell offscreen GPU passes:** Unnecessary `.shadow(...)` without a fixed path/shape, `.blur(...)`, `.compositingGroup()`, or `.drawingGroup()` on every row of a long scrolling list.

## 3. Proof Requirement

Cite: (1) container and data source proving large N or heavy cells, (2) exact expensive lines, (3) FPS or RAM impact, and (4) an `ios_min`-compatible fix.
