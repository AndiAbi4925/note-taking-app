import Foundation
import AppKit
import ApplicationServices
import AVFoundation
import Carbon

struct PermissionOutput: Codable {
    let microphone: String
    let accessibility: String
    let platform: String
}

struct AudioDeviceOutput: Codable {
    let id: String
    let name: String
    let isDefault: Bool
}

struct TargetSnapshotOutput: Codable {
    let platform: String
    let pid: Int32
    let appName: String
    let bundleOrExeId: String
    let windowId: String
    let elementRole: String
    let elementIdentifier: String
    let selectionHash: String
    let isSecureField: Bool
    let isTerminalApp: Bool
    let isElevatedUipi: Bool
    let isTextEditable: Bool
    let capturedAtMs: Int64
}

struct InsertResultOutput: Codable {
    let status: String
    let detail: String
}

let blockedTerminalBundles: Set<String> = [
    "com.apple.terminal",
    "com.googlecode.iterm2",
    "dev.warp.warp-stable",
    "org.alacritty",
    "net.kovidgoyal.kitty",
    "com.github.wez.wezterm"
]

func emitJSON<T: Encodable>(_ value: T) {
    let encoder = JSONEncoder()
    if let data = try? encoder.encode(value), let str = String(data: data, encoding: .utf8) {
        print(str)
    } else {
        print("{\"error\":\"encoding_failed\"}")
    }
}

func checkPermissions() {
    let micStatus: String
    switch AVCaptureDevice.authorizationStatus(for: .audio) {
    case .authorized: micStatus = "granted"
    case .denied, .restricted: micStatus = "denied"
    case .notDetermined: micStatus = "not_determined"
    @unknown default: micStatus = "unknown"
    }
    let axTrusted = AXIsProcessTrusted()
    emitJSON(PermissionOutput(
        microphone: micStatus,
        accessibility: axTrusted ? "granted" : "denied",
        platform: "darwin"
    ))
}

func listAudioDevices() {
    let discovery = AVCaptureDevice.DiscoverySession(
        deviceTypes: [.microphone, .external],
        mediaType: .audio,
        position: .unspecified
    )
    let defaultId = AVCaptureDevice.default(for: .audio)?.uniqueID
    var devices: [AudioDeviceOutput] = discovery.devices.map { dev in
        AudioDeviceOutput(
            id: dev.uniqueID,
            name: dev.localizedName,
            isDefault: dev.uniqueID == defaultId
        )
    }
    devices.sort { lhs, rhs in
        if lhs.isDefault != rhs.isDefault {
            return lhs.isDefault
        }
        return lhs.name.localizedCaseInsensitiveCompare(rhs.name) == .orderedAscending
    }
    if devices.isEmpty {
        devices.append(AudioDeviceOutput(id: "system-default", name: "System Default Microphone", isDefault: true))
    }
    emitJSON(devices)
}

func readStringAttr(_ element: AXUIElement, _ attr: String) -> String {
    var value: CFTypeRef?
    let err = AXUIElementCopyAttributeValue(element, attr as CFString, &value)
    if err == .success, let s = value as? String {
        return s
    }
    return ""
}

func captureSnapshot() {
    let secureInput = IsSecureEventInputEnabled()
    let frontApp = NSWorkspace.shared.frontmostApplication
    let pid = frontApp?.processIdentifier ?? 0
    let appName = frontApp?.localizedName ?? "Unknown"
    let bundleId = (frontApp?.bundleIdentifier ?? "").lowercased()
    let isTerminal = blockedTerminalBundles.contains(bundleId)

    var role = "Unknown"
    var subrole = ""
    var elementId = "window-root"
    var windowId = "win-\(pid)"
    var selectionHash = "none"
    var isEditable = false

    if AXIsProcessTrusted() && pid > 0 {
        let appElem = AXUIElementCreateApplication(pid)
        var focusedWindow: CFTypeRef?
        if AXUIElementCopyAttributeValue(appElem, kAXFocusedWindowAttribute as CFString, &focusedWindow) == .success,
           let winElem = focusedWindow {
            let winTitle = readStringAttr(winElem as! AXUIElement, kAXTitleAttribute as String)
            windowId = "win-\(pid)-\(winTitle.hashValue)"
        }

        var focusedElem: CFTypeRef?
        if AXUIElementCopyAttributeValue(appElem, kAXFocusedUIElementAttribute as CFString, &focusedElem) == .success,
           let elem = focusedElem {
            let axElem = elem as! AXUIElement
            role = readStringAttr(axElem, kAXRoleAttribute as String)
            subrole = readStringAttr(axElem, kAXSubroleAttribute as String)
            let ident = readStringAttr(axElem, kAXIdentifierAttribute as String)
            elementId = ident.isEmpty ? "\(role):\(subrole)" : ident

            var rangeRef: CFTypeRef?
            if AXUIElementCopyAttributeValue(axElem, kAXSelectedTextRangeAttribute as CFString, &rangeRef) == .success,
               let r = rangeRef {
                var range = CFRange(location: 0, length: 0)
                if AXValueGetValue(r as! AXValue, .cfRange, &range) {
                    selectionHash = "sel-\(range.location)-\(range.length)"
                }
            }

            let editableRoles: Set<String> = ["AXTextField", "AXTextArea", "AXComboBox", "AXWebArea", "AXSearchField"]
            isEditable = editableRoles.contains(role) && subrole != "AXSecureTextField"
        }
    }

    let isSecure = secureInput || subrole == "AXSecureTextField" || role == "AXSecureTextField"
    let nowMs = Int64(Date().timeIntervalSince1970 * 1000)

    emitJSON(TargetSnapshotOutput(
        platform: "darwin",
        pid: pid,
        appName: appName,
        bundleOrExeId: bundleId,
        windowId: windowId,
        elementRole: role,
        elementIdentifier: elementId,
        selectionHash: selectionHash,
        isSecureField: isSecure,
        isTerminalApp: isTerminal,
        isElevatedUipi: false,
        isTextEditable: isEditable,
        capturedAtMs: nowMs
    ))
}

