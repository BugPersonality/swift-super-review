# Lens: BDUI & Data Boundaries (`bdui-and-data-boundaries`)

Find runtime failures at external data boundaries: BDUI/Server-Driven UI decoding and mapping, REST/GraphQL payloads, unsafe casts/indexing, deep links, date/money math, and persistence thread confinement.

## 1. BDUI Contract & List Failure Granularity

Distinguish three separate BDUI contract cases — never conflate them:

1. **Widget root invariants:** Missing or empty required root contract fields (e.g., widget `type`, required `heading`, critical price/action root) invalidate the widget → drop/hide the widget (or surface an error matching sibling BDUI modules). Flag `try?` or meaningless defaults (`?? ""`, `?? 0`) on required root fields that silently render broken prices, empty CTAs, or dead links.
2. **Individual list item validity (lossy lists):** Establish the product contract first. A required complete set is a root invariant even with lossy decoding. If partial rendering is allowed, trace one valid and one decoded but invalid item through every exit, including early returns in loops. For partial lists, collection elements (`[BDUIWidget]`, cards, carousel items, action lists) must decode and map lossily (`@LossyArray` + `compactMap`) so one malformed element is skipped while valid elements render. Hide the widget **only when 0 valid items remain**. Flag whole-widget bailouts like `guard mapped.count == raw.count else { return nil }` that hide an entire widget because one item failed.
3. **Forward-compatible `UNKNOWN` extra enum state:** Unknown backend widget types, action types, style tokens, or secondary/optional enum cases (e.g., `UNKNOWN` extra badge/status state) must degrade or skip cleanly while valid content/states remain — never equate an `UNKNOWN` secondary enum state with a missing required root field, and never throw across the entire screen decode.

Also check:
- **Stable backend IDs:** Flag `UUID()` generated inside `init(from:)` when backend `id` is absent, or non-unique keys like `widget.type` causing `ForEach` state collisions across duplicate widgets.
- **Backward-compatible schema updates:** Adding a new non-optional required property without a decoding fallback to an existing BDUI model breaks cached payloads and staged backend rollouts.

## 2. Swift External Data Boundaries (`[All iOS]`)

- **Crash operators on untrusted data:** Force unwraps (`!`), `try!`, `as!`, unchecked indexing (`items[0]`, `array[i]`), or `removeFirst()` on external network, BDUI, persistence, `UserDefaults`, deep-link, or user-input data.
- **Numeric, currency & date traps:**
  - Division without a `> 0` guard (`width / height`, `current / total`) producing `NaN` / `inf` that breaks CoreGraphics/SwiftUI layout.
  - `Double`/`Float` for money calculations or equality checks where the module uses `Decimal`.
  - Server date parsing via `DateFormatter` without `Locale(identifier: "en_US_POSIX")` and fixed `timeZone` (fails on 12-hour or non-Gregorian user settings), or seconds-vs-milliseconds timestamp unit mismatches.

## 3. Persistence Boundaries (`SwiftData`, `CoreData`, `GRDB`/`SQLite`)

- **Actor/thread confinement:** Passing live non-`Sendable` `@Model` or `ModelContext` (`[iOS 17+]`) across actor/task boundaries instead of `PersistentIdentifier` + re-fetch; accessing `NSManagedObject` / `NSManagedObjectContext` off its queue (`perform`/`performAndWait`) or passing `NSManagedObject` instead of `NSManagedObjectID`.
- **Transactional integrity & migrations:** Partial writes of related records outside one GRDB/SQLite transaction; `try? context.save()` silently discarding write failures; schema or cache-key migrations crashing on existing on-disk user data.

## 4. Non-Defects (Skip)

- Compile-time constant valid `URL(string: "https://...")!` (unless banned by configured `.swiftlint.yml`, which is linter-owned).
- Unreachable programmer invariants like `required init?(coder:)` in purely programmatic `UIView` subclasses.
- Unconfirmed theoretical backend payloads with no provider/backend/spec proof (route only as `no verdict` / Section 4 if uncertain; see [version gates](../shared/version-gates.md) and [memory read contract](../shared/memory-read-contract.md)).
