// swift-tools-version: 5.10
import PackageDescription

let package = Package(
    name: "BDUIMemoryEval04",
    platforms: [
        .iOS(.v15)
    ],
    targets: [
        .target(name: "DesignSystem", path: "Modules/DesignSystem"),
        .target(name: "BDUIShared", path: "Modules/BDUI/Shared"),
        .target(
            name: "LoyaltyOfferWidget",
            dependencies: ["DesignSystem", "BDUIShared"],
            path: "Modules/BDUI/Widgets/LoyaltyOffer"
        )
    ]
)
