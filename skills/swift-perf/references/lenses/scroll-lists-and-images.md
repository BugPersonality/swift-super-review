# Lens: Scroll, Lists & Images (`scroll-lists-and-images`)

Find scroll hitches, unbounded memory growth leading to Jetsam OOM in feeds, layout feedback loops, and main-thread image decoding. Respect `ios_min` in [version gates](../shared/version-gates.md).

## 1. Lists, Cell Recycling & Scroll Geometry (`[All iOS / iOS 15+]`)

1. **Row retention:** For `List`, `LazyVStack`, `LazyVGrid` or `UICollectionView`, trace pagination bounds, row state, retained images and eviction. A container choice or migration alone proves neither unbounded growth nor Jetsam termination.
2. **Eager stacks:** Verify how many items the `VStack` or `HStack` receives on first display and what each row creates. Check pagination and upstream limits before assuming an unbounded feed.
3. **Layout feedback:** Trace `GeometryReader` → `PreferenceKey` → state write → layout. Verify that the write changes the observed geometry again. Check existing equality guards before proposing a change.
4. **Unstable feed IDs:** Check whether a computed `UUID()` or reindexing changes identity for the same item. Trace actual image request cancellation, caching and restart behavior.

## 2. Image Decoding, Caching & GPU Effects (`[All iOS]`)

1. **Image decoding:** Trace the requested pixel size, data source, decode or resize work, execution context and display size. A `UIImage(data:)` call alone cannot establish when decoding runs or how long it takes. For verified excess work, check the project loader before proposing ImageIO downsampling or `byPreparingForDisplay()`.
2. **Repeated loads:** Check `AsyncImage` request identity, response cache policy and existing loaders in the target. Verify repeated downloads or decodes before recommending a cache or loader change.
3. **Per-cell offscreen GPU passes:** Unnecessary `.shadow(...)` without a fixed path/shape, `.blur(...)`, `.compositingGroup()`, or `.drawingGroup()` on every row of a long scrolling list.

## 3. Proof Requirement

Cite the workload, relevant source lines and proven work. For a suspected runtime effect, identify the missing profile and comparison in Section 4. Recommend an `ios_min`-compatible fix only for a confirmed problem.
