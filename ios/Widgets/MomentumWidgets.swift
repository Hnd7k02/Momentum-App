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

private struct Days: View {
    let value: Snapshot
    let height: CGFloat
    let english: Bool
    var body: some View {
        HStack(alignment: .firstTextBaseline, spacing: height * 0.022) {
            Text(String(value.days)).font(.system(size: height * 0.30, weight: .light))
            if let target = value.target {
                Text("/ \(target)").font(.system(size: height * 0.14, weight: .regular))
            }
        }
        .monospacedDigit()
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Text(english ? "Training days" : "Trainingstage"))
        .accessibilityValue(Text(value.target.map { "\(value.days) " + (english ? "of " : "von ") + String($0) } ?? String(value.days)))
        .privacySensitive()
    }
}

private struct Action: View {
    let label: String
    var body: some View {
        HStack(spacing: 6) {
            Text(label)
            Image(systemName: "chevron.right").font(.caption.bold()).accessibilityHidden(true)
        }.font(.subheadline.bold())
    }
}

private struct GymLink: View {
    let value: Snapshot?
    let english: Bool
    var body: some View {
        if value?.active == true {
            Action(label: english ? "Resume" : "Fortsetzen").privacySensitive()
        } else {
            Action(label: "Gym")
        }
    }
}

private struct WorkoutWidget: View {
    let value: Snapshot?
    let english: Bool
    @Environment(\.dynamicTypeSize) private var size
    @Environment(\.widgetRenderingMode) private var mode

    var body: some View {
        GeometryReader { box in
            let h = box.size.height
            let w = box.size.width
            let compact = size.isAccessibilitySize || size >= .xxLarge
            let portraitHeight = h * (compact ? 0.76 : 1)
            ZStack(alignment: .topLeading) {
                Image("Portrait").resizable()
                    .frame(width: portraitHeight * 0.75, height: portraitHeight)
                    .position(x: w * (compact ? 0.88 : 0.815), y: h - portraitHeight / 2)
                    .opacity(mode == .fullColor ? 1 : 0.45)
                    .accessibilityHidden(true)
                VStack(alignment: .leading, spacing: 0) {
                    Text("Momentum").font(.footnote.bold())
                    Spacer(minLength: 0)
                    if let value {
                        VStack(alignment: .leading, spacing: -h * 0.025) {
                            Days(value: value, height: h, english: english)
                            Text(english ? "Training days" : "Trainingstage")
                                .font(.caption).frame(maxWidth: w * (compact ? 0.54 : 0.414), alignment: .leading).accessibilityHidden(true)
                        }
                    }
                    Spacer(minLength: 0)
                    GymLink(value: value, english: english)
                }
                .frame(width: w * (compact ? 0.62 : 0.49), height: h * 0.78, alignment: .leading)
                .padding(.leading, w * 0.084).padding(.top, h * 0.108)
            }
            .frame(width: w, height: h).clipped()
        }
        .widgetURL(gym)
        .containerBackground(for: .widget) {
            RadialGradient(colors: [Color(red: 0.30, green: 0.13, blue: 0.61),
                                    Color(red: 0.14, green: 0.06, blue: 0.27),
                                    Color(red: 0.055, green: 0.043, blue: 0.103)],
                           center: UnitPoint(x: 0.82, y: 0.73), startRadius: 0, endRadius: 143)
        }
    }
}

private struct FoodRing: View {
    let used: Int
    let goal: Double
    let english: Bool
    var body: some View {
        let remaining = Int((goal - Double(used)).rounded())
        let caption = remaining < 0 ? (english ? "kcal over" : "kcal darüber") : (english ? "kcal left" : "kcal übrig")
        ZStack {
            Circle().stroke(.white.opacity(0.32), lineWidth: 5)
            if used > 0 {
                Circle().trim(from: 0, to: min(1, CGFloat(Double(used) / goal)))
                    .stroke(.white, style: StrokeStyle(lineWidth: 5, lineCap: .round))
                    .rotationEffect(.degrees(-90))
            }
            VStack(spacing: 0) {
                Text(String(abs(remaining))).font(.title2.bold()).monospacedDigit()
                Text(caption).font(.caption2)
            }.padding(7)
        }.aspectRatio(1, contentMode: .fit).padding(3)
        .accessibilityElement(children: .combine).privacySensitive()
    }
}

private struct PairWidget: View {
    let value: Snapshot?
    let english: Bool
    var body: some View {
        GeometryReader { box in
            let h = box.size.height
            let inset = h * 0.11
            HStack(spacing: 0) {
                Link(destination: gym) {
                    VStack(alignment: .leading, spacing: 0) {
                        Label("Gym", systemImage: "dumbbell.fill").font(.headline)
                        Spacer(minLength: 0)
                        if let value {
                            Days(value: value, height: h, english: english)
                            if let goal = value.target {
                                HStack(spacing: 4) {
                                    ForEach(0..<goal, id: \.self) { n in
                                        Capsule().fill(.white.opacity(n < value.days ? 1 : 0.32)).frame(height: 4)
                                    }
                                }.frame(maxWidth: h * 0.62).padding(.top, 5).privacySensitive()
                            }
                        }
                        Spacer(minLength: 0)
                        GymLink(value: value, english: english)
                    }.frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
                        .padding(inset).contentShape(Rectangle())
                }
                Rectangle().fill(.white.opacity(0.24)).frame(width: 0.7).padding(.vertical, inset)
                Link(destination: scan) {
                    VStack(spacing: 3) {
                        Label("Food", systemImage: "fork.knife").font(.headline)
                            .frame(maxWidth: .infinity, alignment: .leading)
                        if let goal = value?.goal, let kcal = value?.kcal, goal > 0 {
                            FoodRing(used: kcal, goal: goal, english: english)
                                .frame(maxHeight: .infinity)
                        } else { Spacer(minLength: 0) }
                        HStack(spacing: 7) {
                            Image(systemName: "viewfinder").accessibilityHidden(true)
                            Action(label: english ? "Scan" : "Scannen")
                        }
                    }.frame(maxWidth: .infinity, maxHeight: .infinity)
                        .padding(inset).contentShape(Rectangle())
                }
            }
        }
        .containerBackground(for: .widget) {
            LinearGradient(colors: [Color(red: 0.49, green: 0.37, blue: 1),
                                    Color(red: 0.29, green: 0.20, blue: 0.78),
                                    Color(red: 0.13, green: 0.07, blue: 0.48)],
                           startPoint: .topLeading, endPoint: .bottomTrailing)
        }
    }
}

struct MomentumView: View {
    let entry: Entry
    @Environment(\.widgetFamily) private var family
    @Environment(\.locale) private var locale
    var body: some View {
        let english = locale.language.languageCode?.identifier == "en"
        Group {
            if family == .systemSmall { WorkoutWidget(value: entry.value, english: english) }
            else { PairWidget(value: entry.value, english: english) }
        }
        .foregroundStyle(.white).lineLimit(1).minimumScaleFactor(0.65)
        .dynamicTypeSize(...DynamicTypeSize.accessibility1)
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
