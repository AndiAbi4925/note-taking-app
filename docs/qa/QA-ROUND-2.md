# QA Report: Round 2 (Candidate Build, Packaged Artifacts, and Release Readiness)

- **Scope mode:** Plan + Run + Verify + Assess release readiness
- **Candidate target (Initial Run):** Repo commit `55f5e55` (`main`), `Nome. Desktop v1.0.0`, packaged macOS `release/Nome. Desktop-1.0.0-arm64.dmg` / `release/mac-arm64/Nome. Desktop.app`, packaged Windows `release/Nome. Desktop-1.0.0-win.zip`
- **Environment:** macOS 27.2.1 (`arm64` Apple Silicon), Node `v26.0.0` (Electron bundled Node `v22.19.0` with `node:sqlite` FTS5), Swift `6.4.2`, Vitest `3.2.7`, Electron `36.9.5`. No physical human voice audio input, no live cloud ASR API keys, and no Windows VM available on this host.
- **Source of expected behavior:** `docs/PRD.md` (v1.1), `docs/USER_FLOWS.md`, `docs/BRAND_GUIDELINES_NOME.md` (`D-013`, `D-014`), `docs/FIGMA_INDEX.md`, `docs/DECISIONS.md` (`D-001`..`D-014`), and `QAtestingskill.md`
- **Date:** 2026-11-30

---

## 1. Risk-Based Test Plan Matrix (Round 2)

| Risk ID | Journey / Area | Impact | Likelihood | Priority | Layer Executed | Target Requirements |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| R2-01 | Packaged `.app` smoke launch, local `.md` Workspace init, bundled Swift helper execution | Critical | Medium | P0 | Executed assertion (E2E/app) | `U01`, `U02`, `N05`, `N07`, `N10` |
| R2-02 | Zero wrong-field paste, focus revalidation, Secure Input, terminal block, Windows UIPI | Critical | High | P0 | Unit + Integration + Code/UI flow audit | `U13`, `U14`, `U15`, `U17`, `U32` |
| R2-03 | Critical Fact Safety Gate (`FX-01`..`FX-10`), Clean vs Verbatim, dictionary boundary safety | Critical | High | P0 | Unit + Integration | `U10`, `U11`, `U12`, `U18` |
| R2-04 | Real microphone capture, preflight offline/key/budget checks, mid-session disconnect | High | High | P0 | Code/UI audit + Integration + Hardware (Blocked) | `U03`, `U09`, `U26`, `N08` |
| R2-05 | Local Markdown `.md` files, external edit mtime sync, empty blank draft guard, letterhead HTML export | High | Medium | P0 | Unit + Integration + UI audit | `U20`, `N01`-`N06` |
| R2-06 | Privacy guarantees: 0 audio files on disk, 120s RAM cap, FX-08 canary log scan, OS Keychain vault, local profiles | Critical | Medium | P0 | Unit + Integration + Disk scan | `U19`, `U21`-`U24`, `U27`, `U28` |
| R2-07 | Brand fidelity (`Nome.`, official `.Nome.` logo `D-014`, Full English `D-013`), WCAG AA tokens, `D-008` | High | Low | P1 | Unit + Static source scan | `U25`, `N09`, `D-008`, `D-013`, `D-014` |
| R2-08 | Live hardware voice accuracy, live cloud BYO ASR APIs, live Windows 10/11 VM runtime | High | Medium | P1 | Physical hardware / VM (Blocked) | `U03`, `U10`, `U13`, `U32` |

---

## 2. Test Execution Ledger (Initial Run on Candidate `55f5e55`)

Strict status labels per `QAtestingskill.md`: `Passed`, `Failed`, `Blocked`, `Not run`, `Not applicable`.

