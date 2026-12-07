import SwiftUI

public struct PromoOfferWidgetModel: Identifiable, Equatable {
    public let id: String
    public let title: String
    public let basePrice: Double
    public let discountPercent: Int
    public let screenContext: String
    public let actionId: String
}

// PR: leaks screen-specific branching and pricing calculation into a pure BDUI widget renderer.
public struct PromoOfferWidgetView: View {
    private let model: PromoOfferWidgetModel
    private let onAction: (String) -> Void

    public init(model: PromoOfferWidgetModel, onAction: @escaping (String) -> Void) {
        self.model = model
        self.onAction = onAction
    }

    public var body: some View {
        let finalPrice = model.basePrice * (1.0 - Double(model.discountPercent) / 100.0)
        VStack(alignment: .leading, spacing: 6) {
            Text(model.title).font(.headline)
            if model.screenContext == "checkout" {
                Text("Спеццена на чекауте: \(Int(finalPrice.rounded())) ₽")
                    .font(.subheadline)
            } else {
                Text("Итого: \(Int(finalPrice.rounded())) ₽")
                    .font(.subheadline)
            }
            Button("Выбрать") {
                onAction(model.actionId)
            }
        }
        .padding(12)
    }
}
