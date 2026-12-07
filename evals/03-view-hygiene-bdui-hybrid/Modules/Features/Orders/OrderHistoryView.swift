import Combine
import SwiftUI

@MainActor
final class OrderHistoryViewModel: ObservableObject {
    @Published private(set) var rows: [String] = []
    func reload() async {}
}

struct OrderHistoryView: View {
    @StateObject private var viewModel: OrderHistoryViewModel

    init(viewModel: @autoclosure @escaping () -> OrderHistoryViewModel) {
        _viewModel = StateObject(wrappedValue: viewModel())
    }

    var body: some View {
        List(viewModel.rows, id: \.self) { row in
            Text(row)
        }
        .task {
            await viewModel.reload()
        }
    }
}