func insertPlainText(base64Text: String) {
    if IsSecureEventInputEnabled() {
        emitJSON(InsertResultOutput(status: "failed", detail: "Secure Event Input is active. Auto-insertion blocked."))
        return
    }
    guard AXIsProcessTrusted() else {
        emitJSON(InsertResultOutput(status: "failed", detail: "Accessibility permission not granted."))
        return
    }
    guard let decodedData = Data(base64Encoded: base64Text),
          let plainText = String(data: decodedData, encoding: .utf8),
          !plainText.isEmpty else {
        emitJSON(InsertResultOutput(status: "failed", detail: "Invalid or empty text payload."))
        return
    }

    // Attempt direct AX selected-text replacement first (never synthesizes Return/Enter)
    if let frontApp = NSWorkspace.shared.frontmostApplication {
        let appElem = AXUIElementCreateApplication(frontApp.processIdentifier)
        var focusedElem: CFTypeRef?
        if AXUIElementCopyAttributeValue(appElem, kAXFocusedUIElementAttribute as CFString, &focusedElem) == .success,
           let elem = focusedElem {
            let axElem = elem as! AXUIElement
            let subrole = readStringAttr(axElem, kAXSubroleAttribute as String)
            if subrole == "AXSecureTextField" {
                emitJSON(InsertResultOutput(status: "failed", detail: "Focused element is a secure password field."))
                return
            }
            let setErr = AXUIElementSetAttributeValue(axElem, kAXSelectedTextAttribute as CFString, plainText as CFTypeRef)
            if setErr == .success {
                emitJSON(InsertResultOutput(status: "inserted", detail: "Inserted directly via AXSelectedText (0 Enter events)."))
                return
            }
        }
    }

    // Fallback: guarded Cmd+V paste with clipboard save & restore (NEVER synthesizes Return/Enter)
    let pasteboard = NSPasteboard.general
    let previousString = pasteboard.string(forType: .string)
    pasteboard.clearContents()
    pasteboard.setString(plainText, forType: .string)

    let src = CGEventSource(stateID: .combinedSessionState)
    let keyVDown = CGEvent(keyboardEventSource: src, virtualKey: 9, keyDown: true) // 'v'
    keyVDown?.flags = .maskCommand
    let keyVUp = CGEvent(keyboardEventSource: src, virtualKey: 9, keyDown: false)
    keyVUp?.flags = .maskCommand
    keyVDown?.post(tap: .cghidEventTap)
    keyVUp?.post(tap: .cghidEventTap)

    usleep(90_000)
    pasteboard.clearContents()
    if let prev = previousString {
        pasteboard.setString(prev, forType: .string)
    }

    emitJSON(InsertResultOutput(status: "inserted", detail: "Inserted via guarded plain-text paste (0 Enter events)."))
}

final class FnKeyWatcherState {
    var eventTap: CFMachPort?
    var fnDown = false
    var comboUsed = false
    var pttActive = false
    var holdWorkItem: DispatchWorkItem?
    var lastTapTime: TimeInterval = 0
}

let fnWatcherState = FnKeyWatcherState()

func emitWatchEvent(_ event: String, ok: Bool? = nil, reason: String? = nil) {
    var payload: [String: Any] = ["event": event]
    if let ok = ok { payload["ok"] = ok }
    if let reason = reason { payload["reason"] = reason }
    if let data = try? JSONSerialization.data(withJSONObject: payload),
       let line = String(data: data, encoding: .utf8) {
        print(line)
        fflush(stdout)
    }
}

