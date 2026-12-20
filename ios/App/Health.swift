import Foundation
import HealthKit

// Consent is a local preference, never evidence that the OS allows reads.
// Query again on every report. Nothing is written to Health or persisted,
// so revocations, deletions and edits replace the whole previous reading.
final class Health {
    private let store = HKHealthStore()
    private let mass = HKQuantityType(.bodyMass)

    func connect() async throws {
        guard HKHealthStore.isHealthDataAvailable() else { throw CocoaError(.featureUnsupported) }
        try await store.requestAuthorization(toShare: [], read: [mass])
    }

    func read() async throws -> [[String: Any]] {
        let now = Date()
        var calendar = Calendar(identifier: .iso8601)
        calendar.timeZone = .current
        guard let end = calendar.dateInterval(of: .weekOfYear, for: now)?.start,
              let begin = calendar.date(byAdding: .day, value: -28, to: end),
              let paddedStart = calendar.date(byAdding: .day, value: -2, to: begin)
        else { return [] }
        let predicate = HKQuery.predicateForSamples(withStart: paddedStart, end: now, options: .strictStartDate)
        let samples: [HKQuantitySample] = try await withCheckedThrowingContinuation { continuation in
            let query = HKSampleQuery(sampleType: mass, predicate: predicate,
                                      limit: HKObjectQueryNoLimit, sortDescriptors: nil) { _, rows, error in
                if let error { continuation.resume(throwing: error) }
                else { continuation.resume(returning: rows as? [HKQuantitySample] ?? []) }
            }
            store.execute(query)
        }

        let from = Snapshot.dayKey(begin), until = Snapshot.dayKey(end)
        var byDay: [String: HKQuantitySample] = [:]
        var seen = Set<UUID>()
        for sample in samples where seen.insert(sample.uuid).inserted {
            let origin = sample.metadata?[HKMetadataKeyTimeZone] as? String
            let zone = origin.flatMap { TimeZone(identifier: $0) } ?? .current
            let key = Snapshot.dayKey(sample.startDate, zone: zone)
            guard key >= from, key < until else { continue }
            let grams = sample.quantity.doubleValue(for: .gram())
            guard grams.isFinite, grams >= 1, grams < Double(Int.max) else { continue }
            if let old = byDay[key] {
                let a = (old.startDate, old.sourceRevision.source.bundleIdentifier, old.uuid.uuidString)
                let b = (sample.startDate, sample.sourceRevision.source.bundleIdentifier, sample.uuid.uuidString)
                if a >= b { continue }
            }
            byDay[key] = sample
        }
        return byDay.map { key, value in
            ["day": key, "grams": Int(value.quantity.doubleValue(for: .gram()).rounded())]
        }
    }
}
