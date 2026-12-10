// swift-tools-version: 5.10
import PackageDescription

let package = Package(
    name: "BDUIChallengerEval05",
    platforms: [
        .iOS(.v16)
    ],
    targets: [
        .target(name: "DesignSystem", path: "Modules/DesignSystem"),
        .target(name: "BDUICore", path: "Modules/BDUI/Core"),
        .target(
            name: "HelpListWidget",
            dependencies: ["DesignSystem", "BDUICore"],
            path: "Modules/BDUI/Widgets/HelpList"
        ),
        .target(
            name: "FeatureGridWidget",
            dependencies: ["DesignSystem", "BDUICore"],
            path: "Modules/BDUI/Widgets/FeatureGrid"
        )
    ]
)
