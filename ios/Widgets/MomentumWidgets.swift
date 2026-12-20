import SwiftUI
import WidgetKit

struct Entry: TimelineEntry {
    let date: Date
    let value: Snapshot?
}

struct Provider: TimelineProvider {
    func placeholder(in context: Context) -> Entry { Entry(date: .now, value: nil) }
    func getSnapshot(in context: Context, completion: @escaping (Entry) -> Void) {
        let now = Date()
        completion(Entry(date: now, value: context.isPreview ? nil : SharedState.read(at: now)))
    }
    func getTimeline(in context: Context, completion: @escaping (Timeline<Entry>) -> Void) {
        let now = Date()
        let midnight = Calendar.current.dateInterval(of: .day, for: now)!.end
        // Even if iOS delays refreshing, a second entry hides yesterday's
        // values, including Sunday’s workout count on Monday.
        let entries = [Entry(date: now, value: SharedState.read(at: now)), Entry(date: midnight, value: nil)]
        completion(Timeline(entries: entries, policy: .after(midnight)))
    }
}

private let gym = URL(string: "momentum-lab://gym")!
private let scan = URL(string: "momentum-lab://scan")!

struct Days: View {
    let value: Snapshot
    var body: some View {
        HStack(alignment: .firstTextBaseline, spacing: 3) {
            Text("\(value.days)").font(.system(size: 48, weight: .light))
            if let target = value.target { Text("/ \(target)").font(.title2) }
        }.monospacedDigit().privacySensitive()
    }
}

struct WorkoutWidget: View {
    let value: Snapshot?
    @Environment(\.dynamicTypeSize) private var size

    var body: some View {
        ZStack(alignment: .leading) {
            GeometryReader { proxy in
                let scale: CGFloat = size.isAccessibilitySize ? 0.72 : 1.0
                Image("Portrait").resizable().scaledToFit()
                    .frame(height: proxy.size.height * scale)
                    .position(x: proxy.size.width * 0.82, y: proxy.size.height * (1 - scale * 0.5))
            }
            VStack(alignment: .leading, spacing: 0) {
                Text("Momentum").font(.subheadline.bold())
                Spacer(minLength: 2)
                if let value {
                    Days(value: value)
                    Text("Trainingstage").font(.caption).privacySensitive()
                }
                Spacer(minLength: 2)
                Text(value?.active == true ? "Fortsetzen ›" : "Gym ›").font(.subheadline.bold()).privacySensitive()
            }.padding(14)
        }
        .widgetURL(gym)
        .containerBackground(for: .widget) {
            RadialGradient(colors: [Color(red: 0.26, green: 0.09, blue: 0.47), Color(red: 0.05, green: 0.03, blue: 0.12)],
                           center: .bottomTrailing, startRadius: 10, endRadius: 210)
        }
    }
}

struct FoodRing: View {
    let used: Int
    let goal: Double
    var body: some View {
        let remaining = Int((goal - Double(used)).rounded())
        ZStack {
            Circle().stroke(.white.opacity(0.25), lineWidth: 5)
            Circle().trim(from: 0, to: min(1, CGFloat(Double(used) / goal)))
                .stroke(.white, style: StrokeStyle(lineWidth: 5, lineCap: .round))
                .rotationEffect(.degrees(-90))
            VStack(spacing: 0) {
                Text("\(abs(remaining))").font(.title2.bold()).monospacedDigit()
                Text(remaining < 0 ? "kcal darüber" : "kcal übrig").font(.caption2)
            }.padding(6)
        }.aspectRatio(1, contentMode: .fit).padding(5).privacySensitive()
    }
}

struct PairWidget: View {
    let value: Snapshot?
    var body: some View {
        HStack(spacing: 0) {
            Link(destination: gym) {
                VStack(alignment: .leading, spacing: 3) {
                    Label("Gym", systemImage: "dumbbell").font(.headline)
                    Spacer(minLength: 0)
                    if let value {
                        Days(value: value)
                        if let goal = value.target {
                            HStack(spacing: 4) {
                                ForEach(0..<goal, id: \.self) { n in
                                    Capsule().fill(.white.opacity(n < value.days ? 1 : 0.32)).frame(height: 4)
                                }
                            }.privacySensitive()
                        }
                    }
                    Spacer(minLength: 0)
                    Text(value?.active == true ? "Fortsetzen ›" : "Gym ›").font(.subheadline.bold()).privacySensitive()
                }.frame(maxWidth: .infinity, alignment: .leading).padding(.horizontal, 18).contentShape(Rectangle())
            }
            Rectangle().fill(.white.opacity(0.24)).frame(width: 1)
            Link(destination: scan) {
                VStack(spacing: 3) {
                    Label("Food", systemImage: "fork.knife").font(.headline)
                    Spacer(minLength: 0)
                    if let goal = value?.goal, let kcal = value?.kcal, goal > 0 {
                        FoodRing(used: kcal, goal: goal)
                    }
                    Spacer(minLength: 0)
                    Label("Scannen ›", systemImage: "viewfinder").font(.subheadline.bold())
                }.frame(maxWidth: .infinity).padding(.horizontal, 12).contentShape(Rectangle())
            }
        }.padding(.vertical, 14)
        .containerBackground(for: .widget) {
            LinearGradient(colors: [Color(red: 0.45, green: 0.34, blue: 1), Color(red: 0.13, green: 0.07, blue: 0.48)],
                           startPoint: .topLeading, endPoint: .bottomTrailing)
        }
    }
}

struct MomentumView: View {
    let entry: Entry
    @Environment(\.widgetFamily) private var family
    var body: some View {
        Group {
            if family == .systemSmall { WorkoutWidget(value: entry.value) }
            else { PairWidget(value: entry.value) }
        }.foregroundStyle(.white).lineLimit(1).minimumScaleFactor(0.65)
    }
}

@main
struct MomentumWidgets: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "Momentum", provider: Provider()) { entry in MomentumView(entry: entry) }
            .configurationDisplayName("Momentum")
            .description("Gym und Food direkt öffnen.")
            .supportedFamilies([.systemSmall, .systemMedium])
            .contentMarginsDisabled()
    }
}
