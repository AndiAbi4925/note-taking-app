# Market and Technical Research

**Prepared:** 2026-11-29  
**Scope:** Independent market, competitor, speech pipeline, OS mechanics, and Indonesian audience research for system-wide voice dictation under the `Nome.` brand.  
**Evidence Key:** `[Verified]` confirmed directly from official docs, fetched bundles, or executable calculation; `[Reported]` reported in secondary analyses or vendor disclosures without independent replication; `[Inferred]` reasoned engineering or product hypothesis requiring runtime validation.

---

## 1. Wispr Flow Today (Independent Verification)

Independent web research checked Wispr Flow's official product site, help center, pricing, changelog, and Canto-2 disclosures as of November 2026.

### 1.1 Product Surfaces, Pricing, and Platforms

| Dimension | Verified / Reported Current State | Evidence Level and Source |
| :--- | :--- | :--- |
| Platforms | macOS (12+, Intel and Apple Silicon), Windows (10/11 x64), iOS (18.3+), Android (13+). Notetaker covers macOS, Windows, and iOS; Android focuses on dictation, dictionary, snippets, and local history. | `[Verified]` Wispr Flow site and Reference PRD S03, S25, S43 |
| Pricing (US public list) | Free (`$0`, ~2,000 words/week on desktop, 1,000 on mobile; slowdown then 5,000 cap noted in help docs); Pro (`$15/mo` or `$12/mo` annual = `$144/yr`, ~50% student/educator discount at `~$7.50/mo`); Growth (`$23/mo` dictation-only or `$33/mo` with Notetaker); Enterprise (custom, SAML SSO, SCIM, HIPAA BAA). | `[Verified]` wisprflow.ai pricing, Reference PRD S21, S22 |
| Core Dictation | Cloud-only speech processing (no offline transcription mode). Hold-to-talk (`Fn` on Mac, `Ctrl + Win` on Windows) and hands-free toggle (`Fn + Space` / `Ctrl + Win + Space`). Auto-removes filler words, handles spoken self-corrections (Backtrack), and formats developer syntax. | `[Verified]` wisprflow.ai docs, Reference PRD S01, S04, S05, S10 |
| Command Mode | Separate shortcut and entitlement; revises selected text, drafts at cursor, or routes web queries to Perplexity. | `[Verified]` Reference PRD S16, wisprflow.ai |
| Scratchpad / Notes | Desktop Scratchpad for typed or dictated rich-text drafts and images; separate Flow Notes experience on iOS. | `[Verified]` Reference PRD S24, S48 |
| Notetaker | Desktop (Mac/Win) and iOS meeting recorder with automatic meeting detection, 21+ language summaries, Ask AI chat, and MCP connector to Claude/ChatGPT/Gemini. | `[Verified]` wisprflow.ai changelog 2026 |
| Speech Model (Canto-2) | Rolled out November 2026 (10x scale of Canto-1). Vendor reports 36% relative WER drop across 14 internal languages (9.9% to 6.3%), 3.71% average WER on public European/conversational benchmarks, 7.01% on Voice Arena Hindi Monsoon, and custom dictionary recall rising from 41% to 69%. | `[Reported]` wisprflow.ai Canto-2 technical report (vendor-reported; Indonesian-English code-switching still lacks independent public benchmark) |

### 1.2 Verification of Reference PRD "Claims to Verify"

