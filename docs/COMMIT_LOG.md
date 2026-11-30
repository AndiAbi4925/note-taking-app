# Commit Log

Ledger of commits pushed to `https://github.com/AndiAbi4925/note-taking-app.git`.

Rule for Phase 6 and Phase 7 fixes: every small feature or fix uses at least 5 separate commits in Conventional Commits format (`feat:`, `fix:`, `test:`, `docs:`, `refactor:`, `chore:`), pushed after each commit, verified with `git status` and `git log origin/main..HEAD`.

## Summary

| Metric | Value |
| :--- | :--- |
| Branch | `main` |
| Phase 6 feature units completed | 9 of 9 (every unit >= 5 separate commits) |
| Phase 6 commits | 45 |
| Phase 7 QA & fix commits | 7 (1 initial QA R2 report + 5 separate fix/test commits + 1 final verification sync) |
| Total commits (Phases 0 to 8) | 61 (all pushed individually to `origin/main`) |

## Feature and Phase Ledger

| Phase / Feature Unit | Commit Count | Commit Hashes | Notes |
| :--- | :--- | :--- | :--- |
| Phase 0 Preflight | 1 | `cbb9642` | Initial preflight docs, QA references, status, and decision log |
| Phase 1 Research and Brand Integration | 1 | `0404483` | Market research, updated Nome. brand guidelines, 3 concepts |
| Phase 2 PRD and User Flows | 1 | `6676307` | Full PRD (`U01`-`U35` + `N01`-`N10`), 24 Mermaid flows, `D-009`..`D-011` |
| Phase 3 Figma Design (12 Pages + D-013/D-014) | 3 | `c70c143`, `b808409`, `5627a0e` | Figma `UnF5IeoOowUlXrVBBsOdr3` index, official `.Nome.` logo (`D-014`), Full English (`D-013`) |
| Phase 4 QA Round 1 | 1 | `29e5246` | Initial `docs/qa/QA-ROUND-1.md` audit with 5 defects (`Hold`) |
| Phase 5 QA Round 1 Fixes & Verification | 1 | `3a17849` | Closed `DEF-001`..`DEF-005`, verified Ready design gate |
| Unit 1: Foundation, MIT License & Nome. Tokens | 5 | `2447f74`, `5c4a61f`, `a01abb9`, `63aa8ac`, `41133aa` | MIT license, deps, CSS/WCAG AA tokens, official logo/mascots, shared types, unit tests |
| Unit 2: Local `.md` Store & SQLite FTS5 Migrations | 5 | `d5aefb4`, `ead0917`, `051cc86`, `8162983`, `6d81164` | YAML/Markdown + letterhead HTML export, SQLite FTS5 + rollback migrations, `MemoRepository`, mtime sync, tests |
| Unit 3: Serial SessionController & Focus Guard | 5 | `85a7fcc`, `8326844`, `2839869`, `bc4a1e6`, `80b7261` | 120s RAM-only audio buffer, fail-closed focus/UIPI/Secure guard, state machine, 500 focus/replay tests, shortcut validator |
| Unit 4: Cleanup, Fact Guard, Speech Router & Usage | 5 | `4b886c9`, `bf6c60a`, `29c6d9c`, `80f4794`, `c2dc37a` | Clean/Verbatim backtrack, Protected-Facts Gate, pluggable Local/Whisper/Groq/Deepgram/OpenAI router, UsageLedger, FX-01..FX-10 tests |
| Unit 5: Native macOS Swift Helper & Windows UIPI Bridge | 5 | `fdf8ae6`, `bb77808`, `478f51a`, `81051f5`, `ede9254` | Compiled arm64 Swift helper (`AXUIElement`/`AVFoundation`/`Carbon`), Windows UIA/`SendInput`/UIPI helper, `PlatformNativeBridge`, live binary tests |
| Unit 6: Dictionary, History, Privacy & Loopback Gateway | 5 | `df08be5`, `40e9d8c`, `3a4e909`, `5c2b17c`, `3655e12` | Dictionary duplicate guard, History opt-out/scoped delete, content-free DiagnosticsLogger, `127.0.0.1` token gateway, FX-08 canary integration tests |
| Unit 7: Electron Shell, Vault, HUD, Recovery & Onboarding | 5 | `e7ca98d`, `b7272ed`, `526cf06`, `7a8b341`, `42928ec` | OS-encrypted `SecretVault`, main process + tray/menu bar + preload, 8-state `RecordingHud`, `ResultRecoveryCard`, zero-account `OnboardingFlow`, vault tests |
| Unit 8: Full Nome. Workspaces, Memos & Settings UI | 5 | `0678a73`, `14f4fd6`, `b96de7b`, `2133989`, `38ba56d` | `MemoEditorView` (Action Items/Letterhead), `WorkspacesView` (4 pastels), `HistoryView`, `DictionaryView`, `ConfirmModal`, `SettingsView`, `App.tsx` |
| Unit 9: Desktop Packaging (macOS + Windows) & README | 5 | `5d62051`, `35ffcb3`, `42d134e`, `3035ce6`, `55f5e55` | `app-icon.png`, `electron-builder.yml`, real macOS `.dmg`/`.zip` + Windows `.zip` builds, Electron smoke harness, GitHub `README.md`, commit ledger |
| Phase 7 QA Round 2 Report & Defect Fixes (`DEF-201`..`DEF-205`) | 7 | `69f838a`, `ac31262`, `9afe5d4`, `ccf8cf5`, `98ab448`, `52cf9b2`, `fd4f375` | Initial QA R2 (`Hold`), preflight/soft cap, local profiles API+UI, 16kHz PCM16 `LiveMicRecorder`, cross-app focus lock & blank-draft guard, regression tests, repacked verify |
| Phase 8 Final Acceptance (`D-015`) | 1 | `430d346` | Logged user acceptance, source-first release decision, and P1 on-device Whisper priority |
| Post-Release Live Mac Device Trial Polish | 1 | `dc1729d` | Fixed 5 UX bugs found during interactive live packaged `.app` trial (word-boundary Memo titles, canonical starter workspace order, sticky sidebar, single-line active nav, toast clearing) + tests (`44/44`) |
| White Background Official `.Nome.` App & Dock Icon | 1 | `9e15ddf` | Replaced app icon with clean pure-white rounded squircle featuring the official `.Nome.` logo, wired `app.dock.setIcon` + `BrowserWindow({ icon })` for dev (`npm start`) and packaged builds, rebuilt macOS + Windows packages |
| macOS Microphone TCC Registration, Default Mic Selection & Live Meter Fix | 1 | `8ab1feb` | Wired Electron `systemPreferences.askForMediaAccess('microphone')`, `isTrustedAccessibilityClient(true)`, Chromium media permission handlers, System Default mic normalization, live dBFS mic tester, and auto-refresh on focus (`45/45` tests) |
| Full End-to-End Wiring Audit & Live 15-Flow E2E Fixes | 1 | `7a9fe47` | Fixed 14 wiring bugs across Memo save/export (`id: ""` bug, serialized saves, whitespace append, letterhead auto-save, confirmed delete), live Memo dictation, clickable Local Profile switching, Electron shortcut sync, Launch at Login, audio cues, stable IPC listeners, and HUD reset (`46/46` tests + 15/15 live `.app` E2E) |
| Minimalist UI Cleanup, Notion-Style Memo Editor, Motion & B&W Brand Photography | 1 | `3371df0` | Removed idle Ready pill, Zero Account/MIT header, and bottom-left Local/Free card in app & Figma; redesigned Memo editor in Notion + original Nome web minimalism; added GPU animations & 3 strictly 0%-saturation monochrome B&W studio photographs (`46/46` tests + 15/15 live `.app` E2E) |
| Native macOS Fn Key Watcher & Always-On-Top Floating HUD | 1 | *next commit* | Added `CGEventTap` `watch-fn` & `request-input-monitoring` in Swift helper; wired real Hold-Fn push-to-talk, `Fn+Space`/double-tap `Fn` hands-free, global `Esc` cancel, non-focus-stealing system Floating HUD `BrowserWindow`, and live `Fn Key Monitor` status in Settings (`47/47` tests + 15/15 live `.app` E2E + live `watch-fn` / HUD check) |
