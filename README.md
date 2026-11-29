<p align="left">
  <img src="assets/brand/nome-logo.png" alt="Nome. official logo" height="54" />
</p>

# Nome. Desktop: Voice & Local Memos

**Fast system-wide voice dictation and structured local Markdown Memo workspaces in one open-source desktop app.**

- **License:** MIT Open Source
- **Price:** Free (`$0`) forever, zero paywall
- **Account:** Zero mandatory account or sign-in
- **Storage:** 100% local Markdown (`.md` + YAML frontmatter) files in your own folder (`~/Documents/Nome/`), indexed by local SQLite FTS5
- **Platforms:** macOS (`arm64`) and Windows (`x64`)

---

## Core Capabilities

### 1. Nome. Voice (System-Wide Dictation)
- **Push-to-Talk and Hands-Free:** Configurable global shortcuts (`Fn` / `Ctrl+Option` on macOS, `Ctrl+Win` on Windows) with key-repeat protection, 250 ms hands-free debounce, `< 350 ms` short-tap filter, `Esc` cancel, and a 5-minute safety cap (with a warning at `04:30`).
- **Clean vs Verbatim Modes:** Strip hesitation fillers and resolve spoken backtrack corrections (`"Thursday, uh Friday at 3 PM"`) in Clean mode, or preserve exact spoken words in Verbatim mode across English, Indonesian, and multilingual speech.
- **Critical Fact Safety Gate:** Deterministically checks currency amounts, numbers, dates/times, URLs/emails, code identifiers (`camelCase` / `snake_case`), Personal Dictionary terms, negations (`not`, `do not`, `bukan`, `jangan`), and conditionals (`if`, `unless`, `jika`) before auto-insertion. Any critical mismatch routes safely to the private Result Card for review.
- **Fail-Closed Focus Protection:** Captures a `TargetSnapshot` (PID, app, window, element, selection) at start and revalidates right before insertion. If focus moves, Secure Input activates, a terminal is focused, or Windows UIPI blocks an elevated Administrator window, Nome touches neither window and holds your text safely in the private Result Card. Plain-text insertion never synthesizes `Enter` or form submission.
- **Pluggable Speech Engines:** Runs offline out of the box with the keyless **Local / Demo** engine or a self-hosted **Local Whisper HTTP** server (`whisper.cpp`), plus optional BYO API keys (Groq Whisper Large-v3-Turbo, Deepgram Nova-3, OpenAI `gpt-4o-transcribe`) encrypted via OS Keychain / Windows Credential Manager (`safeStorage`).

### 2. Local Workspaces & Structured Memos (`.md` Files You Own)
- **4 Starter Nome. Workspaces:** `Weekly Team Sync`, `Product Plans & Design`, `Reviews & Reports`, and `Idea Exploration`, plus unlimited custom folders. Each Workspace maps directly to a real directory on your computer.
- **Structured Memo Editor:** Dictate straight into your Memo at the cursor (`Dictate into Memo`), track meeting metadata (`MTG-2026-003` / `MMO-2026-001`), manage `Action Items & Owners`, and enable optional **Official Letterhead** fields (validated `YYYY-MM-DD` date) with one-click Markdown and printable HTML export.
- **One-Click Save to Memo:** Archive any dictation from the Result Card or local Dictation History directly into a `.md` Memo file in any Workspace.
- **Personal Dictionary & Local History:** Protect custom names and technical terms with case- and whitespace-insensitive duplicate detection. Dictation History is strictly local, searchable, date-grouped, and supports instant opt-out and scoped deletion without touching your `.md` Memo files.

---

## Privacy Guarantees

