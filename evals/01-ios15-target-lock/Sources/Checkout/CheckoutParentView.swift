import SwiftUI

struct CheckoutParentView: View {
    @State private var isDeliveryBannerExpanded = false

    var body: some View {
        NavigationView {
            VStack(spacing: 16) {
                Button(isDeliveryBannerExpanded ? "Скрыть условия доставки" : "Показать условия доставки") {
                    isDeliveryBannerExpanded.toggle()
                }
                if isDeliveryBannerExpanded {
                    Text("Бесплатная доставка от 3 000 ₽")
                        .font(.footnote)
                }

                CheckoutContentView()
            }
            .padding()
            .navigationTitle("Оформление")
        }
    }
}