| ID | Requirement | Scenario | Build / Env | Evidence Type | Status | Evidence / Defect Ref |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| T-001 | `U01`, `N07`, `N10` | Smoke launch packaged `release/mac-arm64/Nome. Desktop.app` against clean temp `NOME_DATA_DIR` | `55f5e55` / macOS arm64 | Executed assertion (E2E/app) | Passed | Logged `NOME_SMOKE_READY`; created 4 local Workspace dirs, `.nome-meta/index.sqlite`, `MTG-2026-001-welcome-to-nome-local-memos.md`; exit code 0 |
| T-002 | `U02`, `U03`, `U14` | Execute bundled Swift helper inside packaged `.app` (`Contents/Resources/native/nome-macos-helper`) | `55f5e55` / macOS arm64 | Executed assertion (E2E/app) | Passed | `permissions`, `devices`, and `snapshot` returned valid JSON (`tests/unit/native-bridge.test.ts` 4/4 passed) |
| T-003 | `U04`-`U08`, `U17` | PTT key-repeat, short-tap <350ms, 250ms hands-free debounce, single-session late-callback guard, 4:30/5:00 cap, shortcut conflict rejection | `55f5e55` / Node 26 | Executed assertion (unit) | Passed | `tests/unit/session-controller.test.ts` (8/8 passed) |
| T-004 | `U14`, `U15`, `U17`, `FX-07` | 500 randomized focus-switch, selection-change, and duplicate-replay iterations | `55f5e55` / Node 26 | Executed assertion (unit) | Passed | `0` wrong-field pastes, `0` duplicate inserts across 500 runs |
| T-005 | `U10`-`U12`, `FX-01`..`FX-05`, `FX-09`, `FX-10` | Clean vs Verbatim backtrack, Critical Fact Safety Gate (amounts, dates, URLs, negations, conditionals, code identifiers), minimal external payload (`U24`) | `55f5e55` / Node 26 | Executed assertion (unit + mocked provider) | Passed | `tests/unit/speech-and-fact-guard.test.ts` (6/6 passed) |
| T-006 | `N01`-`N05`, `U20`, `U21`, `U27`, `U28` | Local `.md` YAML persistence, restart survival, external `.md` edit mtime re-index, letterhead `YYYY-MM-DD` validation & HTML export, SQLite migration rollback, profile isolation | `55f5e55` / Node 26 | Executed assertion (unit) | Passed | `tests/unit/storage-and-migrations.test.ts` (8/8 passed) |
| T-007 | `U18`, `U19`, `U21`-`U23`, `N10`, `FX-08` | Loopback `127.0.0.1` token auth (`401`/`200`), Dictionary duplicate guard (`409`), History opt-out & isolated delete, `FX-08` canary scan (0 leaks, 0 disk audio files) | `55f5e55` / Node 26 | Executed assertion (integration) | Passed | `tests/integration/gateway-and-privacy.test.ts` (4/4 passed) |
| T-008 | `U28` | OS-encrypted BYO API key `SecretVault` (zero plaintext on disk, profile isolation, immediate revocation) | `55f5e55` / Node 26 | Executed assertion (unit) | Passed | `tests/unit/secret-vault.test.ts` (2/2 passed) |
| T-009 | `N07`, `N09`, `U25`, `D-008`, `D-013`, `D-014` | WCAG AA contrast tokens, official `.Nome.` logo + 10 mascot SVGs, MIT license, `electron-builder.yml`, zero em dashes/emojis/prohibited claims in UI & README | `55f5e55` / Node 26 | Executed assertion (unit) | Passed | `tests/unit/brand-and-contracts.test.ts` (4/4) + `tests/unit/packaging-and-docs.test.ts` (2/2) passed |
| T-010 | `U32` | Verify Windows x64 cross-packaged ZIP artifact structure | `55f5e55` / macOS arm64 | Executed assertion (artifact inspection) | Passed | `release/Nome. Desktop-1.0.0-win.zip` (`114 MB`) contains `Nome. Desktop.exe`, `resources/app.asar`, and `resources/native/NomeWinHelper.ps1` |
| T-011 | `U03`, `U09`, `N08` | Live Web Audio PCM16 capture + RMS metering and client preflight check when cloud/Whisper engine selected in `App.tsx` | `55f5e55` / Code audit | Code review | **Failed** | `DEF-201`: `App.tsx` only submits `quickDraftText` without capturing PCM16 audio via `AudioContext`/`getUserMedia` or checking offline/key/budget preflight before starting |
| T-012 | `U09`, `U26` | Server-side preflight endpoint & voluntary soft-budget enforcement (`BUDGET_LIMIT_REACHED`) on `POST /api/v1/sessions/transcribe` | `55f5e55` / Code audit | Code review | **Failed** | `DEF-202`: `server/src/gateway.ts` does not enforce `softCapMinutes` (`429`) before cloud BYO transcription or expose `/api/v1/sessions/preflight` |
| T-013 | `U13`, `U14`, `U15` | Renderer-to-native cross-app `captureTargetSnapshot` + focus revalidation + `insertPlainText` wiring on global dictation trigger | `55f5e55` / Code audit | Code review | **Failed** | `DEF-203`: `App.tsx` skips native `captureTargetSnapshot()` and `insertPlainText()` when triggered from global shortcut/tray, bypassing automated cross-app paste and focus revalidation |
| T-014 | `U20` | Closing a newly clicked blank Memo draft creates zero `.md` files on disk | `55f5e55` / Code audit | Code review | **Failed** | `DEF-204`: `handleCreateMemo` in `App.tsx` immediately saves placeholder text (`Untitled Memo`) to disk on click instead of holding an unsaved draft until edited |
| T-015 | `U28` | Create and list isolated local profiles (`Personal`, `Campus`) via loopback API and Settings UI | `55f5e55` / Code audit | Code review | **Failed** | `DEF-205`: `NomeDatabase.listProfiles()` / `ensureProfile()` not yet wired to `/api/v1/profiles` or `SettingsView.tsx` |
| T-016 | `U03`, `U10`, `U11` | Live physical microphone capture with human voice across English and bilingual Indonesian-English utterances | macOS arm64 | Physical hardware (blocked) | **Blocked** | Agent has no physical microphone speech source; requires user testing on local Mac |
| T-017 | `N08`, `U24` | Live third-party cloud ASR calls against real Groq, Deepgram Nova-3, and OpenAI endpoints | macOS arm64 | External credentials (blocked) | **Blocked** | No third-party speech API keys configured in environment (mocked adapter contract verified in `T-005`) |
| T-018 | `U01`, `U15`, `U32` | Live Windows 10/11 runtime: SmartScreen prompt, System Tray, `Ctrl+Win`, UIA focus lock, Administrator UIPI block, Windows Narrator | No Windows VM | Physical hardware (blocked) | **Blocked** | Host is macOS arm64 with no Windows VM; static ZIP packaging and Win32/UIPI JSON bridge verified in `T-010` and `T-002` |