- **Zero audio files written to disk:** Recovery audio for failed sessions lives only in process RAM for at most 120 seconds and is zero-filled on completion, cancel, dismiss, profile switch, or app quit.
- **Zero remote telemetry:** Local operational diagnostics enforce a strict content-free allowlist (`timestamp`, `buildVersion`, `platform`, `sessionLocalId`, `eventCategory`, `providerType`, `onsetMs`, `processingMs`, `deliveryOutcome`, `errorCode`). Transcripts, Memo bodies, dictionary entries, file paths, window titles, and clipboard contents are never logged.
- **Loopback-only local gateway:** The bundled Node service binds strictly to `127.0.0.1` and requires a random per-launch `X-Nome-Session-Token` header.

---

## Installation and Running From GitHub

### Prerequisites
- Node.js `>= 22.15` (includes built-in `node:sqlite` with FTS5) and `npm`
- **macOS (`arm64`):** Apple Command Line Tools (`swiftc`) to compile the native macOS Swift helper
- **Windows (`x64`):** Windows 10/11 with PowerShell 5.1+ (included by default)

### Clone, Build, and Run Locally

```bash
git clone https://github.com/AndiAbi4925/note-taking-app.git
cd note-taking-app
npm install
npm run start
```

### Build Installable Desktop Packages

**macOS (Apple Silicon `.dmg` and `.zip`):**
```bash
npm run pack:mac
```
Artifacts are written to `release/Nome. Desktop-1.0.0-arm64.dmg` and `release/mac-arm64/Nome. Desktop.app`.

**Windows (`x64` NSIS installer and `.zip`):**
```bash
npm run pack:win
```
Artifacts are written to `release/` (run on Windows x64 or a Wine-enabled builder for NSIS; ZIP packaging runs cross-platform).

### Unsigned Open-Source Build Disclosures

Community GitHub builds produced without a commercial Apple Developer ID or Authenticode certificate are **unsigned / ad-hoc signed**:
- **macOS Gatekeeper:** On first launch after dragging `Nome. Desktop.app` to `/Applications`, right-click the app and select **Open**, or run:
  ```bash
  xattr -dr com.apple.quarantine "/Applications/Nome. Desktop.app"
  ```
  Grant **Microphone** and **Accessibility** permissions in **System Settings > Privacy & Security** when prompted.
- **Windows SmartScreen:** Click **More info > Run anyway** if Windows Defender SmartScreen flags the unsigned installer. Note that Windows User Interface Privilege Isolation (UIPI) prevents non-elevated apps from typing into Administrator windows; Nome detects this automatically and holds your text safely in the private Result Card.

---

## Optional BYO Speech Engine Setup

Nome works immediately offline with zero keys. To use live cloud ASR with your own key, open **Settings > Speech Engine** inside the app and enter your key (stored encrypted in your OS Keychain / Credential Manager, never in plain text). For standalone local server development, copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

---

## Testing and Verification

```bash
npm run typecheck
npm test
node scripts/smoke-launch.mjs
```

---

## Project Structure and Documentation

- `app/`: Electron main process, sandboxed preload, OS Keychain vault, and React + Tailwind CSS v4 renderer
- `server/`: Bundled `127.0.0.1` loopback gateway, local `.md` + YAML store, SQLite FTS5 index & migrations, `SessionController`, cleanup pipeline, Protected-Facts Safety Gate, and `SpeechProvider` router
- `native/macos-helper/`: Native Swift helper (`AXUIElement`, `IsSecureEventInputEnabled`, `AVFoundation`, safe paste)
- `native/win-helper/`: Windows UI Automation / `SendInput` / UIPI helper (`NomeWinHelper.ps1`) and cross-platform bridge
- `docs/`: [PRD](docs/PRD.md), [User Flows](docs/USER_FLOWS.md), [Brand Guidelines](docs/BRAND_GUIDELINES_NOME.md), [Figma Index](docs/FIGMA_INDEX.md), [Research](docs/RESEARCH.md), [Decisions](docs/DECISIONS.md), [QA Round 1](docs/qa/QA-ROUND-1.md), and [Commit Log](docs/COMMIT_LOG.md)

## License

Released under the [MIT License](LICENSE).
