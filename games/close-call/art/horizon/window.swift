import Cocoa
import WebKit
// window URL SECONDS: opens a page far off the screen, prints what it logs, and closes when it logs BAKED or FAILED.
setbuf(stdout, nil)
let a = CommandLine.arguments
class D: NSObject, WKNavigationDelegate, WKScriptMessageHandler {
  func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) {
    let s = "\(m.body)"; print(s); if s.hasPrefix("BAKED") || s.hasPrefix("FAILED") { exit(0) }
  }
  func webView(_ w: WKWebView, didFailProvisionalNavigation n: WKNavigation!, withError e: Error) { print("FAILED", e); exit(1) }
}
let app = NSApplication.shared
app.setActivationPolicy(.accessory)
let d = D(), cfg = WKWebViewConfiguration()
cfg.websiteDataStore = .nonPersistent()
cfg.userContentController.add(d, name: "log")
cfg.userContentController.addUserScript(WKUserScript(source: """
for (const k of ['error','warn']) { const o = console[k]; console[k] = (...x) => { webkit.messageHandlers.log.postMessage(x.map(String).join(' ')); o.apply(console, x); }; }
addEventListener('error', e => webkit.messageHandlers.log.postMessage('uncaught ' + (e.message || (e.target && (e.target.src || e.target.href)))), true);
addEventListener('unhandledrejection', e => webkit.messageHandlers.log.postMessage('rejection ' + e.reason));
""", injectionTime: .atDocumentStart, forMainFrameOnly: false))
let v = WKWebView(frame: NSRect(x: 0, y: 0, width: 640, height: 400), configuration: cfg)
let sel = NSSelectorFromString("_setWindowOcclusionDetectionEnabled:") // keep drawing while nobody can see it
if v.responds(to: sel) { typealias F = @convention(c) (AnyObject, Selector, Bool) -> Void
  unsafeBitCast(v.method(for: sel), to: F.self)(v, sel, false) }
v.navigationDelegate = d
let win = NSWindow(contentRect: v.frame, styleMask: [.borderless], backing: .buffered, defer: false)
win.contentView = v
win.setFrameOrigin(NSPoint(x: -6000, y: 0))
win.orderBack(nil)
v.load(URLRequest(url: URL(string: a[1])!))
DispatchQueue.main.asyncAfter(deadline: .now() + Double(a[2])!) { print("timeout"); exit(2) }
app.run()
