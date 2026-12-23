import Foundation

/// Data shared between the app and the extension. It stays on this device.
enum Shared {
    static let extensionID = Bundle.main.object(forInfoDictionaryKey: "SharedExtensionID") as? String ?? ""
    static let group = Bundle.main.object(forInfoDictionaryKey: "SharedAppGroup") as? String ?? ""
    static let store = UserDefaults(suiteName: group) ?? .standard

    enum Key {
        static let settingsBackup = "settingsBackup"
        static let pages = "pagesDarkened"
        static let firstSeen = "firstSeen"
        static let lastSeen = "lastSeen"
        static let noteDone = "tipNoteDone"
        static let hasTipped = "hasTipped"
    }
}
