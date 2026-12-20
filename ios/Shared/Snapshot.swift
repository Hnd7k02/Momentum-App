import Foundation

// This is the entire app-group payload. It has no fields for identifiers,
// measurements, exercise names, individual foods or the local database.
struct Snapshot: Codable, Equatable {
    let day: String
    let days: Int
    let target: Int?
    let active: Bool
    let kcal: Int?
    let goal: Double?

    static func dayKey(_ date: Date, zone: TimeZone = .current) -> String {
        var cal = Calendar(identifier: .gregorian)
        cal.timeZone = zone
        let parts = cal.dateComponents([.year, .month, .day], from: date)
        return String(format: "%04d-%02d-%02d", parts.year!, parts.month!, parts.day!)
    }

    func isCurrent(at now: Date) -> Bool {
        day == Self.dayKey(now) && (0...7).contains(days) &&
        (target.map { (1...7).contains($0) } ?? true) &&
        (kcal.map { $0 >= 0 && Double($0) < Double(Int.max) } ?? true) &&
        (goal.map { $0 > 0 && $0 < Double(Int.max) } ?? true)
    }
}

struct SharedState: Codable {
    let updated: Date
    let value: Snapshot
    static let key = "day.v1"
    static var store: UserDefaults? {
        guard let id = Bundle.main.object(forInfoDictionaryKey: "MomentumGroup") as? String,
              FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: id) != nil
        else { return nil }
        return UserDefaults(suiteName: id)
    }

    static func read(at now: Date) -> Snapshot? {
        guard let data = store?.data(forKey: key),
              let entry = try? JSONDecoder().decode(Self.self, from: data),
              entry.updated <= now, entry.value.isCurrent(at: now),
              Calendar.current.isDate(entry.updated, inSameDayAs: now)
        else { return nil }
        return entry.value
    }
}
