# Lens: UIKit Hybrid Safety (`uikit-hybrid-safety`)

Find runtime defects at SwiftUI↔UIKit boundaries (`UIViewRepresentable`, `UIViewControllerRepresentable`, `UIHostingController`) and in native UIKit controllers, navigation, and scene lifecycles.

## 1. `UIViewRepresentable` & `UIViewControllerRepresentable` (`[All iOS]`)

1. **`Coordinator` retain cycles:** Direct method references (`control.onTap = context.coordinator.handleTap`) strongly capture `coordinator`. When `coordinator` holds `parent` or `uiView`, require `[weak coordinator]` or a `weak` delegate.
2. **Synchronous update loops in `updateUIView` / `updateUIViewController`:** Mutating `@Binding`, `@State`, or `@Published` synchronously inside `updateUIView` — including via UIKit delegate callbacks fired synchronously by `uiView.text = ...` or `setContentOffset(...)` — triggers `"Modifying state during view update"` and infinite redraw loops. Guard downward writes with equality checks (`if uiView.text != text`) and fence programmatic updates from user callbacks.
3. **Stale `coordinator.parent`:** Caching `var parent: MyRepresentable` in `makeCoordinator()` without updating `context.coordinator.parent = self` in `updateUIView` invokes stale closures and outdated `@Binding` values.
4. **Missing teardown in `dismantleUIView`:** KVO tokens, `NotificationCenter` observers, `CADisplayLink`, `AVPlayer` periodic time observers, and `WKScriptMessageHandler` (`userContentController.add(coordinator, ...)` retains strongly) leak or crash after view removal if not torn down in `dismantleUIView(_:coordinator:)` or `Coordinator.deinit`.

## 2. `UIHostingController` Inside UIKit (`[All iOS]`)

1. **Broken child VC containment:** Adding `hostingController.view` without `addChild` + `didMove(toParent: self)` (and symmetric `willMove(toParent: nil)` / `removeFromParent()` on teardown) breaks `traitCollection`, safe areas, rotation, and `.task`/`.onAppear`.
2. **Cell reuse & dynamic sizing:** Recreating `UIHostingController` on every `cellForItemAt` stacks subviews and leaks memory; failing to invalidate sizing on SwiftUI content updates yields clipped cells (use `sizingOptions = .intrinsicContentSize` / `UIHostingConfiguration` only when `ios_min >= 16`; otherwise update `rootView` and invalidate intrinsic size / layout).
3. **`rootView` retain cycle:** Passing `{ self.dismiss(...) }` strongly capturing the owning `UIViewController` into `UIHostingController(rootView:)` while the VC retains `hostingController`.

## 3. Native UIKit & Platform Gates

- **Off-main-actor UIKit mutations:** Touching `UIView`, `UIViewController`, `UIApplication`, or `reloadData()` off `@MainActor`.
- **Strong delegates & invalid transitions:** Non-`weak` class-bound `delegate` references; calling `present(...)` when `presentedViewController != nil`; `popToViewController` with a controller absent from `navigationController.viewControllers` (`NSInvalidArgumentException`).
- **`[iOS 27+]` Mandatory `UISceneDelegate` (per [version gates](../shared/version-gates.md)):** Flag `UIApplicationDelegate`-only window setup without `UISceneDelegate` on targets requiring iOS 27+.

## 4. Non-Defects (Skip)

- Using UIKit, `UIHostingController`, or `UIViewRepresentable` in a hybrid module (never ask to rewrite in pure SwiftUI).
- Using `UIHostingController` instead of `UIHostingConfiguration` when `ios_min < 16`.