func watchFnKey() {
    setbuf(stdout, nil)

    let eventsMask: CGEventMask =
        (1 << CGEventType.flagsChanged.rawValue) |
        (1 << CGEventType.keyDown.rawValue)

    let callback: CGEventTapCallBack = { _, type, event, _ in
        if type == .tapDisabledByTimeout || type == .tapDisabledByUserInput {
            if let tap = fnWatcherState.eventTap {
                CGEvent.tapEnable(tap: tap, enable: true)
            }
            return Unmanaged.passUnretained(event)
        }

        let keyCode = event.getIntegerValueField(.keyboardEventKeycode)

        if type == .flagsChanged {
            let flags = event.flags
            let fnPressed = flags.contains(.maskSecondaryFn)
            let isFnKey = (keyCode == 63 || keyCode == 179)
            let otherMods: CGEventFlags = [.maskCommand, .maskControl, .maskAlternate, .maskShift]
            let noOtherMods = flags.intersection(otherMods).isEmpty

            if isFnKey && fnPressed && noOtherMods && !fnWatcherState.fnDown {
                fnWatcherState.fnDown = true
                fnWatcherState.comboUsed = false
                fnWatcherState.pttActive = false
                fnWatcherState.holdWorkItem?.cancel()

                let work = DispatchWorkItem {
                    if fnWatcherState.fnDown && !fnWatcherState.comboUsed {
                        fnWatcherState.pttActive = true
                        emitWatchEvent("fn_hold_start")
                    }
                }
                fnWatcherState.holdWorkItem = work
                DispatchQueue.main.asyncAfter(deadline: .now() + 0.13, execute: work)
            } else if !fnPressed && fnWatcherState.fnDown {
                fnWatcherState.fnDown = false
                fnWatcherState.holdWorkItem?.cancel()
                fnWatcherState.holdWorkItem = nil

                if fnWatcherState.pttActive {
                    fnWatcherState.pttActive = false
                    emitWatchEvent("fn_hold_end")
                } else if !fnWatcherState.comboUsed {
                    let now = Date().timeIntervalSince1970
                    if now - fnWatcherState.lastTapTime <= 0.38 {
                        fnWatcherState.lastTapTime = 0
                        emitWatchEvent("handsfree_toggle")
                    } else {
                        fnWatcherState.lastTapTime = now
                        emitWatchEvent("fn_tap")
                    }
                }
            }
        } else if type == .keyDown {
            if keyCode == 53 {
                // Global Escape key cancels active dictation
                emitWatchEvent("escape")
            } else if fnWatcherState.fnDown {
                fnWatcherState.holdWorkItem?.cancel()
                fnWatcherState.holdWorkItem = nil
                fnWatcherState.comboUsed = true
                if keyCode == 49 {
                    // Fn + Space: if hold-to-talk already began, lock into hands-free; otherwise toggle hands-free
                    if fnWatcherState.pttActive {
                        fnWatcherState.pttActive = false
                        emitWatchEvent("handsfree_lock")
                    } else {
                        emitWatchEvent("handsfree_toggle")
                    }
                }
            }
        }

        return Unmanaged.passUnretained(event)
    }

    guard let tap = CGEvent.tapCreate(
        tap: .cgSessionEventTap,
        place: .headInsertEventTap,
        options: .listenOnly,
        eventsOfInterest: eventsMask,
        callback: callback,
        userInfo: nil
    ) else {
        emitWatchEvent("watcher_status", ok: false, reason: "permission_required")
        return
    }

    fnWatcherState.eventTap = tap
    let runLoopSource = CFMachPortCreateRunLoopSource(kCFAllocatorDefault, tap, 0)
    CFRunLoopAddSource(CFRunLoopGetCurrent(), runLoopSource, .commonModes)
    CGEvent.tapEnable(tap: tap, enable: true)
    emitWatchEvent("watcher_status", ok: true, reason: "cgevent_tap_active")
    CFRunLoopRun()
}

let args = CommandLine.arguments
let command = args.count > 1 ? args[1] : "permissions"

switch command {
case "permissions":
    checkPermissions()
case "devices":
    listAudioDevices()
case "snapshot":
    captureSnapshot()
case "insert-text":
    let payload = args.count > 2 ? args[2] : ""
    insertPlainText(base64Text: payload)
case "watch-fn":
    watchFnKey()
case "request-input-monitoring":
    let granted = CGRequestListenEventAccess()
    emitJSON(["granted": granted])
default:
    emitJSON(["error": "unknown_command", "command": command])
}
