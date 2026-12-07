import SwiftUI

public struct BDUIContainer<Content: View>: View {
    private let isFromProfile: Bool
    private let content: () -> Content

    public init(
        isFromProfile: Bool = false,
        @ViewBuilder content: @escaping () -> Content
    ) {
        self.isFromProfile = isFromProfile
        self.content = content
    }

    public var body: some View {
        ScrollView {
            VStack(spacing: isFromProfile ? 20 : 12) {
                content()
            }
            .padding(.horizontal, 16)
            .padding(.top, isFromProfile ? 24 : 8)
            .padding(.bottom, 16)
        }
        .background(Color(.systemGroupedBackground))
    }
}
