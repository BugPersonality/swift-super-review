# Zone Overlay: UIKit & SwiftUI–UIKit Hybrid

Apply to every module classified as `uikit-hybrid` in the Phase 0 `Zone Map`
(pure UIKit controllers/views, `UIHostingController` hosts, or
`UIViewRepresentable` / `UIViewControllerRepresentable` bridges).

## Zone-Specific Checks

### 1. `UIHostingController` Lifecycle, Containment & Sizing
- **Child VC containment:** embedding a `UIHostingController` inside a
  `UIViewController` requires the full containment sequence (`addChild`,
  add subview + constraints, `didMove(toParent:)`) and clean teardown
  (`willMove(toParent: nil)`, remove from superview, `removeFromParent()`).
  Missing containment breaks safe areas, trait propagation, rotation, and
  lifecycle callbacks.
- **Cell reuse & dynamic sizing:** hosting SwiftUI inside `UITableViewCell` /
  `UICollectionViewCell` must avoid leaking hosted `@State` across reused cells
  and must invalidate layout cleanly (`sizingOptions` / `UIHostingConfiguration`
  only if `ios_min >= 16`; otherwise explicit `invalidateIntrinsicContentSize()`
  and rootView reset without recreating controllers per scroll tick).

### 2. `UIViewRepresentable` & `UIViewControllerRepresentable` Hygiene
- **`Coordinator` retain cycles:** passing method references directly
  (`button.onTap = context.coordinator.handleTap`) or capturing `coordinator`
  strongly inside closures/delegates leaks the bridge. Require `[weak coordinator]`
  (or `weak var delegate`).
- **`updateUIView` / `updateUIViewController` purity:** push state downward
  only, guarding redundant UIKit writes (`if uiView.text != text { uiView.text = text }`).
  Flag any synchronous mutation of `@Binding` or `@State` inside `updateUIView`
  (triggers `"Modifying state during view update"` and infinite update loops).
- **Observer / resource teardown:** KVO tokens, `NotificationCenter` observers,
  `CADisplayLink`, `Timer`, and `AVPlayer` observers created in `makeUIView` or
  `Coordinator` must be cleaned up in `dismantleUIView(_:coordinator:)` or
  `Coordinator.deinit`.

### 3. Navigation, Presentation & Coordinator Handoff
- Verify single ownership of push/pop/present/dismiss across UIKit
  `UINavigationController` / Coordinators and SwiftUI sheets or navigation
  links — flag double-dismiss races, orphaned modal flags, and navigation
  callbacks strongly capturing presenting view controllers (`[weak self]`
  missing).
- Preserve the module's existing UIKit Coordinator / Router pattern (check
  sibling files in `Zone Map`).

### 4. `@MainActor` UIKit Mutation Safety
- All `UIView`, `UIViewController`, `CALayer`, and `UIApplication` mutations
  must run on `@MainActor`.
- Flag URLSession / Combine / delegate / `nonisolated async` callbacks touching
  UIKit properties without hopping to `@MainActor`.

### 5. Version-Gated UIKit Platform Rules (Check `Project Profile`!)
- **`[iOS 27+]` ONLY (per [version gates](../shared/version-gates.md)):**
  - **Mandatory `UISceneDelegate`:** flag legacy `UIApplicationDelegate`-only
    window setup on targets with `ios_min >= 27` (or Xcode 27 SDK compliance).
  - **Resizable iPhone windows:** flag `UIScreen.main.bounds` and hardcoded
    portrait widths breaking multitasking / iPhone Mirroring.
- On `ios_min < 27`, do NOT enforce iOS 27-only `UISceneDelegate` or resize
  gates unless the repository's own docs/profile opt in.
