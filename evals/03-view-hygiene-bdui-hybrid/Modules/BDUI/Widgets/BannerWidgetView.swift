import SwiftUI

public struct BannerWidgetModel: Identifiable, Equatable {
    public let id: String
    public let title: String
    public let subtitle: String
    public let actionId: String
}

public struct BannerWidgetView: View {
    private let model: BannerWidgetModel
    private let onAction: (String) -> Void

    public init(model: BannerWidgetModel, onAction: @escaping (String) -> Void) {
        self.model = model
        self.onAction = onAction
    }

    public var body: some View {
        Button {
            onAction(model.actionId)
        } label: {
            VStack(alignment: .leading, spacing: 4) {
                Text(model.title).font(.headline)
                Text(model.subtitle).font(.subheadline).foregroundStyle(.secondary)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(12)
        }
    }
}
