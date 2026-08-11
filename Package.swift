// swift-tools-version: 6.0
import PackageDescription

let package = Package(
    name: "PushctlCapacitor",
    platforms: [.iOS(.v15)],
    products: [
        .library(name: "PushctlCapacitor", targets: ["PushctlPlugin"]),
    ],
    dependencies: [
        .package(url: "https://github.com/ionic-team/capacitor-swift-pm.git", "7.0.0"..<"9.0.0"),
        .package(url: "https://github.com/Flowgistics/Pushctl-iOS-SDK.git", from: "0.1.0"),
    ],
    targets: [
        .target(
            name: "PushctlPlugin",
            dependencies: [
                .product(name: "Capacitor", package: "capacitor-swift-pm"),
                .product(name: "Cordova", package: "capacitor-swift-pm"),
                .product(name: "Pushctl", package: "Pushctl-iOS-SDK"),
            ],
            path: "ios/Sources/PushctlPlugin"
        ),
    ]
)