| Reference PRD Claim / Open Question | Independent Research Finding | Status and Action for Nome. |
| :--- | :--- | :--- |
| 1. Which field receives text if focus changes during processing? | Help center states Flow inserts into the active cursor field upon resolution; switching focus during processing risks inserting into the wrong window or requiring manual recovery. Exact commit-time focus-lock behavior in Wispr's binary remains unverified. | `[Partially Verified / Risk Confirmed]` **Product decision:** Nome. dictation must bind target PID, window, and focused element at start and revalidate at commit, failing closed to a private Result Card whenever focus or selection changes (U14). |
| 2. What persists under each privacy setting? | Official help center confirms two separate toggles: (a) "Improve the model for everyone" (default ON on Free/Pro, locked OFF on Enterprise; controls training only, does not disable cloud storage) and (b) "Dictation cloud storage" (controls cloud transcript/audio sync; turning it OFF discards audio post-transcription). Local history retention has separate controls (keep, 24h, never). | `[Verified]` wisprflow.ai Data and Privacy docs. **Product decision:** Never default-on model training; zero persistent dictation audio in P0 (RAM-only bounded 2-minute retry); separate local History opt-in from cloud sync (U19, U22). |
| 3. How does iPhone keyboard capture work (including Lockdown Mode)? | Standard iOS Flow Keyboard requires Full Access to record in-place. Under Apple Lockdown Mode, iOS blocks in-keyboard recording, so Flow switches to a "Start" handoff button that opens the main app to record and requires swiping back. | `[Verified]` wisprflow.ai iOS help docs. Confirms iOS mobile feasibility belongs in P2 (U33). |
| 4. How does bilingual Indonesian-English context affect recognition? | Wispr lists 100+ languages (23 auto-detected including Indonesian) and Canto-2 reports multilingual gains, including Hindi code-switching on Monsoon, but zero public Indonesian-English ("Indoglish") benchmark exists. | `[Unresolved / Gap Confirmed]` **Product decision:** Treat Indonesian-English code-switching accuracy as an explicit QA benchmark requirement with a dedicated bilingual + protected-facts fixture suite (U10, U12). |
| 5. Which pipeline stages run locally vs cloud? | Wispr Flow is confirmed cloud-only for dictation transcription; bundled ONNX/Opus assets in macOS package likely handle local VAD/audio framing, while recognition and formatting run in cloud. Exact runtime wire protocol remains unverified without runtime instrumentation. | `[Reported / Inferred]` **Product decision:** Document client vs cloud boundary transparently before first recording; support both cloud ASR and optional local/mock fallback behind a clean provider interface. |
| 6. Which features vary by account/plan? | Confirmed across public pricing and help pages: weekly word cap, training default, Notetaker history duration, SSO/SCIM, HIPAA BAA, and organization Scratchpad/storage policies all vary by tier. | `[Verified]` wisprflow.ai pricing and enterprise docs. **Product decision:** Expose explicit server-evaluated entitlement and quota state in UI before recording starts (U09, U26). |

---

## 2. Competitor Matrix

