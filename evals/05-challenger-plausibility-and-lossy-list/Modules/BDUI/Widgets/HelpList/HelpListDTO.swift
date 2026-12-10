import BDUICore
import Foundation

public enum HelpListBadgeDTO: String, Decodable, Equatable, Sendable {
    case updated = "UPDATED"
    case popular = "POPULAR"
    case unknown = "UNKNOWN"

    public init(from decoder: Decoder) throws {
        let container = try decoder.singleValueContainer()
        let raw = (try? container.decode(String.self)) ?? "UNKNOWN"
        self = HelpListBadgeDTO(rawValue: raw) ?? .unknown
    }
}

public struct HelpListItemDTO: Decodable, Equatable, Sendable {
    public let id: String
    public let prompt: String
    public let details: String
    public let linkTitle: String?
    public let linkURL: String?
    public let extraBadge: HelpListBadgeDTO?

    public init(
        id: String,
        prompt: String,
        details: String,
        linkTitle: String? = nil,
        linkURL: String? = nil,
        extraBadge: HelpListBadgeDTO? = nil
    ) {
        self.id = id
        self.prompt = prompt
        self.details = details
        self.linkTitle = linkTitle
        self.linkURL = linkURL
        self.extraBadge = extraBadge
    }
}

public struct HelpListDTO: Decodable, Equatable, Sendable {
    public let title: String
    public let topPadding: Int32
    @LossyArray public var items: [HelpListItemDTO]

    public init(title: String, topPadding: Int32, items: [HelpListItemDTO]) {
        self.title = title
        self.topPadding = topPadding
        self._items = LossyArray(wrappedValue: items)
    }
}
