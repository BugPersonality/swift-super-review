# Lens: Persistence & Decoding (`persistence-and-decoding`)

Find hot-path bottlenecks in persistence (`SwiftData`, `CoreData`, `GRDB`/`SQLite`) and large JSON/BDUI decoding pipelines. Respect `ios_min` and the repository's actual persistence stack from Phase 0 ([version gates](../shared/version-gates.md)).

## 1. SwiftData (`[iOS 17+]` — Only When `ios_min >= 17` and `SwiftData` Is Used)

1. **`@ModelActor` main-actor binding trap:** `@ModelActor` binds `DefaultSerialModelExecutor(modelContext:)` to the executor active during `init(modelContainer:)`. Constructing `SyncModelActor(modelContainer: container)` directly on `@MainActor` (`App.init`, `View.init`, `@MainActor ViewModel`) pins background database work to main-actor contention — construct inside `Task.detached` or a `@concurrent` factory (`[Swift 6.2+]`).
2. **`save()` inside loops:** Calling `try modelContext.save()` per imported row triggers per-row SQLite `fsync` stalls (orders-of-magnitude slowdown); batch saves in chunks or once per transaction.
3. **Unbounded main-actor queries:** `@Query` or `FetchDescriptor` without `fetchLimit` or `#Predicate` (filtering entire tables in Swift memory) or missing `#Index` (`[iOS 18+]` only) on filtered/sorted columns of growing tables.

## 2. CoreData (`[All iOS]`)

- Running bulk imports/updates/deletes on `viewContext` instead of `newBackgroundContext()` / `performBackgroundTask`.
- Large `NSFetchRequest` lacking `fetchBatchSize` (or `propertiesToFetch` for list previews).
- **N+1 relationship faulting:** Iterating `NSManagedObject` rows and touching unfaulted relationships (`object.items.count`) without `relationshipKeyPathsForPrefetching`.
- Calling `context.save()` per iteration instead of batching.

## 3. GRDB / SQLite (`[All iOS]`)

- Repeated individual `INSERT`/`UPDATE` statements outside one `dbQueue.write` / `dbPool.write` transaction (`N× fsync`).
- Heavy synchronous `dbQueue.read` / `dbPool.read` on `@MainActor` (`dbQueue` additionally blocks reads behind concurrent background writes — prefer WAL-mode `DatabasePool` + async reads under write load).
- Recurring `WHERE`/`ORDER BY`/`JOIN` queries over unindexed columns of growing tables (verify schema migrations).

## 4. BDUI / JSON Decoding (`[All iOS]`)

- **Large BDUI tree decoding on `@MainActor`:** Decoding and recursively mapping large screen responses inside a `@MainActor ViewModel` or `View` during load/pagination (offload to a background actor/service; under `[Swift 6.2+]` `SE-0461`, mark `@concurrent`).
- **Per-element formatter/decoder allocation:** Instantiating `ISO8601DateFormatter()` or `JSONDecoder()` inside `init(from:)` for every element of an N-item array.
- **Double decoding:** Re-serializing widget subtrees via `JSONSerialization.data` + a fresh `JSONDecoder` inside a loop instead of decoding directly via `Decoder` / `KeyedDecodingContainer`.

## 5. Proof Requirement

Cite: (1) callsite and execution actor/thread, (2) data volume/loop scale (`N` items, payload/table size), (3) concrete I/O or decode cost, and (4) minimal fix compatible with `ios_min` and the project's persistence stack.
