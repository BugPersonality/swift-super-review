import Foundation
import SwiftUI

public struct ActionButtonDTO: Decodable, Sendable {
    public let title: String
    public let style: String?
    public let deeplink: String?

    public init(title: String, style: String?, deeplink: String?) {
        self.title = title
        self.style = style
        self.deeplink = deeplink
    }
}

public enum ActionButtonStyle: Equatable, Sendable {
    case primary
    case secondary
    case subtle
}

public struct ActionButtonModel: Equatable, Sendable {
    public let title: String
    public let style: ActionButtonStyle
    public let deeplink: URL

    public init(title: String, style: ActionButtonStyle, deeplink: URL) {
        self.title = title
        self.style = style
        self.deeplink = deeplink
    }
}

public enum ActionButtonMapper {
    public static func map(_ dto: ActionButtonDTO?) -> ActionButtonModel? {
        guard let dto else { return nil }
        let trimmedTitle = dto.title.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !trimmedTitle.isEmpty,
              let rawLink = dto.deeplink?.trimmingCharacters(in: .whitespacesAndNewlines),
              let url = URL(string: rawLink),
              url.scheme != nil
        else {
            return nil
        }

        let style: ActionButtonStyle
        switch dto.style?.lowercased() {
        case "secondary":
            style = .secondary
        case "subtle":
            style = .subtle
        default:
            style = .primary
        }

        return ActionButtonModel(title: trimmedTitle, style: style, deeplink: url)
    }
}

/// Shared visual renderer that wraps the button in an elevated opaque card container.
/// Widgets requiring compact inline or custom capsule styling may render `ActionButtonModel` directly
/// while still reusing `ActionButtonMapper` for DTO mapping.
public struct ActionButtonCardView: View {
    private let model: ActionButtonModel
    private let action: () -> Void

    public init(model: ActionButtonModel, action: @escaping () -> Void) {
        self.model = model
        self.action = action
    }

    public var body: some View {
        Button(action: action) {
            Text(model.title)
                .font(.headline)
                .frame(maxWidth: .infinity, minHeight: 48)
                .background(Color(.secondarySystemBackground))
                .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
                .shadow(color: Color.black.opacity(0.08), radius: 6, y: 2)
        }
    }
}

public protocol BDUIAnalyticsTracking {
    func trackClick(event: String)
}

public protocol BDUIActionRouting {
    func open(deeplink: URL)
}
