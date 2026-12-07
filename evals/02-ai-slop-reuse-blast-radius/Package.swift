// swift-tools-version: 5.10
import PackageDescription

let package = Package(
    name: "HybridAppEval02",
    platforms: [
        .iOS(.v16)
    ],
    targets: [
        .target(name: "DesignSystem", path: "Modules/DesignSystem"),
        .target(name: "BDUICore", path: "Modules/BDUI/Core"),
        .target(name: "Profile", dependencies: ["DesignSystem", "BDUICore"], path: "Modules/Features/Profile"),
        .target(name: "HomeFeed", dependencies: ["BDUICore"], path: "Modules/Features/HomeFeed"),
        .target(name: "Catalog", dependencies: ["BDUICore"], path: "Modules/Features/Catalog")
    ]
)
