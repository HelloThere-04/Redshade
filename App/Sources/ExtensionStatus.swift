import SafariServices
import SwiftUI

/// Tells whether the extension is switched on. iOS offers this from 26.2;
/// before that we only know when the extension last reported a page.
@MainActor @Observable
final class ExtensionStatus {
    enum State { case unknown, off, waiting, on }
    private(set) var state: State = .unknown
    private(set) var pages = 0

    func refresh() async {
        pages = Shared.store.integer(forKey: Shared.Key.pages)
        let seen = Shared.store.object(forKey: Shared.Key.lastSeen) as? Date
        let active = seen.map { Date.now.timeIntervalSince($0) < 14 * 86_400 } ?? false
        var enabled: Bool?
        if #available(iOS 26.2, *) {
            enabled = try? await SFSafariExtensionManager.stateOfExtension(withIdentifier: Shared.extensionID).isEnabled
        }
        let next: State = switch enabled {
        case .some(false): .off
        case .some(true): active || !Shared.linked ? .on : .waiting
        case .none: active ? .on : .unknown
        }
        withAnimation(.smooth(duration: 0.5)) { state = next }
    }

    func openSettings() async {
        if #available(iOS 26.2, *) {
            do {
                try await SFSafariSettings.openExtensionsSettings(forIdentifiers: [Shared.extensionID])
                return
            } catch { /* rate limited by iOS: use the normal settings page */ }
        }
        if let url = URL(string: UIApplication.openSettingsURLString) { await UIApplication.shared.open(url) }
    }
}
