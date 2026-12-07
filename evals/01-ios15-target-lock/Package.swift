// swift-tools-version: 5.10
import PackageDescription

let package = Package(
    name: "CheckoutFeature",
    platforms: [
        .iOS(.v15)
    ],
    products: [
        .library(name: "Checkout", targets: ["Checkout"])
    ],
    targets: [
        .target(
            name: "Checkout",
            path: "Sources/Checkout"
        )
    ]
)
