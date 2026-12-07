import SwiftUI

public enum DSButtonStyle {
    case primary
    case secondary
}

public struct DSButton: View {
    private let title: String
    private let style: DSButtonStyle
    private let isLoading: Bool
    private let action: () -> Void

    public init(
        title: String,
        style: DSButtonStyle = .primary,
        isLoading: Bool = false,
        action: @escaping () -> Void
    ) {
        self.title = title
        self.style = style
        self.isLoading = isLoading
        self.action = action
    }

    public var body: some View {
        Button(action: action) {
            ZStack {
                if isLoading {
                    ProgressView()
                        .tint(style == .primary ? .white : .accentColor)
                } else {
                    Text(title)
                        .font(.headline)
                        .foregroundStyle(style == .primary ? Color.white : Color.accentColor)
                }
            }
            .frame(maxWidth: .infinity, minHeight: 48)
            .background(style == .primary ? Color.accentColor : Color.secondary.opacity(0.15))
            .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
        }
        .disabled(isLoading)
        .accessibilityLabel(title)
    }
}
