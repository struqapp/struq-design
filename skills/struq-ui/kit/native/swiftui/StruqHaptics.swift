// struq-ui native kit (SwiftUI): StruqHaptics.swift
// Implements D-167: none on ordinary taps or navigation, one per action, throttled 50ms, always paired with a visual, a user toggle,
// none on iPad or Mac. Screens never create a generator; they call `StruqHaptics.play(.success)`. The mapping is platforms.md section
// 7: select is UISelectionFeedbackGenerator, toggle and drop are a light impact, threshold and lift a medium impact, and success,
// warning and error are UINotificationFeedbackGenerator. The toggle persists in UserDefaults under "struq-haptics".

import SwiftUI
#if os(iOS)
import UIKit
#endif

enum StruqHapticKind { case select, toggle, threshold, lift, drop, success, warning, error }

@MainActor
enum StruqHaptics {
    private static var last = Date.distantPast
    static let defaultsKey = "struq-haptics"

    static var isEnabled: Bool {
        get { UserDefaults.standard.object(forKey: defaultsKey) as? Bool ?? true }
        set { UserDefaults.standard.set(newValue, forKey: defaultsKey) }
    }

    static func play(_ kind: StruqHapticKind) {
        #if os(iOS)
        guard isEnabled, UIDevice.current.userInterfaceIdiom == .phone, !ProcessInfo.processInfo.isiOSAppOnMac else { return }
        let now = Date()
        guard now.timeIntervalSince(last) >= StruqTokens.Haptics.throttle else { return }
        last = now
        switch kind {
        case .select:
            UISelectionFeedbackGenerator().selectionChanged()
        case .toggle, .drop:
            UIImpactFeedbackGenerator(style: .light).impactOccurred()
        case .threshold, .lift:
            UIImpactFeedbackGenerator(style: .medium).impactOccurred()
        case .success:
            UINotificationFeedbackGenerator().notificationOccurred(.success)
        case .warning:
            UINotificationFeedbackGenerator().notificationOccurred(.warning)
        case .error:
            UINotificationFeedbackGenerator().notificationOccurred(.error)
        }
        #endif
    }

    /// Prepare a generator ahead of a gesture that needs the tick on time (a hold that is about to complete).
    static func prepare(_ kind: StruqHapticKind) {
        #if os(iOS)
        guard isEnabled else { return }
        switch kind {
        case .success, .warning, .error: UINotificationFeedbackGenerator().prepare()
        case .select: UISelectionFeedbackGenerator().prepare()
        default: UIImpactFeedbackGenerator(style: .medium).prepare()
        }
        #endif
    }
}
