import Foundation
import SwiftUI

// PR: leaks business calculation, NumberFormatter allocation, mirrored @State, and URLSession networking into View.
struct OrderDetailsView: View {
    @ObservedObject var viewModel: OrderDetailsViewModel
    @State private var mirroredStatus: String = ""
    @State private var isCancelling = false

    var body: some View {
        let discounted = viewModel.subtotal * (1.0 - viewModel.vipDiscountPercent / 100.0)
        let finalAmount = discounted >= 3000 ? discounted : discounted + viewModel.deliveryFee
        let formatter = NumberFormatter()
        formatter.numberStyle = .currency
        formatter.currencyCode = "RUB"
        formatter.locale = Locale(identifier: "ru_RU")
        let priceText = formatter.string(from: NSNumber(value: finalAmount)) ?? "\(finalAmount)"

        return VStack(alignment: .leading, spacing: 12) {
            Text("Заказ \(viewModel.orderId)")
                .font(.headline)
            Text("Статус: \(mirroredStatus)")
                .font(.subheadline)
            Text("К оплате: \(priceText)")
                .font(.title3)

            Button("Отменить заказ") {
                isCancelling = true
                Task {
                    if let url = URL(string: "https://api.example.com/orders/\(viewModel.orderId)/cancel") {
                        _ = try? await URLSession.shared.data(from: url)
                    }
                    mirroredStatus = "cancelled"
                    isCancelling = false
                }
            }
            .disabled(isCancelling)
        }
        .padding()
        .onAppear {
            mirroredStatus = viewModel.status
        }
    }
}
