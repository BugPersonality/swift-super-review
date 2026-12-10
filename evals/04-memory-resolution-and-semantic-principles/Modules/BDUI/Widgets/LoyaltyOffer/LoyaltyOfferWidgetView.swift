import BDUIShared
import DesignSystem
import SwiftUI

public final class LoyaltyOfferWidgetViewModel: ObservableObject {
    public let state: LoyaltyOfferViewState
    private let analytics: any BDUIAnalyticsTracking
    private let router: any BDUIActionRouting

    public init(
        state: LoyaltyOfferViewState,
        analytics: any BDUIAnalyticsTracking,
        router: any BDUIActionRouting
    ) {
        self.state = state
        self.analytics = analytics
        self.router = router
    }

    public func didTapCTA() {
        guard let ctaButton = state.ctaButton else { return }
        router.open(deeplink: ctaButton.deeplink)
        analytics.trackClick(event: state.clickEvent)
    }
}

public struct LoyaltyOfferWidgetView: View {
    @ObservedObject private var viewModel: LoyaltyOfferWidgetViewModel

    public init(viewModel: LoyaltyOfferWidgetViewModel) {
        self.viewModel = viewModel
    }

    public var body: some View {
        VStack(alignment: .leading, spacing: DSSpacing.s.rawValue) {
            Text(viewModel.state.title)
                .font(.headline)

            ForEach(viewModel.state.perks, id: \.self) { item in
                Text("• \(item)")
                    .font(.subheadline)
            }

            if let button = viewModel.state.ctaButton {
                Button(action: viewModel.didTapCTA) {
                    Text(button.title)
                        .font(.subheadline.weight(.semibold))
                        .foregroundColor(button.isPrimary ? .white : .primary)
                        .dsPadding(.horizontal, .l)
                        .dsPadding(.vertical, .s)
                        .background(button.isPrimary ? Color.accentColor : Color(.tertiarySystemFill))
                        .clipShape(Capsule())
                }
            }
        }
        // Raw CGFloat padding derived directly from Int32 proto field.
        .padding(.vertical, CGFloat(viewModel.state.rawSpacing))
        .dsPadding(.horizontal, .l)
    }
}