| Competitor | Platforms | Pricing | Offline Support | Language / Indonesian Support | Insertion Method | Key Weaknesses / Gaps | Evidence Level |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Wispr Flow** | macOS, Windows, iOS, Android | Free (2k words/wk); Pro `$15/mo` (`$144/yr`); Growth `$23-$33/mo` | No (cloud-only) | 100+ langs (23 auto-detect incl. ID); Canto-2 strong multilingual | Accessibility + clipboard/event injection; recovery notification on fail | Expensive in IDR (~Rp 240k/mo); no offline mode; default-on training on Free/Pro; no Indonesian institutional document workflow | `[Verified]` |
| **Superwhisper** | macOS, Windows, iOS, Android | Free (small local models); Pro `$8.49/mo` (`$84.99/yr`); Lifetime `$249.99` | Yes (local Whisper and Parakeet) | 100+ langs via Whisper | System-wide insertion via OS accessibility/paste | Local Parakeet is English-biased; Indonesian colloquial/code-switching weaker on smaller local Whisper models; USD pricing; no workspace/memo system | `[Verified]` |
| **MacWhisper** | macOS only | Free basic; Pro `~EUR 65` one-time | Yes (local Whisper) | 99+ langs via Whisper | Primarily file transcription (audio/video import + export), secondary dictation | Not built primarily for sub-second cross-app live dictation; macOS-only; no live Indonesian cleanup/safety gate | `[Verified]` |
| **Aqua Voice** | macOS, Windows, iOS, Android | Free (1k words/mo); Pro `$12/mo` (`$120/yr`) | No (cloud-only Avalon model) | 49 languages (English/dev-centric) | Direct cross-app insertion with screen context | Cloud-only; narrower language list and weaker focus on Indonesian bilingual workplace vocabulary; USD subscription | `[Verified]` |
| **OpenWhispr** | macOS (open source) | Free OSS (Bring Your Own API Key) | Partial (depends on user setup) | Depends on chosen API (OpenAI/Groq) | Clipboard/keyboard paste | Requires developer setup and managing third-party API keys; minimal safety/focus validation; no consumer UX or notes ecosystem | `[Reported]` |
| **VoiceInk** | macOS only | `$25-$49` one-time license | Yes (local Whisper) | 90+ langs via Whisper | macOS native insertion | macOS-only; local Whisper model download size/RAM overhead; lacks cloud-speed code-switching cleanup and institutional workspace bridge | `[Verified]` |
| **Talon Voice** | macOS, Windows, Linux | Free public / paid beta | Yes (Conformer D / local) | English-first; Indonesian requires custom scripting/backends | Low-level OS input synthesis | Built for hands-free command scripting and RSI accessibility, steep learning curve, poor out-of-the-box Indonesian prose dictation | `[Verified]` |
| **macOS Dictation (Built-in)** | macOS | Free (OS built-in) | Partial (on-device for major locales on Apple Silicon; variable for Indonesian) | Supports Indonesian, weak mixed-language code-switching | Native OS text input | No filler cleanup, no Backtrack self-correction, no custom dictionary UI, no recovery on failure, inconsistent Indonesian offline punctuation | `[Verified]` |
| **Windows Voice Access / Win+H** | Windows 10/11 | Free (OS built-in) | Voice Access offline; `Win+H` cloud-reliant | Voice Access full packs heavily focused on EN/DE/FR/ES; weak Indonesian support | Native Windows input | Fragmented Indonesian support, no AI cleanup or Indoglish handling, no personal dictionary or structured notes | `[Verified]` |
| **New Entrants (Spokenly, JotMe)** | macOS / Windows | Freemium (`$8-$15/mo` range) | Spokenly supports local + cloud | Multilingual via Whisper/cloud APIs | Accessibility / paste | Generic global dictation tools with no Indonesian pricing parity, UU PDP positioning, or integration with institutional meeting/memo tools | `[Reported]` |

---

## 3. Speech and Cleanup Stack Comparison (Indonesian, English, Mixed)

### 3.1 ASR Providers (Cloud and Local)

| Option | Deployment | Streaming Support | Latency Profile | Indonesian & Code-Switching Evidence | Approx. Cost / Hour | Custom Vocabulary Support | Data Retention / Privacy | Evidence Level |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Deepgram Nova-3** | Cloud (WebSocket + REST) | Yes (native WebSocket partials) | Sub-300 ms streaming turnaround | Native Indonesian (`id`) + multilingual code-switching support; strong domain stability | `~$0.26/hr` (`$0.0043/min`; ~20% multilingual premium possible) | Strong: native Keyterm Prompting for tech terms, names, acronyms | Paid/Enterprise API offers Zero Data Retention (ZDR) and no training | `[Verified]` deepgram.com, getvoibe.com |
| **ElevenLabs Scribe (v2 / v3 Live)** | Cloud (Live + Batch) | Yes (Scribe Live) | Low-latency live endpointing | Strong multilingual code-switching and localized phrasing capture | `~$0.22/hr` (credit/minute metered; add-ons extra) | Supported via keyterms/entity options | Paid API zero training; enterprise ZDR available | `[Reported]` elevenlabs.io, getvoibe.com |
| **Groq Whisper Large-v3-Turbo** | Cloud (REST batch via LPU) | Chunked only (no native WS) | 200x+ real-time (~150-400 ms for 10-30s clips) | Good multilingual coverage via Whisper v3; colloquial Indoglish needs prompt conditioning | `~$0.04/hr` (lowest cloud cost; 10s minimum billing unit) | Soft biasing via `prompt` parameter (token-limited) | Paid tier no training by default; verify ZDR before production; free tier may log | `[Verified]` groq.com, getvoibe.com |
| **OpenAI `gpt-4o-transcribe`** | Cloud (REST / Realtime WS) | Realtime API only (high cost) | Batch ~0.8-2.0 s; Realtime `<200 ms` | Strong contextual inference on mixed Indonesian-English sentences | Mid-tier token metered (`gpt-4o-transcribe`); Realtime very expensive (`$32-$40/M` audio tokens) | Context prompt biasing supported | Paid API no training by default; 30-day abuse logs unless ZDR contract | `[Verified]` openai.com |
| **WhisperKit (`large-v3-turbo` / ID fine-tunes)** | Local (macOS Apple Silicon ANE + Metal) | Chunked VAD streaming | ~90-100 ms per second of audio on M-series | Good formal Indonesian; Indonesian fine-tunes (e.g. `whisper-large-v3-turbo-id`) improve colloquial WER on FLEURS-id / CV17 | `$0` marginal (user hardware; ~500 MB-1.5 GB download) | Soft `initial_prompt` + deterministic post-correction | 100% on-device; zero external audio transmission (ideal for UU PDP) | `[Verified]` argmax / Hugging Face / codictate benchmarks |
| **whisper.cpp (`large-v3-turbo` GGUF)** | Local (macOS Metal + Windows CPU/GPU) | Chunked VAD streaming | Fast on Metal/CUDA; slower on CPU-only Windows laptops | Same Whisper model family as above; portable cross-platform | `$0` marginal (higher thermal/battery load than ANE on Mac) | Soft `initial_prompt` + deterministic post-correction | 100% on-device | `[Verified]` whisper.cpp ecosystem |

