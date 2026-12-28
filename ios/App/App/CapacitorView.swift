import Capacitor
import SwiftUI
import UIKit

/// L'écran de Tuneaway : la vue web de Capacitor, et ce que l'appli y ajoute.
final class TuneawayViewController: CAPBridgeViewController {
    override var preferredStatusBarStyle: UIStatusBarStyle { .lightContent }

    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(IconePlugin())
        webView?.allowsBackForwardNavigationGestures = false
        webView?.scrollView.bounces = false
        // iOS 26 et plus : pas d'ombre du système par-dessus le haut et le bas de l'écran
        if #available(iOS 26.0, *) {
            webView?.scrollView.topEdgeEffect.isHidden = true
            webView?.scrollView.bottomEdgeEffect.isHidden = true
        }
    }
}

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        TuneawayViewController()
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}

/// Icône de l'écran d'accueil : elle suit le logo choisi dans les Réglages (60 icônes, préparées par tools/ios/preparer.mjs).
@objc(IconePlugin)
final class IconePlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "IconePlugin"
    let jsName = "Icone"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "set", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "get", returnType: CAPPluginReturnPromise)
    ]

    @objc func set(_ call: CAPPluginCall) {
        let asked = call.getString("name") ?? ""
        DispatchQueue.main.async {
            guard UIApplication.shared.supportsAlternateIcons else {
                call.reject("indisponible")
                return
            }
            UIApplication.shared.setAlternateIconName(asked.isEmpty ? nil : asked) { error in
                if let error { call.reject(error.localizedDescription) } else { call.resolve() }
            }
        }
    }

    @objc func get(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            call.resolve(["name": UIApplication.shared.alternateIconName ?? ""])
        }
    }
}
