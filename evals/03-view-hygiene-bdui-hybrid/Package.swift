// swift-tools-version: 5.10
import PackageDescription

let package = Package(
    name: "HybridAppEval03",
    platforms: [
        .iOS(.v15)
    ],
    targets: [
        .target(name: "BDUIWidgets", path: "Modules/BDUI/Widgets"),
        .target(name: "Orders", path: "Modules/Features/Orders")
    ]
)
