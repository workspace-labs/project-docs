// Builder's tool, macOS only. Prints a page to an A4 PDF with the system WebKit (the engine Safari uses), so
// tools/page-fill.js can check it the same way as a Chrome print (review round 2, 2026-12-04).
//
//   swiftc -O tools/print-webkit.swift -o /tmp/print-webkit
//   /tmp/print-webkit page.html out.pdf <top mm> <bottom mm> <side mm>
//
// Exit 0 = PDF written, 2 = wrong arguments, 3 = no PDF, 4 = the page did not load.
import AppKit
import WebKit

final class Printer: NSObject, WKNavigationDelegate {
  let web: WKWebView
  let window: NSWindow
  let page: URL, out: URL
  let top: CGFloat, bottom: CGFloat, side: CGFloat

  init(page: URL, out: URL, top: CGFloat, bottom: CGFloat, side: CGFloat) {
    let config = WKWebViewConfiguration()
    config.websiteDataStore = .nonPersistent()
    web = WKWebView(frame: NSRect(x: 0, y: 0, width: 784, height: 1080), configuration: config)
    window = NSWindow(contentRect: NSRect(x: -4000, y: 0, width: 784, height: 1080), styleMask: .borderless, backing: .buffered, defer: false)
    self.page = page; self.out = out; self.top = top; self.bottom = bottom; self.side = side
    super.init()
    window.contentView = web
    web.navigationDelegate = self
    window.orderBack(nil)
  }

  func start() { web.loadFileURL(page, allowingReadAccessTo: page.deletingLastPathComponent()) }

  func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
    DispatchQueue.main.asyncAfter(deadline: .now() + 0.6) { self.printNow() }
  }
  func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
    FileHandle.standardError.write("page did not load: \(error.localizedDescription)\n".data(using: .utf8)!); exit(4)
  }

  func printNow() {
    let mm = CGFloat(72.0 / 25.4)
    let info = NSPrintInfo(dictionary: [.jobDisposition: NSPrintInfo.JobDisposition.save, .jobSavingURL: out, .headerAndFooter: false])
    info.paperSize = NSSize(width: 210 * mm, height: 297 * mm)
    info.orientation = .portrait
    info.scalingFactor = 1
    info.leftMargin = side * mm; info.rightMargin = side * mm
    info.topMargin = top * mm; info.bottomMargin = bottom * mm
    info.isHorizontallyCentered = false; info.isVerticallyCentered = false
    info.horizontalPagination = .fit; info.verticalPagination = .automatic
    let op = web.printOperation(with: info)
    op.view?.frame = NSRect(x: 0, y: 0, width: info.paperSize.width - 2 * side * mm, height: info.paperSize.height - (top + bottom) * mm)
    op.showsPrintPanel = false; op.showsProgressPanel = false
    op.runModal(for: window, delegate: self, didRun: #selector(done(_:success:context:)), contextInfo: nil)
  }

  @objc func done(_ op: NSPrintOperation, success: Bool, context: UnsafeMutableRawPointer?) {
    if !success || !FileManager.default.fileExists(atPath: out.path) { FileHandle.standardError.write("no PDF\n".data(using: .utf8)!); exit(3) }
    exit(0)
  }
}

let a = CommandLine.arguments
guard a.count == 6, let t = Double(a[3]), let b = Double(a[4]), let s = Double(a[5]) else {
  FileHandle.standardError.write("usage: print-webkit page.html out.pdf <top mm> <bottom mm> <side mm>\n".data(using: .utf8)!); exit(2)
}
let app = NSApplication.shared
app.setActivationPolicy(.accessory)
let printer = Printer(page: URL(fileURLWithPath: a[1]), out: URL(fileURLWithPath: a[2]), top: CGFloat(t), bottom: CGFloat(b), side: CGFloat(s))
DispatchQueue.main.async { printer.start() }
app.run()
