import DesignSystem
import Foundation

public enum HelpListBadge: Equatable, Sendable {
    case updated
    case popular
}

public struct HelpListLink: Equatable, Sendable {
    public let title: String
    public let url: URL
}

public struct HelpListItemState: Identifiable, Equatable, Sendable {
    public let id: String
    public let prompt: String
    public let details: String
    public let link: HelpListLink?
    public let badge: HelpListBadge?
}

public struct HelpListViewState: Equatable, Sendable {
    public let title: String
    public let topSpacing: DSSpacing
    public let items: [HelpListItemState]
}

public struct HelpListWidgetMapper {
    public init() {}

    public func map(_ dto: HelpListDTO) -> HelpListViewState? {
        // Required root contract invariant: hide the widget when title is empty.
        let trimmedTitle = dto.title.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !trimmedTitle.isEmpty else { return nil }

        // Lossy per-item filtering: drop invalid individual items, hide widget only when 0 valid items remain.
        let mappedItems = dto.items.compactMap(mapItem)
        guard !mappedItems.isEmpty else { return nil }

        // Map proto Int32 topPadding to DesignSystem spacing token instead of raw CGFloat padding.
        let topSpacing: DSSpacing = dto.topPadding == 0 ? .xs : .m

        return HelpListViewState(
            title: trimmedTitle,
            topSpacing: topSpacing,
            items: mappedItems
        )
    }

    private func mapItem(_ dto: HelpListItemDTO) -> HelpListItemState? {
        let prompt = dto.prompt.trimmingCharacters(in: .whitespacesAndNewlines)
        let details = dto.details.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !dto.id.isEmpty, !prompt.isEmpty, !details.isEmpty else {
            return nil
        }

        let link: HelpListLink?
        if let rawTitle = dto.linkTitle?.trimmingCharacters(in: .whitespacesAndNewlines),
           !rawTitle.isEmpty,
           let rawURL = dto.linkURL?.trimmingCharacters(in: .whitespacesAndNewlines),
           let url = URL(string: rawURL),
           url.scheme != nil
        {
            link = HelpListLink(title: rawTitle, url: url)
        } else {
            link = nil
        }

        // Forward-compatible extra badge: UNKNOWN degrades cleanly to nil without hiding the item.
        let badge: HelpListBadge?
        switch dto.extraBadge {
        case .updated:
            badge = .updated
        case .popular:
            badge = .popular
        case .unknown, .none:
            badge = nil
        }

        return HelpListItemState(
            id: dto.id,
            prompt: prompt,
            details: details,
            link: link,
            badge: badge
        )
    }
}
