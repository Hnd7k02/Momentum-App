import SwiftUI
import WebKit
import WidgetKit

@main
@MainActor
struct MomentumLab: App {
    @StateObject private var host = Host()

    var body: some Scene {
        WindowGroup {
            LocalApp(host: host)
                .ignoresSafeArea()
                .onOpenURL { host.open($0) }
        }
    }
}

struct LocalApp: UIViewRepresentable {
    let host: Host
    func makeUIView(context: Context) -> WKWebView { host.start() }
    func updateUIView(_ view: WKWebView, context: Context) {}
}

@MainActor
final class Host: NSObject, ObservableObject, WKNavigationDelegate, WKScriptMessageHandlerWithReply {
    private weak var browser: WKWebView?
    private let health = Health()
    private let prefs = UserDefaults.standard
    private var pending: String?
    private var ready = false
    private var revision = 0

    func start() -> WKWebView {
        let config = WKWebViewConfiguration()
        config.setURLSchemeHandler(LocalFiles(), forURLScheme: "momentum-local")
        config.userContentController.addScriptMessageHandler(self, contentWorld: .page, name: "momentum")
        config.allowsInlineMediaPlayback = true
        let view = WKWebView(frame: .zero, configuration: config)
        view.navigationDelegate = self
        view.scrollView.contentInsetAdjustmentBehavior = .never
        view.scrollView.bounces = false
        browser = view
        view.load(URLRequest(url: URL(string: "momentum-local://app/index.html")!))
        return view
    }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        let url = action.request.url
        decisionHandler(action.targetFrame?.isMainFrame == true &&
                        LocalFiles.allowed(url) && url?.path == "/index.html" ? .allow : .cancel)
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        ready = false
        webView.reload()
    }

    func open(_ url: URL) {
        guard url.scheme == "momentum-lab", let name = url.host,
              ["gym", "scan"].contains(name), url.query == nil, url.path.isEmpty else { return }
        pending = name
        deliver()
    }

    private func deliver() {
        guard ready, let browser, let destination = pending else { return }
        pending = nil
        browser.callAsyncJavaScript(
            "window.dispatchEvent(new CustomEvent('momentum:open', {detail: destination}))",
            arguments: ["destination": destination], in: nil, in: .page,
            completionHandler: { _ in })
    }

    private var flags: [String: Bool] {
        ["widgets": prefs.bool(forKey: "widgets"), "weights": prefs.bool(forKey: "weights")]
    }

    private func clearWidgets() {
        SharedState.store?.removeObject(forKey: SharedState.key)
        WidgetCenter.shared.reloadAllTimelines()
    }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage,
                               replyHandler: @escaping (Any?, String?) -> Void) {
        let frame = message.frameInfo
        guard message.webView === browser, frame.isMainFrame,
              frame.securityOrigin.protocol == "momentum-local", frame.securityOrigin.host == "app",
              LocalFiles.allowed(frame.request.url), frame.request.url?.path == "/index.html",
              let body = message.body as? [String: Any], let action = body["action"] as? String
        else { replyHandler(nil, "Invalid origin"); return }

        let version = revision
        switch action {
        case "ready":
            ready = true
            replyHandler(true, nil)
            deliver()
        case "status":
            replyHandler(flags, nil)
        case "reset":
            revision += 1
            prefs.removeObject(forKey: "weights")
            prefs.removeObject(forKey: "widgets")
            clearWidgets()
            replyHandler(flags, nil)
        case "access":
            guard let key = body["key"] as? String, flags[key] != nil,
                  let enabled = body["enabled"] as? Bool else {
                replyHandler(nil, "Unknown preference"); return
            }
            revision += 1
            let request = revision
            Task {
                do {
                    if enabled && key == "weights" { try await health.connect() }
                    if enabled && key == "widgets" && SharedState.store == nil {
                        throw CocoaError(.fileNoSuchFile)
                    }
                    guard request == revision else { replyHandler(flags, nil); return }
                    prefs.set(enabled, forKey: key)
                    if key == "widgets" && !enabled { clearWidgets() }
                    replyHandler(flags, nil)
                } catch { replyHandler(nil, "Unavailable") }
            }
        case "weights":
            guard flags["weights"] == true else { replyHandler([], nil); return }
            Task {
                let rows = (try? await health.read()) ?? []
                replyHandler(version == revision && flags["weights"] == true ? rows : [], nil)
            }
        case "snapshot":
            guard flags["widgets"] == true, let store = SharedState.store,
                  let fields = body["value"] as? [String: Any],
                  let data = try? JSONSerialization.data(withJSONObject: fields),
                  let snapshot = try? JSONDecoder().decode(Snapshot.self, from: data),
                  snapshot.isCurrent(at: Date()) else { replyHandler(false, nil); return }
            if snapshot != SharedState.read(at: Date()) {
                let current = SharedState(updated: Date(), value: snapshot)
                guard let bytes = try? JSONEncoder().encode(current) else { replyHandler(false, nil); return }
                store.set(bytes, forKey: SharedState.key)
                WidgetCenter.shared.reloadAllTimelines()
            }
            replyHandler(true, nil)
        default:
            replyHandler(nil, "Unsupported operation")
        }
    }
}
