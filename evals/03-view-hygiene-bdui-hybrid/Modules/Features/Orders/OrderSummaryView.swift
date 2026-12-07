import Combine
import SwiftUI

@MainActor
final class OrderSummaryViewModel: ObservableObject {
    @Published private(set) var formattedTotal: String = "0 ₽"
    @Published private(set) var statusTitle: String = ""
}

struct OrderSummaryView: View {
    @ObservedObject var viewModel: OrderSummaryViewModel

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            Text(viewModel.statusTitle).font(.subheadline)
            Text(viewModel.formattedTotal).font(.title3)
        }
    }
}
