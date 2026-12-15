import SwiftUI

struct WelcomeStrip: View {
    let model: Model
    let onSelect: (Destination) -> Void

    var body: some View {
        VStack(alignment: .leading) {
            Text(model.title)
            ActionCard(destination: model.destination, perform: onSelect)
        }
    }
}

// MARK: - Content

extension WelcomeStrip {
    struct Model {
        let title: String
        let destination: Destination

        init?(_ payload: StripPayload) {
            guard let title = payload.title.displayText,
                  let destination = Destination(payload.action) else { return nil }
            self.title = title
            self.destination = destination
        }
    }
}
