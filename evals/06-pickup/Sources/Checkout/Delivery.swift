import Foundation

struct DeliverySlot: Equatable {
    let id: String
    let opens: Int64
    let closes: Int64
    let places: Int
}

struct DeliverySummary: Equatable {
    let slotIDs: [String]
}

enum DeliveryMapper {
    static func map(_ slots: [DeliverySlot]) -> DeliverySummary {
        DeliverySummary(slotIDs: slots.map(\.id))
    }
}
