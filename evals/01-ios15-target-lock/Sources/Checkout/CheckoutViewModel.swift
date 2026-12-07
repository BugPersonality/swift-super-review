import Combine
import Foundation

@MainActor
final class CheckoutViewModel: ObservableObject {
    @Published var promoCode: String = ""
    @Published private(set) var discountPercent: Int = 0
    @Published private(set) var statusMessage: String?

    func applyPromo() {
        let normalized = promoCode.trimmingCharacters(in: .whitespacesAndNewlines).uppercased()
        if normalized == "SWIFT15" {
            discountPercent = 15
            statusMessage = "Скидка 15% применена"
        } else {
            discountPercent = 0
            statusMessage = "Промокод не найден"
        }
    }
}
