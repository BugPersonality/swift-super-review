import Foundation

// AI SLOP: 1-implementation protocol + factory wrapping a 1-line pure string format.
protocol LoyaltyBadgeFormatting {
    func format(tier: String, points: Int) -> String
}

final class DefaultLoyaltyBadgeFormatter: LoyaltyBadgeFormatting {
    func format(tier: String, points: Int) -> String {
        "Уровень \(tier) · \(points) бонусов"
    }
}

enum LoyaltyBadgeFormatterFactory {
    static func makeDefault() -> any LoyaltyBadgeFormatting {
        DefaultLoyaltyBadgeFormatter()
    }
}