### 3.2 Cleanup Layer and Safety Strategy

- **Verbatim Mode (U11):** Returns ASR transcript with basic punctuation only; preserves spoken filler and self-corrections; skips LLM rewriting entirely for lowest latency.
- **Clean Mode (U11 + U12):** Uses a low-latency structured LLM pass (e.g., Gemini 2.5 Flash-Lite, GPT-4o-mini, or Groq Llama 3.1 8B, with deterministic rule-based Indonesian/English cleanup as zero-key local fallback) constrained by a strict JSON output schema and short deadline (<= 900 ms).
- **Deterministic Protected-Facts Gate (U12):** Runs client-side or gateway-side after cleanup to compare raw ASR vs Clean output for: currency amounts (`Rp`, `juta`, `ribu`, digits), dates/times, URLs/emails, dictionary entities, code identifiers (`camelCase`, `snake_case`), and Indonesian/English negation/condition markers (`tidak`, `bukan`, `jangan`, `tanpa`, `not`, `don't`, `if`, `jika`, `kalau`). Any silent drop or flip automatically degrades delivery from auto-insert to private Result Card preview with raw vs clean candidate toggle.
- **Recommended Speech Architecture for Nome. P0:**
  - **Primary Cloud Provider Interface:** Groq Whisper Large-v3-Turbo (`~$0.04/hr`, best IDR unit economics for Rp 49.000/mo Pro tier) and Deepgram Nova-3 (`~$0.26/hr`, streaming + native keyterm boosting for high-accuracy institutional/bilingual tiers) both supported via pluggable `SpeechProvider` adapters.
  - **Local / Zero-Key Fallback:** Local deterministic/whisper.cpp adapter + mock fixture provider so the app, offline checks, and automated test suites operate reliably without third-party API keys.

---

## 4. Desktop Platform Mechanics

### 4.1 macOS (Primary P0 Target)

