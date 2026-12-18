# Lens: SwiftUI Invalidation (`swiftui-invalidation`)

Find `View.body` invalidation cascades, expensive work inside speculative `View.init`/`body`, and over-broad state subscriptions that drop frames on hot UI paths. Respect `ios_min` in [version gates](../shared/version-gates.md).

## 1. Baseline Invalidation Traps (`[All iOS / iOS 15+]`)

1. **High-frequency reads:** Trace timer, scroll offset or search input changes to dependent views. Check which expensive work repeats before recommending a smaller observation boundary.
2. **`ObservableObject` fan-out:** Identify the publisher, actual subscribers and work each performs. Distinguish invalidation from body evaluation and visible redraw. Check whether scoped inputs would avoid the work.
3. **`@Environment`:** Identify readers of the changing value and the affected portion of the hierarchy.
4. **Speculative `View.init` & heavy `body` work:** SwiftUI invokes `View.init()` speculatively even for off-screen rows. Flag inside `init` or `body`:
   - allocating `DateFormatter()`, `NumberFormatter()`, `ISO8601DateFormatter()`, `NSRegularExpression`, or `JSONDecoder()` per render (use cached static formatters or `.formatted(...)` `[iOS 15+]`);
   - inline `O(N log N)` `.filter { ... }.sorted { ... }` or heavy mapping inside `ForEach`/`body` on changing collections;
   - synchronous disk/`Bundle`/`UserDefaults` reads or large `AttributedString` construction inside repeating cells.
5. **`AnyView` on hot paths:** Check identity, row construction and actual rebuild frequency. Preserve BDUI registry requirements when evaluating a `@ViewBuilder switch`.

## 2. Version-Gated Checks (Verify `Project Profile` First!)

- **`[iOS 17+]` `@Observable` subscriptions:** Identify which properties each row reads, including computed dependencies such as `vm.favorites.contains(item.id)`. Trace mutations to their consumers.
- **`[iOS 26+]` Liquid Glass:** Check affected regions and rendering measurements before attributing GPU overdraw to `.glassEffect()` or a `GlassEffectContainer`.

## 3. Amdahl False-Positive Guardrails

- Never demand blanket `: Equatable` + `.equatable()` on `View` structs (introduces stale-UI bugs when fields are added later).
- Ignore `.filter`/`.sorted` on small constant collections inside static screens.
- Never suggest migrating `ObservableObject` to `@Observable` when `ios_min < 17.0`.
