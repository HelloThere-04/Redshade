import Foundation

/// Data shared between the app and the extension. It stays on this device.
enum Shared {
    /// Read from the installed extension itself, because sideloading tools change bundle IDs.
    static let extensionID: String = {
        guard let folder = Bundle.main.builtInPlugInsURL,
              let files = try? FileManager.default.contentsOfDirectory(at: folder, includingPropertiesForKeys: nil),
              let file = files.first(where: { $0.pathExtension == "appex" }) else { return "" }
        return Bundle(url: file)?.bundleIdentifier ?? ""
    }()
    /// Some sideloading tools rename the group and note the new name under ALTAppGroups.
    static let group = (Bundle.main.object(forInfoDictionaryKey: "ALTAppGroups") as? [String])?.first
        ?? Bundle.main.object(forInfoDictionaryKey: "SharedAppGroup") as? String ?? ""
    /// False when the app was signed without the group: app and extension then cannot share anything.
    static let linked = FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: group) != nil
    // UserDefaults is safe to use from several threads, it is only not marked as Sendable.
    nonisolated(unsafe) static let store = UserDefaults(suiteName: group) ?? .standard

    enum Key {
        static let settingsBackup = "settingsBackup"
        static let pages = "pagesDarkened"
        static let firstSeen = "firstSeen"
        static let lastSeen = "lastSeen"
        static let noteDone = "tipNoteDone"
        static let hasTipped = "hasTipped"
    }
}
