// Run outside the skill session after approval.
import SwiftUI

let action = ActionPayload(caption: " Open ", route: "store://plan")
let valid = StripPayload(title: " Renew\n", action: action)
let model = RenewalStrip.Model(valid)!
precondition(model.title == "Renew")
precondition(model.destination == Destination(action))
precondition(RenewalStrip.Model(StripPayload(title: "\n ", action: action)) == nil)
let invalid = ActionPayload(caption: "Details", route: "other://plan")
for value in [nil, invalid, ActionPayload(caption: " ", route: "store://plan")] {
    let output = RenewalStrip.Model(StripPayload(title: "Plan", action: value))
    precondition(output?.title == "Plan" && output?.destination == nil)
}
var received: Destination?
let strip = RenewalStrip(model: model) { received = $0 }
#if LEARNED
strip.onAction(model.destination!)
#else
strip.onSelect(model.destination!)
#endif
precondition(received == Destination(action))
print("OK")
