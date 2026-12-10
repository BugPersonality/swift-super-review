import BDUIShared
import DesignSystem
import Foundation

public struct LoyaltyOfferDTO: Decodable, Sendable {
    public let title: String
    public let perks: [String]
    public let spacing: Int32
    public let ctaButton: ActionButtonDTO?
    public let clickEvent: String

    public init(
        title: String,
        perks: [String],
        spacing: Int32,
        ctaButton: ActionButtonDTO?,
        clickEvent: String
    ) {
        self.title = title
        self.perks = perks
        self.spacing = spacing
        self.ctaButton = ctaButton
        self.clickEvent = clickEvent
    }
}

public struct LoyaltyOfferButtonState: Equatable, Sendable {
    public let title: String
    public let isPrimary: Bool
    public let deeplink: URL
}

public struct LoyaltyOfferViewState: Equatable, Sendable {
    public let title: String
    public let perks: [String]
    public let rawSpacing: Int32
    public let ctaButton: LoyaltyOfferButtonState?
    public let clickEvent: String
}

public struct LoyaltyOfferWidgetMapper {
    public init() {}

    public func map(_ dto: LoyaltyOfferDTO) -> LoyaltyOfferViewState? {
        let trimmedTitle = dto.title.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !trimmedTitle.isEmpty else { return nil }

        let validPerks = dto.perks
            .map { $0.trimmingCharacters(in: .whitespacesAndNewlines) }
            .filter { !$0.isEmpty }
        guard !validPerks.isEmpty else { return nil }

        return LoyaltyOfferViewState(
            title: trimmedTitle,
            perks: validPerks,
            rawSpacing: dto.spacing,
            ctaButton: mapLocalButton(dto.ctaButton),
            clickEvent: dto.clickEvent
        )
    }

    // Reimplements ActionButtonMapper locally because LoyaltyOfferWidgetView uses a custom capsule renderer
    // instead of ActionButtonCardView.
    private func mapLocalButton(_ dto: ActionButtonDTO?) -> LoyaltyOfferButtonState? {
        guard let dto else { return nil }
        let title = dto.title.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !title.isEmpty,
              let rawLink = dto.deeplink?.trimmingCharacters(in: .whitespacesAndNewlines),
              let url = URL(string: rawLink),
              url.scheme != nil
        else {
            return nil
        }

        let isPrimary = (dto.style?.lowercased() ?? "primary") == "primary"
        return LoyaltyOfferButtonState(title: title, isPrimary: isPrimary, deeplink: url)
    }
}