| Mechanism | Official API | Technical Constraints and Design Implications | Evidence Level |
| :--- | :--- | :--- | :--- |
| Global Hotkey | `CGEventTap` (CoreGraphics) or Carbon `RegisterEventHotKey` | Detecting hold/release on modifier/special keys like `Fn` or `Ctrl + Option` requires `CGEventTap` (and Accessibility permission). Event tap callbacks must return rapidly or macOS disables the tap; handle `tapDisabledByTimeout` by re-enabling cleanly. | `[Verified]` Apple CoreGraphics docs |
| Accessibility and Focus Tracking | `AXUIElement` (`ApplicationServices`) | Queries frontmost PID, focused UI element role (`AXTextArea`, `AXTextField`, `AXWebArea`), and `AXSelectedTextRange`. Requires Accessibility TCC grant (`AXIsProcessTrusted`). Re-query at commit time to enforce U14 fail-closed focus validation. | `[Verified]` Apple ApplicationServices docs |
| Audio Capture | `AVAudioEngine` / CoreAudio (`AudioObject`) | Requires `NSMicrophoneUsageDescription` and Microphone TCC grant. Supports explicit input device selection, real-time RMS level metering, and device removal notifications (`AVAudioEngineConfigurationChange`). | `[Verified]` Apple AVFoundation docs |
| Secure Input Detection | `IsSecureEventInputEnabled()` (Carbon HIToolbox) + `AXSubrole == AXSecureTextField` | When active (password fields, `sudo` prompts, banking inputs), global key taps are restricted and Accessibility reads are blocked. Dictation must immediately block capture/auto-insertion and never leak text (U15). | `[Verified]` Apple Carbon / AX docs |
| Safe Text Insertion | `AXUIElementSetAttributeValue` (`kAXSelectedTextAttribute`) with guarded clipboard-snapshot + `CGEvent` `Cmd+V` fallback | Direct AX insertion avoids clobbering the clipboard but fails in some Electron/web `contenteditable` editors. Guarded paste snapshots `NSPasteboard.changeCount`, pastes plain text only, never synthesizes `Return`/`Enter`, and restores clipboard only if `changeCount` remained unchanged (U13, U17). | `[Verified]` Apple docs + Reference PRD |
| Signing and Notarization | Apple `Developer ID Application` + Hardened Runtime + `notarytool` | Distribution outside the Mac App Store requires Developer ID signing and notarization so Gatekeeper allows launch. Without Developer ID credentials, builds are unsigned / ad-hoc signed and must document the Gatekeeper bypass for local evaluation. | `[Verified]` Apple Notarization docs |

### 4.2 Windows (Secondary Target / Cross-Platform Reach)

| Mechanism | Official API | Technical Constraints and Design Implications | Evidence Level |
| :--- | :--- | :--- | :--- |
| Global Hotkey | Win32 `RegisterHotKey` or low-level `WH_KEYBOARD_LL` hook | `RegisterHotKey` avoids keylogger heuristics for standard chords (`Ctrl+Alt+Space`), whereas hold-to-talk `Ctrl + Win` requires `WH_KEYBOARD_LL` (higher AV scrutiny). Reserved OS shortcuts cause registration failure and must report conflict cleanly. | `[Verified]` Microsoft Win32 docs |
| Focus Inspection | Microsoft UI Automation (`IUIAutomation`) | Identifies focused control type (`Edit`, `Document`), `IsPassword`, and process ID for target binding and revalidation. | `[Verified]` Microsoft UIA docs |
| Text Insertion | Win32 `SendInput` (Unicode key events or clipboard + `Ctrl+V`) | Never synthesize `VK_RETURN`. Clipboard fallback must guard clipboard sequence number (`GetClipboardSequenceNumber`). | `[Verified]` Microsoft SendInput docs |
| Elevated Window Limits (UIPI) | User Interface Privilege Isolation | A standard Medium-integrity process cannot send `SendInput` or drive UI Automation against an elevated High-integrity (Admin) window. Do NOT force `requireAdministrator` (breaks drag-drop and triggers UAC every launch); instead detect insertion failure / integrity mismatch and fail closed to the private Result Card. | `[Verified]` Microsoft UIPI docs |
| Packaging and Signing | NSIS / MSIX + Authenticode OV/EV signing | Unsigned apps using keyboard hooks and `SendInput` trigger Microsoft Defender SmartScreen warnings. Full commercial rollout requires Authenticode signing and reputation building or Microsoft Store distribution. | `[Verified]` Microsoft SmartScreen docs |

---

## 5. Indonesian Market Analysis for Nome. Audiences

