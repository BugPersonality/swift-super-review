import Combine
import Foundation

@MainActor
final class OrderDetailsViewModel: ObservableObject {
    @Published var orderId: String = "ORD-901"
    @Published var subtotal: Double = 4500
    @Published var vipDiscountPercent: Double = 10
    @Published var deliveryFee: Double = 300
    @Published var status: String = "processing"
}
