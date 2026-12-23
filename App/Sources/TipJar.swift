import StoreKit
import SwiftUI

/// Three optional tips. They unlock nothing.
@MainActor @Observable
final class TipJar {
    enum Phase: Equatable { case ready, buying, thanks, pending, failed }
    struct Size: Identifiable { let id: String; let fill: Double; let label: LocalizedStringKey }

    static let sizes: [Size] = {
        let base = Bundle.main.bundleIdentifier ?? ""
        return [
            Size(id: base + ".tip1", fill: 0.2, label: "A sip"),
            Size(id: base + ".tip3", fill: 0.6, label: "Half a cup"),
            Size(id: base + ".tip5", fill: 1.0, label: "A whole coffee"),
        ]
    }()

    private(set) var products: [String: Product] = [:]
    private(set) var phase: Phase = .ready
    private(set) var loadFailed = false
    var choice = TipJar.sizes[0].id
    private var updates: Task<Void, Never>?

    init() {
        updates = Task { [weak self] in
            for await result in StoreKit.Transaction.updates { await self?.finish(result) }
        }
    }

    var chosen: Size { Self.sizes.first { $0.id == choice } ?? Self.sizes[0] }

    func load() async {
        guard products.isEmpty else { return }
        do {
            let list = try await Product.products(for: Self.sizes.map(\.id))
            products = Dictionary(uniqueKeysWithValues: list.map { ($0.id, $0) })
            loadFailed = list.isEmpty
        } catch { loadFailed = true }
    }

    func buy() async {
        guard let product = products[choice], phase != .buying else { return }
        set(.buying)
        do {
            switch try await product.purchase() {
            case .success(let result): await finish(result)
            case .pending: set(.pending)
            case .userCancelled: set(.ready)
            @unknown default: set(.ready)
            }
        } catch { set(.failed) }
    }

    private func finish(_ result: VerificationResult<StoreKit.Transaction>) async {
        guard case .verified(let transaction) = result else { set(.failed); return }
        await transaction.finish()
        guard transaction.revocationDate == nil else { return }
        Shared.store.set(true, forKey: Shared.Key.hasTipped)
        Shared.store.set(true, forKey: Shared.Key.noteDone)
        set(.thanks)
    }

    func reset() { set(.ready) }
    private func set(_ next: Phase) { withAnimation(.smooth(duration: 0.5)) { phase = next } }

    /// One small note, once: after real use and never again after it was closed.
    static var noteIsDue: Bool {
        let store = Shared.store
        guard !store.bool(forKey: Shared.Key.noteDone),
              let first = store.object(forKey: Shared.Key.firstSeen) as? Date else { return false }
        return Date.now.timeIntervalSince(first) > 7 * 86_400 && store.integer(forKey: Shared.Key.pages) >= 200
    }
    static func closeNote() { Shared.store.set(true, forKey: Shared.Key.noteDone) }
}
