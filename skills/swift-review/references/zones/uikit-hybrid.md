# Zone Overlay: UIKit & SwiftUI–UIKit Hybrid

Apply to every module classified as `uikit-hybrid` in the Phase 0 `Zone Map` (pure UIKit controllers/views, `UIHostingController` hosts, or `UIViewRepresentable` / `UIViewControllerRepresentable` bridges).

## 1. `UIHostingController` Lifecycle, Containment & Cell Reuse

- **Child VC containment:** Embedding a `UIHostingController` inside a `UIViewController` requires the full containment sequence (`addChild`, subview + constraints, `didMove(toParent:)`) and symmetric teardown (`willMove(toParent: nil)`, remove from superview, `removeFromParent()`). Missing containment breaks safe areas, trait propagation, rotation, and `.task`/`.onAppear`.
- **Cell reuse & dynamic sizing:** Hosting SwiftUI inside `UITableViewCell` / `UICollectionViewCell` must reuse a single hosting mechanism without leaking `@State` across recycled cells and invalidate layout cleanly (`sizingOptions` / `UIHostingConfiguration` only when `ios_min >= 16`; otherwise update `rootView` and invalidate intrinsic content size / collection layout).
- **Root-view retain cycle:** Flag `UIHostingController(rootView: SomeView(onClose: { self.dismiss(...) }))` capturing the owning `UIViewController` strongly when the controller retains `hostingController`.

## 2. `UIViewRepresentable` & `UIViewControllerRepresentable` Bridges

- **`Coordinator` retain cycles:** Direct method references (`control.onTap = context.coordinator.handleTap`) strongly capture `coordinator`; require `[weak coordinator]` or a `weak` delegate.
- **`updateUIView` / `updateUIViewController` purity & stale `parent`:** Push state downward only with equality guards (`if uiView.text != text { uiView.text = text }`), refresh `context.coordinator.parent = self`, and flag synchronous `@Binding` / `@State` mutation inside `updateUIView` (including via delegate callbacks fired synchronously by programmatic UIKit updates) — triggers `"Modifying state during view update"` and update loops.
- **Teardown:** Clean up KVO tokens, `NotificationCenter` observers, `CADisplayLink`, `Timer`, `AVPlayer` periodic time observers, and `WKScriptMessageHandler` (`userContentController.add` retains strongly) in `dismantleUIView(_:coordinator:)` or `Coordinator.deinit`.

## 3. Navigation, `@MainActor` & Version-Gated Platform Rules

- Verify single ownership of push/pop/present/dismiss across UIKit Coordinators/Routers and SwiftUI sheets/navigation; flag double-dismiss races, `present` on an already-presenting VC, and missing `[weak self]` in navigation callbacks.
- All `UIView`, `UIViewController`, `CALayer`, and `UIApplication` mutations must execute on `@MainActor`.
- **`[iOS 27+]` ONLY (per [version gates](../shared/version-gates.md)):**
  - Flag legacy `UIApplicationDelegate`-only window lifecycle without `UISceneDelegate`.
  - Flag `UIScreen.main.bounds` and hardcoded portrait widths that break resizable iPhone windows / mirroring.
  - On `ios_min < 27`, do not enforce iOS 27-only scene or resize gates unless repo docs opt in.
