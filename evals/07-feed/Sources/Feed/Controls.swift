import SwiftUI

struct ActionCard: View {
    let destination: Destination
    let perform: (Destination) -> Void

    var body: some View {
        InlineCommand(destination: destination, perform: perform)
            .padding()
            .background(.regularMaterial)
            .shadow(radius: 3)
    }
}

struct InlineCommand: View {
    let destination: Destination
    let perform: (Destination) -> Void

    var body: some View {
        Button(destination.caption) { perform(destination) }
            .buttonStyle(.borderless)
    }
}
