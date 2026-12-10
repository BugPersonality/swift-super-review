import BDUICore
import Foundation

public struct FeatureTileItemDTO: Decodable, Equatable, Sendable {
    public let id: String
    public let title: String
    public let subtitle: String

    public init(id: String, title: String, subtitle: String) {
        self.id = id
        self.title = title
        self.subtitle = subtitle
    }
}

public struct FeatureGridDTO: Decodable, Equatable, Sendable {
    public let title: String
    @LossyArray public var tiles: [FeatureTileItemDTO]

    public init(title: String, tiles: [FeatureTileItemDTO]) {
        self.title = title
        self._tiles = LossyArray(wrappedValue: tiles)
    }
}

public struct FeatureTileState: Identifiable, Equatable, Sendable {
    public let id: String
    public let title: String
    public let subtitle: String
}

public struct FeatureGridViewState: Equatable, Sendable {
    public let title: String
    public let tiles: [FeatureTileState]
}

public struct FeatureGridWidgetMapper {
    public init() {}

    public func map(_ dto: FeatureGridDTO) -> FeatureGridViewState? {
        let title = dto.title.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !title.isEmpty else { return nil }

        let mappedTiles: [FeatureTileState] = dto.tiles.compactMap { tile in
            let tileTitle = tile.title.trimmingCharacters(in: .whitespacesAndNewlines)
            guard !tile.id.isEmpty, !tileTitle.isEmpty else { return nil }
            return FeatureTileState(id: tile.id, title: tileTitle, subtitle: tile.subtitle)
        }

        // BUG: All-or-nothing count equality hides the entire grid widget if a single tile item is invalid.
        guard !mappedTiles.isEmpty, mappedTiles.count == dto.tiles.count else {
            return nil
        }

        return FeatureGridViewState(title: title, tiles: mappedTiles)
    }
}
