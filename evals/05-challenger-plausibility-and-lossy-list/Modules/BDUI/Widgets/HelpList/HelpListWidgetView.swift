import DesignSystem
import SwiftUI

public struct HelpListWidgetView: View {
    private let state: HelpListViewState
    private let onOpenLink: (URL) -> Void
    @State private var expandedItemIDs: Set<String> = []

    public init(state: HelpListViewState, onOpenLink: @escaping (URL) -> Void) {
        self.state = state
        self.onOpenLink = onOpenLink
    }

    public var body: some View {
        VStack(alignment: .leading, spacing: DSSpacing.m.rawValue) {
            Text(state.title)
                .font(.title3.weight(.semibold))

            ForEach(state.items) { item in
                VStack(alignment: .leading, spacing: DSSpacing.xs.rawValue) {
                    Button {
                        toggle(item.id)
                    } label: {
                        HStack {
                            Text(item.prompt)
                                .font(.headline)
                                .foregroundColor(.primary)
                            Spacer()
                            if let badge = item.badge {
                                Text(badge == .updated ? "Обновлено" : "Популярное")
                                    .font(.caption.weight(.medium))
                                    .dsPadding(.horizontal, .s)
                                    .dsPadding(.vertical, .xs)
                                    .background(Color(.tertiarySystemFill))
                                    .clipShape(Capsule())
                            }
                        }
                    }
                    .buttonStyle(.plain)

                    if expandedItemIDs.contains(item.id) {
                        Text(item.details)
                            .font(.subheadline)
                            .foregroundColor(.secondary)

                        if let link = item.link {
                            Button(link.title) {
                                onOpenLink(link.url)
                            }
                            .font(.subheadline.weight(.medium))
                        }
                    }
                }
                .dsPadding(.vertical, .s)
            }
        }
        .dsPadding(.top, state.topSpacing)
        .dsPadding(.horizontal, .m)
    }

    private func toggle(_ id: String) {
        if expandedItemIDs.contains(id) {
            expandedItemIDs.remove(id)
        } else {
            expandedItemIDs.insert(id)
        }
    }
}