---

## 3. Defect Reports (Round 2 Initial Run)

### DEF-201: Renderer `App.tsx` lacks live Web Audio PCM16 capture and client preflight checks (`offline` / missing key / soft cap)

- **Severity:** High
- **Priority:** P0
- **Scope:** `app/src/App.tsx`, `app/src/lib/audioCapture.ts` (missing)
- **Requirement(s):** `U03`, `U09`, `N08`
- **Evidence level:** Code review
- **Preconditions:** User selects `whisper_http`, `groq`, `deepgram`, or `openai` in Settings and starts dictation.
- **Expected:** Client checks preflight (offline cloud block, missing BYO key, voluntary soft budget) before opening the microphone, captures live 16 kHz PCM16 audio with real RMS metering and disconnect handling, and falls back gracefully to local practice input when keyless `local` engine is active.
- **Actual:** `App.tsx` starts a mock timer and submits `quickDraftText` without capturing `MediaDevices` PCM16 audio or running preflight.
- **Steps to reproduce:**
  1. Inspect `app/src/App.tsx` `startDictation` and `finishDictation`.
- **Frequency:** 1 of 1
- **Evidence:** `app/src/App.tsx` lines 206-250.
- **Workaround:** None for live cloud/Whisper mic input.
- **Status:** Open

### DEF-202: Loopback gateway lacks `/api/v1/sessions/preflight` and does not enforce voluntary `softCapMinutes` on cloud BYO transcription

- **Severity:** High
- **Priority:** P0
- **Scope:** `server/src/gateway.ts`
- **Requirement(s):** `U09`, `U26`
- **Evidence level:** Code review
- **Preconditions:** User configures a voluntary soft cap (`softCapMinutes: 1`) on a BYO cloud provider (`groq`/`deepgram`/`openai`) and exceeds it.
- **Expected:** `POST /api/v1/sessions/preflight` and `POST /api/v1/sessions/transcribe` reject cloud BYO requests with `429 BUDGET_LIMIT_REACHED` (while keeping `local` and `whisper_http` unlimited and offering instant switch to Local Engine).
- **Actual:** `gateway.ts` only reports `budgetReached` on `GET /api/v1/usage/summary` and proceeds with transcription.
- **Steps to reproduce:**
  1. Set `softCapMinutes: 1` and record 60s of cloud usage.
  2. Call `POST /api/v1/sessions/transcribe` with `provider: "groq"`.
- **Frequency:** 1 of 1
- **Evidence:** `server/src/gateway.ts` lines 354-404.
- **Workaround:** None.
- **Status:** Open

### DEF-203: Renderer dictation flow does not execute native `captureTargetSnapshot`, focus revalidation, and `insertPlainText` on external targets

