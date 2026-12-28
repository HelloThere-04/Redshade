import SwiftUI

struct HomeView: View {
    @State private var status = ExtensionStatus()
    @State private var jar = TipJar()
    @State private var showNote = false
    @State private var showLicences = false
    @Environment(\.scenePhase) private var phase

    var body: some View {
        ScrollViewReader { scroll in
            ScrollView {
                VStack(spacing: 16) {
                    header
                    if showNote { note { withAnimation(.smooth) { scroll.scrollTo("tip", anchor: .bottom) } } }
                    statusCard
                    if status.state == .on { howTo } else { steps }
                    privacy
                    TipCard(jar: jar).id("tip")
                    footer
                }
                .padding(.horizontal, 18).padding(.vertical, 12)
                .frame(maxWidth: 620).frame(maxWidth: .infinity)
            }
        }
        .background(Theme.back.ignoresSafeArea())
        .foregroundStyle(Theme.text)
        .tint(Theme.ember)
        .preferredColorScheme(.dark)
        .sheet(isPresented: $showLicences) { LicencesView() }
        .task { await jar.load() }
        .task(id: phase) {
            guard phase == .active else { return }
            await status.refresh()
            withAnimation(.smooth) { showNote = TipJar.noteIsDue }
        }
    }

    private var header: some View {
        VStack(alignment: .leading, spacing: 4) {
            Text(Bundle.main.object(forInfoDictionaryKey: "CFBundleDisplayName") as? String ?? "").font(.largeTitle.bold())
            Text("Dark mode for every website, and pure red for the night.").foregroundStyle(Theme.quiet)
        }
        .frame(maxWidth: .infinity, alignment: .leading).padding(.vertical, 8)
    }

    private var statusCard: some View {
        Card {
            HStack(spacing: 14) {
                Image(systemName: status.state == .on ? "checkmark.circle.fill" : status.state == .waiting ? "circle.dotted" : "power")
                    .font(.title).foregroundStyle(status.state == .on ? Theme.ember : Theme.quiet)
                    .contentTransition(.symbolEffect(.replace))
                VStack(alignment: .leading, spacing: 2) {
                    switch status.state {
                    case .on: Text("Working in Safari").font(.headline)
                    case .waiting: Text("Almost there").font(.headline)
                    case .off: Text("Switched off in Safari").font(.headline)
                    case .unknown: Text("Switch it on in Safari").font(.headline)
                    }
                    Group {
                        switch status.state {
                        case .on: Text("\(status.pages) pages darkened, counted only on this device")
                        case .waiting: Text("Allow it on all websites, then open any page.")
                        case .off, .unknown: Text("This takes three taps.")
                        }
                    }.font(.subheadline).foregroundStyle(Theme.quiet).contentTransition(.numericText())
                }
            }
            if status.state != .on {
                Button("Open Safari settings") { Task { await status.openSettings() } }.buttonStyle(MainButton())
            }
        }
    }

    private var steps: some View {
        Card {
            Step(n: 1, text: "Open Settings, Apps, Safari, Extensions.")
            Step(n: 2, text: "Tap this app and turn on Allow Extension.")
            Step(n: 3, text: "Set All Websites to Allow.")
            Text("Is the switch greyed out? Screen Time or an app blocker is locking it. Pause that, turn the extension on, then switch it back on.")
                .font(.subheadline).foregroundStyle(Theme.quiet)
            Text("iOS warns that the extension can read web pages. It has to, because it recolours them. Nothing it reads leaves your device.")
                .font(.subheadline).foregroundStyle(Theme.quiet)
        }
    }

    private var howTo: some View {
        Card {
            Text("Change it while you browse").font(.headline)
            Text("In Safari, tap the page menu next to the address, then this app. There you find the red slider and the switch for each website.")
                .foregroundStyle(Theme.quiet)
        }
    }

    private var privacy: some View {
        Card {
            Text("Private by design").font(.headline)
            Text("No account, no ads, no tracking, no server. The extension only re-reads style sheets and pictures that the page itself already uses.")
                .foregroundStyle(Theme.quiet)
        }
    }

    private func note(_ show: @escaping () -> Void) -> some View {
        Card {
            Text("\(status.pages) pages darkened so far").font(.headline)
            Text("This app is free and stays free. If you like it, there is a small tip jar below. You will not be asked again.")
                .foregroundStyle(Theme.quiet)
            HStack {
                Button("Show me") { close(); show() }.fontWeight(.semibold)
                Spacer()
                Button("No thanks") { close() }.foregroundStyle(Theme.quiet)
            }.frame(minHeight: 44)
        }
        .transition(.opacity.combined(with: .scale(scale: 0.97)))
    }
    private func close() { TipJar.closeNote(); withAnimation(.smooth) { showNote = false } }

