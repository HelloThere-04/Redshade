import SwiftUI
import UIKit

/// Sparks that rise once after a tip and then stop. A larger tip makes a few more of them.
struct Sparks: View {
    var strength: Double
    @State private var start = Date.now
    @State private var finished = false
    @Environment(\.accessibilityReduceMotion) private var calm
    private static let length = 4.5

    var body: some View {
        TimelineView(.animation(minimumInterval: nil, paused: finished || calm)) { time in
            Canvas { context, size in
                guard !finished, !calm else { return }
                let age = time.date.timeIntervalSince(start)
                for index in 0..<Int(18 + 42 * strength) {
                    let a = Self.random(index, 1), b = Self.random(index, 2), c = Self.random(index, 3)
                    let life = 1.8 + 1.4 * a
                    let progress = (age - 1.2 * b) / life
                    guard progress > 0, progress < 1 else { continue }
                    let x = 50 + (c - 0.5) * 60 + sin(progress * 5 + a * 6) * 14 + (c - 0.4) * size.width * 0.5 * progress
                    let y = size.height * (0.85 - 0.95 * progress)
                    let radius = (1.5 + 2.5 * b) * (1 - 0.5 * progress)
                    let color = Color(red: 1, green: 0.35 + 0.45 * a, blue: 0.12 + 0.2 * b)
                    let light = min(1, progress * 6) * (1 - progress)
                    let glow = CGRect(x: x - radius * 3, y: y - radius * 3, width: radius * 6, height: radius * 6)
                    context.fill(Path(ellipseIn: glow), with: .color(color.opacity(light * 0.18)))
                    let core = CGRect(x: x - radius, y: y - radius, width: radius * 2, height: radius * 2)
                    context.fill(Path(ellipseIn: core), with: .color(color.opacity(light)))
                }
            }
        }
        .allowsHitTesting(false)
        .accessibilityHidden(true)
        .task {
            try? await Task.sleep(for: .seconds(Self.length))
            finished = true
        }
    }

    /// The same small set of numbers every time, between 0 and 1.
    private static func random(_ index: Int, _ salt: Int) -> Double {
        let value = sin(Double(index) * 12.9898 + Double(salt) * 78.233) * 43758.5453
        return value - value.rounded(.down)
    }
}

/// The two home screen icons, for people who left a tip.
struct IconChoice: View {
    private static let ember = "AppIconEmber"
    @State private var current = UIApplication.shared.alternateIconName

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            Text("Your thank-you: a second app icon").font(.subheadline).foregroundStyle(Theme.quiet)
            HStack(spacing: 16) {
                option(nil, image: "IconPlain", name: "Normal")
                option(Self.ember, image: "IconEmber", name: "Ember")
            }
        }
    }

    private func option(_ icon: String?, image: String, name: LocalizedStringKey) -> some View {
        Button { Task { await choose(icon) } } label: {
            VStack(spacing: 6) {
                Image(image).resizable().frame(width: 64, height: 64).clipShape(.rect(cornerRadius: 15))
                    .padding(4)
                    .overlay(RoundedRectangle(cornerRadius: 19).stroke(current == icon ? Theme.ember : .clear, lineWidth: 2))
                Text(name).font(.footnote).foregroundStyle(current == icon ? Theme.text : Theme.quiet)
            }
        }
        .buttonStyle(.plain)
        .accessibilityAddTraits(current == icon ? .isSelected : [])
    }

    private func choose(_ icon: String?) async {
        guard current != icon else { return }
        try? await UIApplication.shared.setAlternateIconName(icon)
        withAnimation(.smooth(duration: 0.35)) { current = UIApplication.shared.alternateIconName }
    }
}