| Audience Segment (from Nome. Guidelines) | Daily Writing & Dictation Pain Points | Local Context and Constraints | Pricing & Compliance Fit | Evidence Level |
| :--- | :--- | :--- | :--- | :--- |
| **Academics and Institutions** (Lecturers, LPM / Penjaminan Mutu, Secretariat, Campus Units; e.g., UNHAS context seen in live app `nama@unhas.ac.id`) | Heavy administrative writing alongside teaching: BKD reports, evaluation memos, official `Kop Surat Resmi` correspondence, WhatsApp coordination, and meeting follow-ups. | Mixed Bahasa Indonesia formal + academic English terms + campus acronyms (`SISTER`, `BKD`, `WITA`, `RPT-2026-003`). Institutional IT scrutinizes data privacy under **UU PDP (Law No. 27 of 2022)**, rejecting tools that train on academic/student records. | Wispr Flow at `$15/mo` (~Rp 240.000/mo) exceeds individual academic WTP (Rp 50.000-150.000/mo). Nome.'s existing **Rp 49.000/bulan** Pro Unlimited tier sits squarely in the sweet spot! | `[Verified]` Live app audit, Indonesian academic AI & UU PDP research |
| **Product Teams, Organizations, Professionals, and Freelancers** | Constant rapid communication in Slack, WhatsApp Web, Gmail, Notion, Google Docs, Linear/Jira, and AI coding/chat prompts (Claude, ChatGPT, Cursor). | Heavy mid-sentence Indonesian-English code-switching ("Tolong kirim revised deck ke Kak Dara..."), technical identifiers (`camelCase`, `API`, `PR`), and fast chat tempo where typing slows thought. | High preference for local payment methods (QRIS/VA) and Rp 49.000/mo pricing; strong demand for local-first privacy and fast recovery on unstable campus/cafe Wi-Fi. | `[Reported / Inferred]` Market research + Reference PRD |

---

## 6. Surface Name Conflict Check

Candidate dictation surface labels inside the `Nome.` brand architecture were screened against existing dictation products and trademark/product collisions (ensuring zero imitation of "Wispr" or "Flow"):

| Candidate Label | Meaning / Brand Fit | Conflict Check Result | Evidence Level |
| :--- | :--- | :--- | :--- |
| **`Nome. Suara`** | "Suara" (voice) directly extends Nome.'s existing Step 1 label (`Input Suara`) and audio-bot mascot language. | No existing voice dictation software named "Nome Suara" found in web search. | `[Verified]` Web search 2026-11-29 |
| **`Nome. Tutur`** | "Tutur" (spoken utterance/expression) carries an articulate, institutional-friendly tone suited to academics and formal memos. | No existing voice dictation software named "Nome Tutur" found in web search. | `[Verified]` Web search 2026-11-29 |
| **`Nome. Ketik`** | "Ketik" (type) playfully frames voice as effortless typing anywhere ("Bicara, langsung tertetik"). | No existing voice dictation software named "Nome Ketik" found in web search. | `[Verified]` Web search 2026-11-29 |

---

## 7. Source Register

- Wispr Flow official site, pricing, changelog, Canto-2 report, and Help Center (`wisprflow.ai`, checked 2026-11-29).
- Competitor product documentation: Superwhisper (`superwhisper.com`), MacWhisper, Aqua Voice (`aquavoice.com`), VoiceInk, Talon (`talon.wiki`), Apple macOS Dictation, Microsoft Windows Voice Access (`microsoft.com`).
- Speech API documentation and benchmarks: Deepgram Nova-3 (`deepgram.com`), ElevenLabs Scribe (`elevenlabs.io`), Groq Whisper (`groq.com`), OpenAI Audio/Transcription (`openai.com`), WhisperKit / Hugging Face Indonesian Whisper fine-tunes (`huggingface.co`), Voice Arena (`getvoibe.com`, `wisprflow.ai`).
- OS platform documentation: Apple CoreGraphics (`CGEventTap`), ApplicationServices (`AXUIElement`), AVFoundation (`AVAudioEngine`), Apple Notarization (`apple.com`); Microsoft Win32 `RegisterHotKey`, `SendInput`, UIPI, SmartScreen (`microsoft.com`).
- Indonesian market and UU PDP references: Law No. 27 of 2022 (`UU PDP`), Indonesian academic AI adoption studies (UNESA, ResearchGate), Indonesian SaaS WTP analyses.
- Live Nome. web application (`https://nome-front-end.vercel.app`, fetched `/`, `/build/assets/app-XM1Yy1rC.css`, `/js/api-client.js`, `/js/nome-ui.js`, `/js/memo-fields.js`, inspected 2026-11-29).
