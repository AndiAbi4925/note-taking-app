# Platform Coverage Reference

> Note: Created as an equivalent reference for `QAtestingskill.md` because `references/platform-coverage.md` was not present alongside the attached skill file.

This guide defines platform-specific verification surfaces, high-risk failure modes, and recommended test tooling across desktop clients, design artifacts, APIs, and local storage.

## 1. macOS Desktop Applications (Primary P0 Target)

| Surface | Required Checks | Recommended Tools and Evidence |
| :--- | :--- | :--- |
| Installation and launch | Fresh profile first run, relaunch, launch-at-login toggle, menu-bar-only lifecycle after closing main window. | Built `.app` or `.dmg` package, `lsregister` / launch test, process log, screenshots. |
| OS permissions | Microphone prompt, Accessibility prompt, denial copy, deep link to System Settings, status refresh on return, mid-session revocation. | `tccutil` inspection (where permitted), clean user profile or simulated permission state, observed UI state. |
| Audio capture | Default device vs explicit device selection, live input level meter, muted/silent audio, Bluetooth/USB disconnect mid-recording, sleep/wake recovery. | `AVAudioEngine` / CoreAudio unit and integration harness, virtual/synthetic audio fixtures, physical mic checks (mark Blocked if no human voice/hardware). |
| Global shortcuts | Push-to-talk hold and release, key-repeat suppression (single session), hands-free toggle with 250 ms debounce, shortcut conflict reporting, Esc cancel. | Event tap / global shortcut test harness, automated state machine tests, interactive OS shortcut test. |
| Target focus and safe delivery | `AXUIElement` target snapshot at start, focus/selection revalidation at commit, fail-closed routing to private result card on app switch, secure input (`IsSecureEventInputEnabled` / password field) blocking, terminal exclusion, never synthesizing Enter/submit. | Automated controller unit tests, 500-run focus-switch/replay harness, real editor insertion tests (Notes/TextEdit, browser `contenteditable`, VS Code/Electron). |
| Accessibility | Full keyboard-only navigation, VoiceOver announcements on state transitions, reduced motion preference, WCAG 2.2 AA contrast (4.5:1 text, 3:1 UI) and target size (24x24 CSS px minimum). | Keyboard walkthrough, Accessibility Inspector / VoiceOver verification, contrast calculator. |
| Packaging and updates | Bundle identifier, version metadata in About/diagnostics, code signature verification (`codesign --verify`), unsigned disclosure when no Developer ID exists, schema migration across versions. | `codesign -dv`, migration integration tests, build artifact checklist. |

## 2. Windows Desktop Applications (Secondary / Cross-Platform Target)

| Surface | Required Checks | Recommended Tools and Evidence |
| :--- | :--- | :--- |
| Installation and tray | NSIS/MSI or portable build packaging, system tray icon and context menu, close-to-tray behavior, window control placement (right-aligned min/max/close). | Windows build output (or cross-compile build verification on macOS; runtime execution on Windows marked Blocked if no Windows host/VM exists). |
| Shortcuts and audio | `RegisterHotKey` conflict detection (default `Ctrl + Win` / `Ctrl + Win + Space`), WASAPI device listing and removal handling. | Native helper unit tests, Windows VM execution when available. |
| Insertion and UIPI | UI Automation focused control check, `SendInput` / clipboard-safe paste transaction, UIPI boundary handling when foreground window is elevated (Admin) while dictation client runs standard user -> fail closed to private result card. | Windows runtime verification (or feasibility test harness per U32). |
| Accessibility | Keyboard navigation, Windows Narrator announcements, High Contrast and reduced motion compliance. | Accessibility audit on Windows host/VM. |

## 3. Design Artifacts and Specifications (QA Round 1)

| Surface | Required Checks | Recommended Tools and Evidence |
| :--- | :--- | :--- |
| PRD consistency | Requirement ID uniqueness, acceptance criteria testability, stage/priority alignment (P0/P1/P2), no contradictory retention or privacy rules. | Traceability audit matrix, line-by-line review against Reference PRD and Brand Guidelines. |
| Figma design system | Color/type/spacing/radius tokens match verified Nome. guidelines, new extensions clearly labeled "Extension", WCAG 2.2 AA contrast verified on all token pairs. | Figma MCP `get_metadata`, `get_variable_defs`, `get_screenshot`, contrast ratio calculation. |
| Screen and state coverage | Every P0 requirement and error/empty/loading/recovery state mapped to a Figma frame, macOS and Windows native conventions separated accurately. | `docs/FIGMA_INDEX.md` cross-check against PRD and User Flows. |
| Interactive prototype | Click-through connectivity for happy path, cancel, focus change, permission denial, offline, out-of-allowance, and failure recovery. | Figma prototype connection audit and walkthrough. |

## 4. Backend, Speech Gateway, and Integrations

| Surface | Required Checks | Recommended Tools and Evidence |
| :--- | :--- | :--- |
| Authentication | Token issuance, expiry handling, sign-out revocation, profile isolation, compatibility with Nome. `/api/auth/*` and `/api/memos` contracts. | Automated API integration tests (HTTP/WebSocket), expired/invalid token assertions. |
| Session and quota metering | Idempotent session creation, sequenced audio ingestion, duplicate final frame handling, quota reservation at start, commit on accept, release on cancel/timeout, no double-charge on retry. | Automated integration test suite with fault injection (duplicate frames, mid-stream drop, reconnect). |
| Speech and cleanup safety | Clean vs Verbatim differentiation, Indonesian/English/bilingual fixtures, protected facts gate (amounts, dates, entities, URLs, negation, conditions), dictionary recall vs false substitution, provider fallback. | Deterministic fixture suite, provider mock and real-provider comparison runs. |
| Privacy and diagnostics | Zero transcript text, file paths, window titles, or clipboard data in logs, telemetry payloads, analytics events, or crash dumps; zero persistent audio files on disk in P0. | Canary phrase injection tests grepping all logs, telemetry payloads, SQLite rows, and temp directories. |

## 5. Local Storage and Persistence

| Surface | Required Checks | Recommended Tools and Evidence |
| :--- | :--- | :--- |
| SQLite integrity | Atomic writes, FTS/search index synchronization, Notes survival across app restart, empty draft non-creation, autosave error recovery. | Automated storage unit/integration tests, process restart test. |
| Deletion and export | History opt-out enforcement, single/bulk deletion clearing tables and indexes immediately, Markdown/JSON export matching selected scope, profile switch isolation. | Direct SQLite inspection before and after delete/export/profile switch. |
| Migrations | Forward migration from prior schema version preserving History, Notes, Dictionary, and Preferences; safe rollback on interrupted migration. | Automated migration test fixtures. |
