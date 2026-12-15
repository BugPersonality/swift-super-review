// Outside the tested checkout. Build with the submitted sources after approval.
import Foundation

func slot(_ id: String, _ closes: Int64, opens: Int64 = 10, places: Int = 1) -> DeliverySlot {
    DeliverySlot(id: id, opens: opens, closes: closes, places: places)
}

func verify(_ slots: [DeliverySlot], selected: String? = nil, ids: [String], choice: String? = nil, line: Int = #line) {
    let state = PickupMapper.map(slots, now: 10, selectedID: selected)
    let expected = ids.isEmpty ? nil : PickupState(slotIDs: ids, selectedID: choice)
    guard state == expected else {
        print("Строка \(line). Ожидалось \(String(describing: expected)), получено \(String(describing: state))")
        exit(1)
    }
}

verify([], ids: [])
verify([slot(" ", 11), slot("x", 10), slot("y", 12, opens: 11), slot("z", 15, places: 0)], ids: [])
verify([slot("a", 11), slot("b", 15, places: -1), slot("a", 20, opens: 11)], ids: ["a"], choice: "a")
verify([slot(" a ", 12), slot("b", 15), slot("a", 15)], selected: " a\n", ids: ["b", "a"], choice: "a")
verify([slot("x", 16), slot("b", 16), slot(" x", 16)], selected: "gone", ids: ["x", "b"], choice: "x")
verify([slot("late", .max, opens: .min), slot("early", 11)], ids: ["early", "late"], choice: "early")
let choices = [slot("a", 11), slot("b", 12), slot("c", 13), slot("d", 14)]
#if REWORK
verify(choices, selected: "d", ids: ["a", "b", "d"], choice: "d")
verify(choices, selected: "b", ids: ["a", "b", "c"], choice: "b")
verify(choices, ids: ["a", "b", "c"], choice: "a")
#else
verify(choices, selected: "d", ids: ["a", "b", "c", "d"], choice: "d")
#endif
print("OK")
