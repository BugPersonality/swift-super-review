import SwiftUI

struct CheckoutContentView: View {
    @ObservedObject private var viewModel = CheckoutViewModel()

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            TextField("Промокод", text: $viewModel.promoCode)
                .textFieldStyle(.roundedBorder)

            Button("Применить") {
                viewModel.applyPromo()
            }

            if let message = viewModel.statusMessage {
                Text(message)
                    .font(.subheadline)
            }
        }
    }
}
