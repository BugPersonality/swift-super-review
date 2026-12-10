# Lens: SwiftUI Invalidation (`swiftui-invalidation`)

Find `View.body` invalidation cascades, expensive work inside speculative `View.init`/`body`, and over-broad state subscriptions that drop frames on hot UI paths. Respect `ios_min` in [version gates](../shared/version-gates.md).

## 1. Baseline Invalidation Traps (`[All iOS / iOS 15+]`)

1. **High-frequency reads in a parent `View`:** Reading timers, scroll offsets, search input, or rapidly changing `@Published` properties in a root `View.body` re-evaluates every child subtree. Isolate rapidly changing fragments into dedicated `private struct` subviews (each `View` is an invalidation boundary).
2. **Monolithic `ObservableObject` fan-out:** One `ObservableObject` aggregating unrelated `@Published` fields observed across every row/section redraws the whole screen on a single flag flip. Passing `vm.favorites.contains(item.id)` via a shared object into every row invalidates all visible rows when one favorite toggles — pass scoped primitives (`let isFavorite: Bool`) so SwiftUI's POD diff skips unchanged rows.
3. **High-frequency `@Environment`:** Propagating scroll offset, keyboard geometry, timer ticks, or animation progress via `.environment(...)` / `.environmentObject(...)` invalidates the entire subtree beneath injection.
4. **Speculative `View.init` & heavy `body` work:** SwiftUI invokes `View.init()` speculatively even for off-screen rows. Flag inside `init` or `body`:
   - allocating `DateFormatter()`, `NumberFormatter()`, `ISO8601DateFormatter()`, `NSRegularExpression`, or `JSONDecoder()` per render (use cached static formatters or `.formatted(...)` `[iOS 15+]`);
   - inline `O(N log N)` `.filter { ... }.sorted { ... }` or heavy mapping inside `ForEach`/`body` on changing collections;
   - synchronous disk/`Bundle`/`UserDefaults` reads or large `AttributedString` construction inside repeating cells.
5. **`AnyView` on hot paths:** Type-erasing dynamic rows inside `ForEach`, lists, or scrolling BDUI feeds defeats static structural diffing and causes subtree rebuilds (respect BDUI registry constraints; suggest `@ViewBuilder switch` only where modularly compatible).

## 2. Version-Gated Checks (Verify `Project Profile` First!)

- **`[iOS 17+]` Hidden `@Observable` subscriptions:** Reading a whole collection (`vm.favorites.contains(item.id)`) or a computed property that touches multiple stored `@Observable` fields inside a row's `body` subscribes every visible row to every mutation of that collection/field set.
- **`[iOS 26+]` Liquid Glass GPU overdraw:** `.glassEffect()` on scrolling `List`/`LazyVStack` rows (double blur + GPU overdraw per frame) or one oversized `GlassEffectContainer` wrapping unrelated or scrolling regions.

## 3. Amdahl False-Positive Guardrails

- Never demand blanket `: Equatable` + `.equatable()` on `View` structs (introduces stale-UI bugs when fields are added later).
- Ignore `.filter`/`.sorted` on small constant collections inside static screens.
- Never suggest migrating `ObservableObject` to `@Observable` when `ios_min < 17.0`.