- **Severity:** High
- **Priority:** P0
- **Scope:** `app/src/App.tsx`
- **Requirement(s):** `U13`, `U14`, `U15`, `U17`
- **Evidence level:** Code review
- **Preconditions:** User invokes global dictation shortcut (`Cmd+Shift+Space` / tray) while an external app (e.g., Slack or Notes) is focused.
- **Expected:** App captures `TargetSnapshot` at recording start, re-captures at commit, runs fail-closed focus/Secure/Terminal/UIPI revalidation, inserts plain text once via `window.nomeDesktop.insertPlainText()` when valid, or holds safely in `ResultRecoveryCard` on focus change / Secure Input / Terminal / UIPI.
- **Actual:** `App.tsx` bypasses `window.nomeDesktop.captureTargetSnapshot()` and `insertPlainText()`, always routing to `ResultRecoveryCard`.
- **Steps to reproduce:**
  1. Inspect `app/src/App.tsx` `startDictation` and `finishDictation`.
- **Frequency:** 1 of 1
- **Evidence:** `app/src/App.tsx` lines 206-270.
- **Workaround:** Copy from Result Card manually.
- **Status:** Open

### DEF-204: Clicking `New Memo` writes a placeholder `.md` file immediately even if the user closes the blank draft

- **Severity:** Medium
- **Priority:** P1
- **Scope:** `app/src/App.tsx`, `app/src/components/MemoEditorView.tsx`
- **Requirement(s):** `U20`
- **Evidence level:** Code review
- **Preconditions:** User clicks `New Memo` and immediately clicks `Back` without typing anything.
- **Expected:** Zero `.md` files are created on disk when a blank draft is closed (`U20`).
- **Actual:** `handleCreateMemo` immediately calls `nomeApi.saveMemo` with `"Untitled Memo"` and placeholder body text, creating a file on disk right away.
- **Steps to reproduce:**
  1. Click `New Memo`, then immediately click `Back`.
- **Frequency:** 1 of 1
- **Evidence:** `app/src/App.tsx` lines 253-266.
- **Workaround:** Manually delete the newly created blank Memo.
- **Status:** Open

### DEF-205: Local multi-profile management (`U28`) is not exposed via `/api/v1/profiles` or Settings UI

- **Severity:** Medium
- **Priority:** P1
- **Scope:** `server/src/gateway.ts`, `app/src/components/SettingsView.tsx`
- **Requirement(s):** `U28`
- **Evidence level:** Code review
- **Preconditions:** User wants to create a second isolated local profile (e.g., `Campus` alongside `Personal`) without an account.
- **Expected:** Settings displays local profiles and lets the user create a new local profile via `/api/v1/profiles`.
- **Actual:** `NomeDatabase` supports multi-profile isolation, but no HTTP endpoint or Settings UI exposes it.
- **Steps to reproduce:**
  1. Open Settings and look for Local Profiles section.
- **Frequency:** 1 of 1
- **Evidence:** `server/src/gateway.ts` and `app/src/components/SettingsView.tsx`.
- **Workaround:** Launch with `NOME_DATA_DIR` environment variable.
- **Status:** Open

---

## 4. Initial Round 2 Gate Assessment (Pre-Fixes)

| Status | Count |
| :--- | :--- |
| Passed | 10 |
| Failed | 5 (`DEF-201` High, `DEF-202` High, `DEF-203` High, `DEF-204` Medium, `DEF-205` Medium) |
| Blocked | 3 (`T-016` physical mic/voice, `T-017` live cloud BYO keys, `T-018` live Windows VM) |
| Not run | 0 |
| Not applicable | 0 |

**Initial Round 2 Recommendation:** **Hold** (3 open High defects `DEF-201`, `DEF-202`, `DEF-203` fail Gate `G2 Blocking defects`). Proceed immediately to Phase 7 remediation under the `>= 5 commits` push-per-commit rule, re-package, and re-verify.

---

## 5. Phase 7 Fix Verification (`Verify` Mode) and Final Release Readiness Assessment

All 5 Round 2 defects (`DEF-201`..`DEF-205`) were remediated across 5 separate pushed commits (`ac31262`, `9afe5d4`, `ccf8cf5`, `98ab448`, `52cf9b2`), followed by full macOS `.dmg`/`.zip` and Windows `.zip` repackaging and live `.app` smoke verification on candidate `52cf9b2`.

### Fix Verification Table

