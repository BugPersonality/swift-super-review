import SwiftUI

public struct ProductCardWidgetModel: Identifiable, Equatable {
    public let id: String
    public let title: String
    public let formattedPrice: String
    public let actionId: String
}

public struct ProductCardWidgetView: View {
    private let model: ProductCardWidgetModel
    private let onAction: (String) -> Void

    public init(model: ProductCardWidgetModel, onAction: @escaping (String) -> Void) {
        self.model = model
        self.onAction = onAction
    }

    public var body: some View {
        HStack {
            Text(model.title).font(.body)
            Spacer()
            Text(model.formattedPrice).font(.headline)
        }
        .padding(12)
        .contentShape(Rectangle())
        .onTapGesture {
            onAction(model.actionId)
        }
    }
}
