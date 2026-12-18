# Lens: Persistence & Decoding (`persistence-and-decoding`)

Find hot-path bottlenecks in persistence (`SwiftData`, `CoreData`, `GRDB`/`SQLite`) and large JSON/BDUI decoding pipelines. Respect `ios_min` and the repository's actual persistence stack from Phase 0 ([version gates](../shared/version-gates.md)).

## 1. SwiftData (`[iOS 17+]` — Only When `ios_min >= 17` and `SwiftData` Is Used)

1. **`@ModelActor` execution:** Inspect where the context is created, which executor performs the expensive work and where callers wait. Verify actual contention before suggesting changes to isolation.
2. **`save()` inside loops:** Count saves at the observed import size. Verify transaction and failure semantics before proposing batching. A save count alone cannot establish disk flushes or elapsed time.
3. **Unbounded main-actor queries:** `@Query` or `FetchDescriptor` without `fetchLimit` or `#Predicate` (filtering entire tables in Swift memory) or missing `#Index` (`[iOS 18+]` only) on filtered/sorted columns of growing tables.

## 2. CoreData (`[All iOS]`)

- Running bulk imports/updates/deletes on `viewContext` instead of `newBackgroundContext()` / `performBackgroundTask`.
- Large `NSFetchRequest` lacking `fetchBatchSize` (or `propertiesToFetch` for list previews).
- **N+1 relationship faulting:** Iterating `NSManagedObject` rows and touching unfaulted relationships (`object.items.count`) without `relationshipKeyPathsForPrefetching`.
- Calling `context.save()` per iteration instead of batching.

## 3. GRDB / SQLite (`[All iOS]`)

- Inspect transaction boundaries around repeated `INSERT`/`UPDATE` statements, including surrounding `dbQueue.write` / `dbPool.write` calls.
- Heavy synchronous `dbQueue.read` / `dbPool.read` on `@MainActor` (`dbQueue` additionally blocks reads behind concurrent background writes — prefer WAL-mode `DatabasePool` + async reads under write load).
- Recurring `WHERE`/`ORDER BY`/`JOIN` queries over unindexed columns of growing tables (verify schema migrations).

## 4. BDUI / JSON Decoding (`[All iOS]`)

- **Large BDUI tree decoding:** Trace the execution context of decoding and recursive mapping during load or pagination before proposing an actor change.
- **Per-element formatter/decoder allocation:** Instantiating `ISO8601DateFormatter()` or `JSONDecoder()` inside `init(from:)` for every element of an N-item array.
- **Double decoding:** Re-serializing widget subtrees via `JSONSerialization.data` + a fresh `JSONDecoder` inside a loop instead of decoding directly via `Decoder` / `KeyedDecodingContainer`.

## 5. Proof Requirement

Cite: (1) callsite and execution actor/thread, (2) data volume/loop scale (`N` items, payload/table size), (3) concrete I/O or decode cost, and (4) minimal fix compatible with `ios_min` and the project's persistence stack.
