import Cocoa
import WebKit
// shot URL WxH OUTDIR STEPS.json   steps: [{"at":ms,"shot":"name"} | {"at":ms,"js":"return ..."}] timed from the page's first commit
setbuf(stdout, nil)
let a = CommandLine.arguments
let size = a[2].split(separator: "x").map { Double($0)! }
let steps = try! JSONSerialization.jsonObject(with: Data(contentsOf: URL(fileURLWithPath: a[4]))) as! [[String: Any]]
var t0 = Date()
var win: NSWindow! = nil
class D: NSObject, WKNavigationDelegate, WKScriptMessageHandler {
  var begun = false, left = steps.count
  func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) { print("console:", m.body) }
  func webView(_ w: WKWebView, didFail n: WKNavigation!, withError e: Error) { print("fail", e) }
  func webView(_ w: WKWebView, didFailProvisionalNavigation n: WKNavigation!, withError e: Error) { print("fail", e); exit(1) }
  func done() { left -= 1; if left == 0 { exit(0) } }
  func webView(_ w: WKWebView, didCommit n: WKNavigation!) {
    if begun { return }; begun = true; t0 = Date()
    func ready(_ s: [String: Any], _ go: @escaping () -> Void) {
      guard let u = s["until"] as? String else { go(); return }
      w.evaluateJavaScript("!!(\(u))") { v, _ in
        if (v as? Bool) == true { DispatchQueue.main.asyncAfter(deadline: .now() + 0.12, execute: go) }
        else { DispatchQueue.main.asyncAfter(deadline: .now() + 0.05) { ready(s, go) } }
      }
    }
    for s in steps {
      DispatchQueue.main.asyncAfter(deadline: .now() + (s["at"] as! Double) / 1000) { ready(s) {
        if let name = s["shot"] as? String {
          let c = WKSnapshotConfiguration(); c.afterScreenUpdates = false
          w.takeSnapshot(with: c) { img, e in
            if let t = img?.tiffRepresentation, let r = NSBitmapImageRep(data: t), let p = r.representation(using: .png, properties: [:]) {
              try! p.write(to: URL(fileURLWithPath: a[3] + "/" + name + ".png")); print("shot", name, r.pixelsWide, r.pixelsHigh)
            } else { print("shot failed", name, e as Any) }
            self.done()
          }
        } else if let name = s["win"] as? String {
          typealias F = @convention(c) (CGRect, UInt32, UInt32, UInt32) -> Unmanaged<CGImage>?
          let f = unsafeBitCast(dlsym(UnsafeMutableRawPointer(bitPattern: -2), "CGWindowListCreateImage"), to: F.self)
          if let img = f(.null, 8, UInt32(win.windowNumber), 1 | 16)?.takeRetainedValue() {   // this window only, no frame, nominal size
            let r = NSBitmapImageRep(cgImage: img)
            try! r.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: a[3] + "/" + name + ".png"))
            print("win", name, img.width, img.height, Int(Date().timeIntervalSince(t0) * 1000))
          } else { print("win failed", name) }
          self.done()
        } else {
          w.callAsyncJavaScript(s["js"] as! String, arguments: [:], in: nil, in: .page) { r in
            switch r { case .success(let v): print("js:", v); case .failure(let e): print("js error:", e) }
            self.done()
          }
        }
      } }
    }
  }
}
let app = NSApplication.shared
app.setActivationPolicy(.accessory)
let d = D(), cfg = WKWebViewConfiguration()
cfg.websiteDataStore = .nonPersistent()
cfg.userContentController.add(d, name: "log")
cfg.userContentController.addUserScript(WKUserScript(source: """
for (const k of ['error','warn']) { const o = console[k]; console[k] = (...x) => { webkit.messageHandlers.log.postMessage(k + ' ' + location.pathname + ' ' + x.map(String).join(' ')); o.apply(console, x); }; }
addEventListener('error', e => webkit.messageHandlers.log.postMessage('uncaught ' + location.pathname + ' ' + (e.message || (e.target && (e.target.src || e.target.href)))), true);
addEventListener('unhandledrejection', e => webkit.messageHandlers.log.postMessage('rejection ' + location.pathname + ' ' + e.reason));
""", injectionTime: .atDocumentStart, forMainFrameOnly: false))
if let i = ProcessInfo.processInfo.environment["INIT"] { cfg.userContentController.addUserScript(WKUserScript(source: i, injectionTime: .atDocumentStart, forMainFrameOnly: true)) }
let v = WKWebView(frame: NSRect(x: 0, y: 0, width: size[0], height: size[1]), configuration: cfg)
let sel = NSSelectorFromString("_setWindowOcclusionDetectionEnabled:")
if v.responds(to: sel) { typealias F = @convention(c) (AnyObject, Selector, Bool) -> Void
  unsafeBitCast(v.method(for: sel), to: F.self)(v, sel, false) }
v.navigationDelegate = d
win = NSWindow(contentRect: v.frame, styleMask: [.borderless], backing: .buffered, defer: false)
win.contentView = v
win.setFrameOrigin(NSPoint(x: -6000, y: 0))
win.orderBack(nil)
v.load(URLRequest(url: URL(string: a[1])!))
DispatchQueue.main.asyncAfter(deadline: .now() + 60) { print("timeout"); exit(2) }
app.run()
