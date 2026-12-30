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
    /// The app group this copy was really signed for, or nil: then app and extension cannot share anything.
    /// Sideloading tools rename it: some note the new name under ALTAppGroups, others use "group." + the new bundle ID.
    private static let signedGroup: String? = {
        let info = Bundle.main.infoDictionary ?? [:], suffix = ".extension"
        var id = Bundle.main.bundleIdentifier ?? ""
        if id.hasSuffix(suffix) { id.removeLast(suffix.count) }
        let names = [info["SharedAppGroup"] as? String].compactMap(\.self) + (info["ALTAppGroups"] as? [String] ?? []) + ["group." + id]
        return names.first { FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: $0) != nil }
    }()
    static let linked = signedGroup != nil
    // UserDefaults is safe to use from several threads, it is only not marked as Sendable.
    nonisolated(unsafe) static let store = signedGroup.flatMap { UserDefaults(suiteName: $0) } ?? .standard

    enum Key {
        static let settingsBackup = "settingsBackup"
        static let pages = "pagesDarkened"
        static let firstSeen = "firstSeen"
        static let lastSeen = "lastSeen"
        static let noteDone = "tipNoteDone"
        static let hasTipped = "hasTipped"
    }
}