| Defect ID | Fix Commit(s) | Verified On Build | Original Scenario Result | Adjacent Regression Checks | Final Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `DEF-201` | `ccf8cf5`, `98ab448`, `52cf9b2` | `52cf9b2` (macOS arm64 + repacked `.app`) | Passed (`LiveMicRecorder` captures 16kHz PCM16 in RAM with RMS + disconnect handler; client runs preflight before mic start; DSP unit test verified) | Full 43/43 Vitest suite + live repacked `.app` smoke launch passed | Verified Closed |
| `DEF-202` | `ac31262`, `52cf9b2` | `52cf9b2` (loopback HTTP integration) | Passed (`/api/v1/sessions/preflight` returns `OFFLINE_CLOUD_PROVIDER`, `MISSING_API_KEY`, `BUDGET_LIMIT_REACHED`; `/api/v1/sessions/transcribe` returns `429` when cap exceeded; `local` stays unlimited offline) | `gateway-and-privacy.test.ts` + `qa2-regressions.test.ts` passed | Verified Closed |
| `DEF-203` | `98ab448`, `52cf9b2` | `52cf9b2` (macOS arm64 + unit/UI) | Passed (`App.tsx` captures `TargetSnapshot` at start and commit, blocks `SecureField` at preflight, revalidates via `revalidateTargetForInsertion`, calls `insertPlainText` when verified, and fails closed to `ResultRecoveryCard` on focus shift / Terminal / UIPI) | 500-iteration focus-switch replay suite (`0` wrong-field, `0` duplicate) still passing | Verified Closed |
| `DEF-204` | `98ab448`, `52cf9b2` | `52cf9b2` (integration + UI) | Passed (blank `New Memo` stays in memory with `id: ''` until edited; blank POST returns `memo: null` and writes 0 `.md` files) | `storage-and-migrations.test.ts` 8/8 passed | Verified Closed |
| `DEF-205` | `9afe5d4`, `98ab448`, `52cf9b2` | `52cf9b2` (integration + UI) | Passed (`GET/POST /api/v1/profiles` creates and lists isolated local profiles without accounts; wired in `SettingsView.tsx`) | Multi-profile storage isolation test still passing | Verified Closed |

### Updated Status Counts (Candidate `52cf9b2`)

| Status | Count | Notes |
| :--- | :--- | :--- |
| Passed | 15 | All 9 Vitest suites (`43/43` tests), `tsc` typecheck, live repacked macOS `.app` smoke launch (`NOME_SMOKE_READY`), bundled Swift helper execution, Windows x64 ZIP package inspection, and 0-em-dash/0-emoji repo scan |
| Failed | 0 | Zero open defects |
| Blocked | 3 | `T-016` (physical mic/human voice), `T-017` (live Groq/Deepgram/OpenAI API keys), `T-018` (live Windows 10/11 VM runtime & SmartScreen/UIPI/Narrator) |
| Not run | 0 | All executable checks on this host completed |
| Not applicable | 0 | None |

### Open Defects by Severity (Post-Verification)

| Severity | Open Count | Deferred Count | Defect IDs |
| :--- | :--- | :--- | :--- |
| Critical | 0 | 0 | None |
| High | 0 | 0 | None |
| Medium | 0 | 0 | None |
| Low | 0 | 0 | None |

### Final Release Gates

| Gate | Criterion | Result | Evidence / Notes |
| :--- | :--- | :--- | :--- |
| G1 Critical journeys | All automated & locally executable P0 journeys pass on candidate build `52cf9b2` | **Pass** | `43/43` automated tests + live repacked macOS `.app` smoke launch + bundled Swift helper passed |
| G2 Blocking defects | Zero open Critical or High defects | **Pass** | `DEF-201`..`DEF-205` all Verified Closed (`0` open) |
| G3 Privacy and safety | Zero wrong-field paste (500 runs), zero critical-fact drops (`FX-01`..`FX-10`), zero canary leaks (`FX-08`), zero disk audio | **Pass** | Verified in `session-controller.test.ts`, `speech-and-fact-guard.test.ts`, `gateway-and-privacy.test.ts` |
| G4 Platform & hardware coverage | Physical mic voice accuracy, live cloud BYO keys, and live Windows 10/11 VM runtime evidenced | **Insufficient** | `T-016`, `T-017`, `T-018` honestly marked `Blocked` due to host environment limits |

### Final Recommendation

**Recommendation:** **Insufficient evidence** for unconditional multi-platform GA sign-off (**Ready for local open-source macOS preview and user hardware verification**).

**Rationale:** Zero defects remain open (`0` Critical, `0` High, `0` Medium, `0` Low), and every locally executable gate (`G1`, `G2`, `G3`) passed on candidate `52cf9b2` including the repacked `106 MB` macOS `.dmg`, live `.app` smoke launch, `43/43` tests, 500 focus-switch checks, and `114 MB` Windows x64 `.zip` package verification. Per `QAtestingskill.md`, Gate `G4` lacks executed evidence for physical human voice capture (`T-016`), live third-party BYO cloud APIs (`T-017`), and live Windows 10/11 VM execution (`T-018`); completing those three user-side hardware checks unlocks full GA sign-off.
