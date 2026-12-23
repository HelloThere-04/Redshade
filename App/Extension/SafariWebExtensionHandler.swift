import Foundation
import SafariServices

/// Receives messages from our own extension only. Stores a copy of the settings
/// and a plain page counter. Addresses of visited pages are never sent here.
final class SafariWebExtensionHandler: NSObject, NSExtensionRequestHandling {
    func beginRequest(with context: NSExtensionContext) {
        let item = context.inputItems.first as? NSExtensionItem
        let message = item?.userInfo?[SFExtensionMessageKey] as? [String: Any]
        let store = Shared.store
        var answer: [String: Any] = [:]

        switch message?["type"] as? String {
        case "backup":
            if let text = message?["settings"] as? String, text.utf8.count < 500_000 {
                store.set(text, forKey: Shared.Key.settingsBackup)
            }
        case "restore":
            if let text = store.string(forKey: Shared.Key.settingsBackup) { answer["settings"] = text }
        case "count":
            let add = min(max(message?["add"] as? Int ?? 0, 0), 1_000)
            store.set(store.integer(forKey: Shared.Key.pages) + add, forKey: Shared.Key.pages)
            if store.object(forKey: Shared.Key.firstSeen) == nil { store.set(Date.now, forKey: Shared.Key.firstSeen) }
            store.set(Date.now, forKey: Shared.Key.lastSeen)
        default:
            break
        }

        let response = NSExtensionItem()
        response.userInfo = [SFExtensionMessageKey: answer]
        context.completeRequest(returningItems: [response])
    }
}
