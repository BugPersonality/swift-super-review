import BDUICore
import SwiftUI

public struct ProfileScreenView: View {
    @State private var isActivating = false
    private let formatter: any LoyaltyBadgeFormatting = LoyaltyBadgeFormatterFactory.makeDefault()

    public init() {}

    public var body: some View {
        BDUIContainer(isFromProfile: true) {
            VStack(alignment: .leading, spacing: 12) {
                Text(formatter.format(tier: "Gold", points: 1250))
                    .font(.subheadline)

                ProfileBonusButton(title: "Активировать бонусы", isLoading: isActivating) {
                    isActivating = true
                }
            }
        }
    }
}