    private var footer: some View {
        HStack(spacing: 24) {
            if let text = Bundle.main.object(forInfoDictionaryKey: "PrivacyURL") as? String, let url = URL(string: text) { Link("Privacy", destination: url) }
            Button("Licences") { showLicences = true }
        }
        .font(.subheadline).foregroundStyle(Theme.quiet).frame(minHeight: 44)
    }
}

private struct Step: View {
    let n: Int
    let text: LocalizedStringKey
    var body: some View {
        HStack(alignment: .firstTextBaseline, spacing: 12) {
            Text("\(n)").font(.headline).foregroundStyle(Theme.ember).frame(width: 18)
            Text(text)
        }.accessibilityElement(children: .combine)
    }
}

struct TipCard: View {
    @Bindable var jar: TipJar
    var body: some View {
        Card {
            HStack(alignment: .center, spacing: 18) {
                Cup(fill: jar.phase == .thanks ? 1 : jar.chosen.fill)
                VStack(alignment: .leading, spacing: 4) {
                    if jar.phase == .thanks {
                        Text("Thank you!").font(.title3.bold())
                        Text("That really makes my day.").foregroundStyle(Theme.quiet)
                    } else {
                        Text(jar.chosen.label).font(.title3.bold()).contentTransition(.opacity)
                        Text("Every feature is free, with or without a tip.").font(.subheadline).foregroundStyle(Theme.quiet)
                    }
                }
            }
            if jar.phase == .thanks {
                Button("Done") { jar.reset() }.frame(maxWidth: .infinity, minHeight: 44)
            } else {
                HStack(spacing: 8) {
                    ForEach(TipJar.sizes) { size in
                        Button { withAnimation(.smooth(duration: 0.35)) { jar.choice = size.id } } label: {
                            Text(jar.products[size.id]?.displayPrice ?? "–").font(.body.weight(.semibold)).monospacedDigit()
                                .frame(maxWidth: .infinity, minHeight: 48)
                                .background(jar.choice == size.id ? Theme.ember.opacity(0.28) : Theme.back, in: .rect(cornerRadius: 14))
                                .overlay(RoundedRectangle(cornerRadius: 14).stroke(jar.choice == size.id ? Theme.ember : .clear, lineWidth: 2))
                        }
                        .buttonStyle(.plain)
                        .accessibilityLabel(Text(size.label)).accessibilityValue(jar.products[size.id]?.displayPrice ?? "")
                        .accessibilityAddTraits(jar.choice == size.id ? .isSelected : [])
                    }
                }
                Button { Task { await jar.buy() } } label: {
                    if jar.phase == .buying { ProgressView().tint(.white) } else { Text("Leave a tip") }
                }
                .buttonStyle(MainButton()).disabled(jar.products[jar.choice] == nil || jar.phase == .buying)
                if jar.phase == .failed { Text("That did not work. Please try again later.").font(.subheadline).foregroundStyle(Theme.quiet) }
                if jar.phase == .pending { Text("Waiting for approval.").font(.subheadline).foregroundStyle(Theme.quiet) }
                if jar.loadFailed { Text("The tip jar is not available right now.").font(.subheadline).foregroundStyle(Theme.quiet) }
            }
            if jar.supporter { IconChoice().transition(.opacity) }
        }
        .overlay { if jar.phase == .thanks { Sparks(strength: jar.chosen.fill) } }
        .sensoryFeedback(trigger: jar.phase) { _, now in now == .thanks ? .success : nil }
    }
}

struct LicencesView: View {
    @Environment(\.dismiss) private var dismiss
    private let text: String = {
        guard let url = Bundle.main.url(forResource: "LICENSE-DarkReader", withExtension: "txt") else { return "" }
        return (try? String(contentsOf: url, encoding: .utf8)) ?? ""
    }()
    var body: some View {
        NavigationStack {
            ScrollView { Text(text).font(.footnote.monospaced()).textSelection(.enabled).padding(20) }
                .background(Theme.back.ignoresSafeArea())
                .navigationTitle("Licences").navigationBarTitleDisplayMode(.inline)
                .toolbar { ToolbarItem(placement: .confirmationAction) { Button("Done") { dismiss() } } }
        }.preferredColorScheme(.dark)
    }
}
