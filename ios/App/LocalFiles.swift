import WebKit

// Exactly one bundled document, with local hashed resources. The web view
// never displays a remote page and no external frame can call the handler.
final class LocalFiles: NSObject, WKURLSchemeHandler {
    static func allowed(_ url: URL?) -> Bool {
        guard let url else { return false }
        return url.scheme == "momentum-local" && url.host == "app" &&
            url.port == nil && url.user == nil && url.password == nil
    }

    private let mime = [
        "html": "text/html; charset=utf-8", "js": "text/javascript; charset=utf-8",
        "css": "text/css", "webmanifest": "application/manifest+json",
        "glb": "model/gltf-binary", "woff2": "font/woff2", "webp": "image/webp",
        "png": "image/png", "svg": "image/svg+xml"
    ]

    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        guard let url = task.request.url, Self.allowed(url), task.request.httpMethod == "GET",
              let root = Bundle.main.resourceURL?.appendingPathComponent("Web", isDirectory: true),
              let kind = mime[url.pathExtension] else {
            task.didFailWithError(URLError(.unsupportedURL)); return
        }
        let file = root.appendingPathComponent(url.path).standardizedFileURL
        guard file.path.hasPrefix(root.path + "/"),
              let bytes = try? Data(contentsOf: file, options: .mappedIfSafe) else {
            task.didFailWithError(URLError(.fileDoesNotExist)); return
        }
        let policy = "default-src 'self' momentum-local:; object-src 'none'; frame-src 'none'; " +
            "base-uri 'none'; form-action 'none'; style-src 'self' momentum-local: 'unsafe-inline'; " +
            "img-src 'self' momentum-local: blob: data: https://images.openfoodfacts.org; " +
            "connect-src 'self' momentum-local: blob: https://world.openfoodfacts.org " +
            "https://search.openfoodfacts.org https://images.openfoodfacts.org"
        let headers = ["Content-Type": kind, "Content-Security-Policy": policy, "X-Content-Type-Options": "nosniff"]
        guard let response = HTTPURLResponse(url: url, statusCode: 200, httpVersion: nil, headerFields: headers)
        else { task.didFailWithError(URLError(.badServerResponse)); return }
        task.didReceive(response)
        task.didReceive(bytes)
        task.didFinish()
    }

    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {}
}
