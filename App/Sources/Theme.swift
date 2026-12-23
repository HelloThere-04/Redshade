import SwiftUI

enum Theme {
    static let back = Color(red: 0.082, green: 0.075, blue: 0.078)
    static let card = Color(red: 0.125, green: 0.110, blue: 0.114)
    static let text = Color(red: 0.945, green: 0.922, blue: 0.910)
    static let quiet = Color(red: 0.690, green: 0.650, blue: 0.635)
    static let ember = Color(red: 0.784, green: 0.251, blue: 0.173)
}

struct Card<Content: View>: View {
    @ViewBuilder var content: Content
    var body: some View {
        VStack(alignment: .leading, spacing: 14) { content }
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(20)
            .background(Theme.card, in: .rect(cornerRadius: 24))
    }
}

struct MainButton: ButtonStyle {
    @Environment(\.isEnabled) private var enabled
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(.body.weight(.semibold))
            .frame(maxWidth: .infinity, minHeight: 50)
            .foregroundStyle(.white)
            .background(Theme.ember.opacity(enabled ? 1 : 0.4), in: .rect(cornerRadius: 16))
            .scaleEffect(configuration.isPressed ? 0.98 : 1)
            .animation(.smooth(duration: 0.2), value: configuration.isPressed)
    }
}

/// A cup that fills up to the chosen tip.
struct Cup: View {
    var fill: Double
    var body: some View {
        ZStack(alignment: .topLeading) {
            RoundedRectangle(cornerRadius: 11).stroke(Theme.quiet, lineWidth: 4)
                .frame(width: 24, height: 34).offset(x: 62, y: 14)
            UnevenRoundedRectangle(bottomLeadingRadius: 22, bottomTrailingRadius: 22)
                .fill(Theme.back).frame(width: 72, height: 72)
                .overlay(alignment: .bottom) {
                    Rectangle().fill(Color(red: 0.42, green: 0.26, blue: 0.18)).frame(height: 66 * fill)
                }
                .clipShape(UnevenRoundedRectangle(bottomLeadingRadius: 22, bottomTrailingRadius: 22))
                .overlay(UnevenRoundedRectangle(bottomLeadingRadius: 22, bottomTrailingRadius: 22).stroke(Theme.text, lineWidth: 4))
        }
        .frame(width: 90, height: 76, alignment: .topLeading)
        .animation(.smooth(duration: 0.6), value: fill)
        .accessibilityHidden(true)
    }
}
