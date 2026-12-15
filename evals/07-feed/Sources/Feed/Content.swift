import Foundation

struct StripPayload {
    let title: String
    let action: ActionPayload?
}

struct ActionPayload {
    let caption: String
    let route: String
}

extension String {
    var displayText: String? {
        let value = trimmingCharacters(in: .whitespacesAndNewlines)
        return value.isEmpty ? nil : value
    }
}

struct Destination: Equatable {
    let caption: String
    let url: URL

    init?(_ payload: ActionPayload?) {
        guard let caption = payload?.caption.displayText,
              let path = payload?.route.displayText,
              let url = URL(string: path), url.scheme == "store" else { return nil }
        self.caption = caption
        self.url = url
    }
}
