# Windows Native Helper and UIPI Feasibility Module (U32)

This directory holds the Windows 10/11 (`win32` x64) helper bridge used by `Nome. Desktop` alongside `electron-builder` NSIS/ZIP packaging.

## Implemented Capabilities

1. **Foreground & UI Automation Target Snapshot (`snapshot`):**
   - Reads the foreground `HWND` and `PID` via `GetForegroundWindow` / `GetWindowThreadProcessId`.
   - Inspects `System.Windows.Automation.AutomationElement.FocusedElement` for `IsPassword` (blocks password inputs fail-closed) and `ControlType` (`Edit` / `Document`).
   - Detects terminal processes (`powershell`, `pwsh`, `cmd`, `windowsterminal`, `wt`) and blocks automatic insertion.
2. **UIPI Elevated Administrator Detection (`IsProcessElevatedUipi`):**
   - Queries the target process token (`OpenProcess` + `GetTokenInformation(TokenElevation)`).
   - If the target runs as Administrator (High integrity) while `Nome. Desktop` runs at standard Medium integrity, `isElevatedUipi` returns `true` and `SessionController` routes the transcript cleanly to the private **Result Card** instead of silently dropping keystrokes.
3. **Safe Plain-Text Delivery (`insert-text`):**
   - Uses Win32 `SendInput` with `KEYEVENTF_UNICODE`, explicitly stripping `\r` and `\n` so `VK_RETURN` (Enter) is never synthesized.

## Verification Status

- Cross-platform JSON parsing, UIPI fail-closed routing, `IsPassword` blocking, and zero-`VK_RETURN` sanitization are covered by automated unit tests on macOS.
- Live interactive Windows 10/11 runtime execution (SmartScreen prompt, `Ctrl+Win` global hook, elevated PowerShell UIPI test, Windows Narrator) is marked **Blocked** in QA Round 2 because the build host is macOS `arm64` with no Windows VM.
