# Brand Integration Audit and Product Concept Brainstorm

**Prepared:** 2026-11-29  
**Brand:** `Nome.` (`https://nome-front-end.vercel.app`)  
**Scope:** Audit of the live Nome. application, gap analysis for system-wide voice dictation, and 3 candidate integration concepts for user selection (Phase 1 Question Window).

---

## 1. Live Brand Audit Summary

Direct inspection of `https://nome-front-end.vercel.app` (rendered screenshot, `/build/assets/app-XM1Yy1rC.css`, `/`, `/login`, `/signup`, `/memo`, `/history`, `/preview`, `/js/api-client.js`, `/js/nome-ui.js`, `/js/memo-fields.js`) resolved every missing token from Sections 4 and 7 of the original guidelines:

| Brand Area | Audit Finding | Verification Source |
| :--- | :--- | :--- |
| Core Palette | Warm paper canvas `#F8F7F3`, pure white cards `#FFFFFF`, muted border `#D9D9D9`, pure black text `#000000`, coral-red accent `#FF5347` (hover `#E0453A`), yellow highlight `#FFD027`, mascot ink `#262625`. | `[Verified]` `app-XM1Yy1rC.css` `:root` + `index.html` |
| Category & Workspace Pastels | Lavender `#F0EEFF` / `#5B45D9` (`Input Suara`, `Diskusi Tim Mingguan`), Sky `#E5F7FF` / `#0072B2` (`AI Diarisasi`) & `#EAF4FE` (`Rencana & Desain Produk`), Mint `#E8F8EE` / `#1B7A42` (`Hasil Notulensi`, status `Selesai`), Cream `#FEF6EC` (`Evaluasi & Laporan`), Soft Gray `#F4F4F3` (`Eksplorasi Ide Baru`). | `[Verified]` `index.html` |
| Typography | `Inter` (weights 400-900, tight `-0.05em` black headings at `64px`/`58px`, `20px` ExtraBold card headings, `14px` body) paired with system `ui-monospace` for document codes (`RPT-2026-003`) and step markers (`LANGKAH 01`). | `[Verified]` Google Fonts link + `app-XM1Yy1rC.css` |
| Elevation & Surfaces | Strictly flat card aesthetic (`box-shadow: none !important` globally) relying on `#FFFFFF` cards over `#F8F7F3` with `1px solid #D9D9D9` borders and `16px-24px` radii, plus one signature floating frosted-glass pill (`.floating-glass-pill`). | `[Verified]` `app-XM1Yy1rC.css` |
| Logo & Recording Mark | `/images/nome-logo.png` (`512x158 px`, `.Nome.` in black with coral soundwave bubble inside `o`), paired with an animated coral gradient recording orb (`#FF6B60 -> #FF5347 -> #E03D32`, pulsing white core). On `#FF5347` footer, wordmark inverts to white and orb flips to white with `#FF5347` core. | `[Verified]` `index.html` + rendered `/login` screenshot |
| Mascot Suite | 10 coherent SVG audio-bot illustrations (`recording_bot`, `soundwave_bot`, `soundwave_blob`, `snake_bot`, `ai-bubble`, `equalizer_bot`, `note_bot`, `whisper_bot`, `sonic-orb`, `spirit_wave`) using `#262625`, `#FF5347`, `#F8F7F3`. | `[Verified]` `index.html` + `/images/*.svg` |
| Backend & Auth Contract | Custom same-origin REST API (`/api/auth/login`, `/api/auth/me`, `/api/auth/logout`, `/api/memos/*`) with Bearer token auth, institutional `letter` (`Kop Surat Resmi`) schema, optimistic locking (`version`), and WITA (`Asia/Makassar`) / campus cues (`nama@unhas.ac.id`). Registration on web is currently admin-provisioned (`/signup`). | `[Verified]` `api-client.js`, `nome-ui.js`, `memo-fields.js`, `/login`, `/signup` |
| Sapaan Resolution (D-004) | 7 of 8 live occurrences use formal **"Anda"**; 1 hero line uses **"-mu"**. Standardized on **"Anda"** for all instructional, settings, modal, error, legal, and external copy, paired with neutral imperatives on buttons. | `[Verified]` audit + `[Extension]` rule |

### Brand Gaps Introduced by Desktop Voice Dictation (Marked as `Extension`)

1. **WCAG 2.2 AA Small-Text Contrast on Coral:** `#FFFFFF` on core `#FF5347` measures `3.19:1` (passes for large headings and icons, fails `4.5:1` for 13-15px button labels). Extension adds `--primary-cta-aa: #D4382D` (`4.77:1`) and `--primary-text-aa: #C93227` (`5.40:1` on white) while keeping `#FF5347` untouched for the core brand mark, recording orb, and decorative accents (D-005).
2. **Interactive Control Borders:** `#D9D9D9` on `#FFFFFF` is `1.41:1` (fine for decorative cards, too faint for interactive inputs and toggles). Extension adds `--border-interactive: #8A8A87` (`3.46:1`) and `#000000` focus rings.
3. **Floating System Overlay (HUD):** Desktop dictation runs over arbitrary third-party light and dark apps. Extension defines a high-contrast pill (`#161615` dark pill or frosted glass pill with `#FF5347` pulsing core, 5-bar RMS soundwave, and explicit text/icon state badges for all 8 states).
4. **Shortcut Keycap Chips and Sound Design:** Monospace keycap chips (`Fn`, `Ctrl + Option`, `Ctrl + Win`, `Esc`), reduced-motion static meter fallback, and subtle optional audio cues.

Full token tables and visual rules are documented in `docs/BRAND_GUIDELINES_NOME.md`.

---

## 2. Three Integration Concepts Inside `Nome.`

All three concepts keep the `Nome.` brand mark untouched, avoid imitating "Wispr" or "Flow", reuse verified `Nome.` tokens and mascots, and deliver safe, bilingual Indonesian-English desktop dictation.

### Concept 1: `Nome. Suara` (Desktop Dictation Companion + Direct Memo & Ruang Kerja Bridge) [RECOMMENDED]

| Field | Detail |
| :--- | :--- |
| **Concept name and surface label** | **`Nome. Suara`** (running text: *Nome Suara*; sub-label: *Dikte Suara Lintas Aplikasi*). Zero name conflicts found `[Verified]`. Extends Nome.'s existing Step 1 vocabulary (`Input Suara`) `[Verified]`. |
| **Relationship to Nome. today** | Standalone lightweight macOS/Windows menu-bar & tray desktop companion signed in with the existing `Nome.` account (via `/api/auth/login` or compatible local auth). Works independently for rapid cross-app dictation with local-first `Riwayat` and `Catatan`, while offering a one-click **"Simpan ke Memo"** action that files any dictated note directly into a `Nome.` `Ruang Kerja` (`Diskusi Tim Mingguan`, `Rencana & Desain Produk`, `Evaluasi & Laporan`, `Eksplorasi Ide Baru`) and optionally pre-fills `Kop Surat Resmi` metadata. Aligns with existing plans (proposal): **Gratis (`Rp 0`)** includes a weekly dictation allowance (e.g., 30 minutes/week or ~4,000 words/week); **Pro Unlimited (`Rp 49.000/bulan`)** unlocks unlimited dictation alongside meeting minutes `[Inferred proposal]`. |
| **Target user and core job** | Indonesian bilingual lecturers, secretariat staff, product leads, and developers who already need clean Indonesian-English writing in WhatsApp Web, Slack, Gmail, Google Docs, and AI prompts, and want selected dictated drafts to flow cleanly into Nome. `Memo` and `Ruang Kerja` without re-typing `[Verified: brand guidelines + Reference PRD]`. |
| **Differentiators** | 1. **Indonesian-English code-switching with Protected-Facts Gate:** Preserves amounts (`Rp1.500.000`), dates, campus/technical terms, and negation (`bukan`, `jangan`), routing risky outputs to a private preview card instead of silent corruption `[Inferred, verified via P0 QA fixtures]`.<br>2. **One-click Dictation-to-Memo Bridge:** Turns local dictated `Catatan` into structured `Nome.` `Memo` entries (with `Ruang Kerja` folder & optional `Kop Surat Resmi` fields) via Nome.'s existing `/api/memos` schema `[Verified: memo-fields.js]`.<br>3. **Local-first Privacy & IDR Parity:** Zero persistent audio by default (RAM-only 2-min retry), content-free telemetry, UU PDP-ready positioning, and bundled with Nome.'s Rp 49.000/mo tier (~80% below Wispr Flow's Rp 240k/mo) `[Verified: pricing & UU PDP research]`. |
| **Brand fit** | Directly echoes Nome.'s recording-orb badge in the menu bar and floating recording pill, reuses `Recording Bot` for mic onboarding, `Soundwave Bot` for active dictation, `AI Bubble` for Clean mode, and `Note Bot` for Catatan/Memo, all on warm `#F8F7F3` paper with `Anda` register and `ringkas dan praktis` copy `[Verified]`. |
| **Risks and unknowns** | 1. Live `nome-front-end.vercel.app` currently uses admin-provisioned accounts (`/signup` closed), so self-serve sign-in needs either a self-hosted compatible auth server or local-profile fallback in P0 `[Verified]`.<br>2. Real-world Indonesian-English WER across regional accents must be validated once live speech keys and human voice testing are available `[Inferred]`.<br>3. Users might expect meeting audio capture inside the companion; must communicate clearly that meeting diarisasi stays on Nome. Web until P2 `[Inferred]`. |
| **Evidence level** | Brand vocabulary, live API schema (`/api/auth/*`, `/api/memos`), pricing gap, and name check: `[Verified]`. Bilingual accuracy targets and quota numbers: `[Inferred / Proposal]`. |

---

### Concept 2: `Nome. Tutur` (Unified Nome. Desktop Suite: Dictation + Meeting Workspace Shell)

| Field | Detail |
| :--- | :--- |
| **Concept name and surface label** | **`Nome. Tutur`** (running text: *Nome Tutur*; desktop shell housing both *Tutur* system-wide dictation and the *Nome* Memo/Workspace browser). Zero name conflicts found `[Verified]`. |
| **Relationship to Nome. today** | Full installed desktop application replacing the browser tab for daily Nome. users. Combines system-wide dictation (`Tutur`) with an embedded `Ruang Kerja`, `Memo` list (`RPT-2026-003` cards), `Pratinjau Catatan`, and `Kop Surat Resmi` editor in one unified window. Shares Nome. sign-in and Pro Unlimited entitlement directly. |
| **Target user and core job** | Institutional secretariats, department heads, and heavy Nome. meeting users who live inside `Memo` archives all day and want one installed desktop workspace for both drafting correspondence by voice and reviewing/editing meeting minutes `[Verified: brand guidelines]`. |
| **Differentiators** | 1. **Single Desk for Voice and Formal Archives:** Eliminates switching between desktop dictation and web `Memo` preview, allowing users to dictate directly into `opening_paragraph`, `agenda`, and summary sections of official letters `[Verified: memo-fields.js]`.<br>2. **Institutional Template & Dictionary Synergy:** Campus units share terminology between meeting transcripts and daily dictation (P2 team vocabulary path) `[Inferred]`.<br>3. **Safe Fail-Closed Insertion + Native Offline Drafts:** Same protected delivery engine and local SQLite persistence as Concept 1, embedded beside archived Memos `[Verified: Reference PRD]`. |
| **Brand fit** | "Tutur" conveys formal, structured Indonesian eloquence matching academic and institutional `Kop Surat Resmi` workflows; reuses the full Nome. web workspace card grid (`#F0EEFF`, `#EAF4FE`, `#FEF6EC`, `#F4F4F3`) inside the desktop window `[Verified]`. |
| **Risks and unknowns** | 1. **High scope-creep risk:** Combining full meeting Memo management with P0 system-wide dictation risks diluting focus on sub-second dictation reliability and duplicates the existing live Laravel/Alpine web app `[Inferred]`.<br>2. **Heavier footprint:** A full workspace shell encourages keeping a large window open, contradicting the lightweight menu-bar-first dictation habit (U01) `[Verified: Reference PRD Risk "Recovery and notes may compete with the lightweight dictation workflow"]`.<br>3. **Stronger coupling to external backend:** Harder for new non-institutional users (freelancers, devs) to adopt without an existing Nome. workspace `[Inferred]`. |
| **Evidence level** | Live web workspace schema and risk alignment: `[Verified]`. Institutional demand for unified desktop shell: `[Inferred]`. |

---

### Concept 3: `Nome. Ketik` (Ultra-Lightweight Local-First Utility + Optional Nome. Account Link)

| Field | Detail |
| :--- | :--- |
| **Concept name and surface label** | **`Nome. Ketik`** (running text: *Nome Ketik*; tagline: *Bicara alami, langsung tertetik rapi.*). Zero name conflicts found `[Verified]`. |
| **Relationship to Nome. today** | Standalone minimal dictation utility under the `Nome.` umbrella that works out-of-the-box with a local profile (zero mandatory sign-in to try local/mock or BYO-key mode) and treats `Nome.` account sign-in as an optional connection for managed cloud speech quota, Pro Unlimited billing, and Markdown export/push to `Memo`. |
| **Target user and core job** | Solo developers, bilingual students, and freelancers in Indonesia who want a fast, private Wispr Flow alternative in Slack, VS Code, WhatsApp Web, and AI chats without institutional onboarding friction `[Verified: Reference PRD personas + brand guidelines Group 2]`. |
| **Differentiators** | 1. **Zero-Friction Local-First Onboarding:** Works immediately on first launch with optional local ASR (`whisper.cpp` / `WhisperKit`) or cloud gateway, appealing directly to UU PDP and privacy-sensitive users `[Verified: competitor research on Superwhisper/VoiceInk]`.<br>2. **Developer & Bilingual Speed:** Optimized for mixed Indonesian-English prompts, `camelCase`/`snake_case` dictionary terms, and Clean vs Verbatim switching `[Verified: Reference PRD]`.<br>3. **Bottom-Up Funnel into Nome.:** Introduces solo professionals to the `Nome.` ecosystem with gentle Markdown export into `Nome.` `Memo` and `Rp 49.000/mo` Pro Unlimited upgrade `[Inferred]`. |
| **Brand fit** | Expresses the *Ringkas dan Praktis* ("Tanpa Ribet") pillar strongly through playful, direct naming (`Ketik`) and minimalist soundwave + mascot micro-moments; softer connection to Nome.'s institutional `Ruang Kerja` and `Kop Surat Resmi` heritage `[Inferred]`. |
| **Risks and unknowns** | 1. **Brand dilution:** Weakest structural tie to Nome.'s existing `Memo` and `Ruang Kerja` identity; may feel like a detached side tool `[Inferred]`.<br>2. **Monetization leakage:** If local-only mode runs without an account, converting free users to Nome. Pro Unlimited requires strong cloud code-switching and Memo-bridge value `[Inferred]`.<br>3. **Account-scoped requirement tension:** Reference PRD U28 expects authenticated profile isolation; optional anonymous mode adds an extra profile-migration state when users later sign in `[Verified: Reference PRD U28]`. |
| **Evidence level** | Competitor local-first demand and U28 profile requirements: `[Verified]`. Funnel conversion and brand dilution impact: `[Inferred]`. |

---

## 3. Ranked Recommendation

| Rank | Concept | Strategic Score Summary | Rationale |
| :--- | :--- | :--- | :--- |
| **1 (Recommended)** | **`Nome. Suara`** (Concept 1) | Strongest balance of P0 focus, brand cohesion, and market differentiation | Keeps P0 tightly scoped to reliable, lightweight menu-bar dictation (avoiding Concept 2's meeting-suite scope creep) while building a genuine, high-value bridge to Nome.'s existing `/api/memos`, `Ruang Kerja`, and `Rp 49.000/mo` Pro Unlimited ecosystem (stronger than Concept 3's loose coupling). Reuses Nome.'s exact `Input Suara` vocabulary and recording-orb visual anchor. Supports both authenticated Nome. accounts and a local/demo account mode on the self-hosted server when the live web `/signup` is admin-gated. |
| **2** | **`Nome. Ketik`** (Concept 3) | Best for solo developer/freelancer acquisition | Strong playful name and low-friction privacy story; can be merged with Concept 1 by offering a "Mode Lokal / Coba Cepat" fallback alongside Nome. account sign-in if desired. |
| **3** | **`Nome. Tutur`** (Concept 2) | Best long-term enterprise/campus vision (P2) | Better suited as a P2 evolution once dictation reliability gates pass, rather than bloating P0 with duplicated web meeting views. |

**Recommended Merge Option (Optional):** Adopt **Concept 1 (`Nome. Suara`)** as the primary product architecture and brand surface, while incorporating Concept 3's **optional local/offline fallback path** so development, demos, and privacy-first users work smoothly even without live cloud ASR keys.

---

## 4. Phase 1 Decision Record (Approved by User)

**Chosen Direction (Decision D-007 & D-008, 2026-11-29):**
The user selected a merged open-source direction combining **Concept 1 (`Nome. Suara`)**, **Concept 2's full `Memo` and `Ruang Kerja` UI**, and **Concept 3's zero-account local-first freedom**:
- **Open-source & GitHub-installable:** MIT-licensed desktop application installable directly from GitHub without account registration or payment (`Rp 0`, zero paywalls).
- **Faithful `Nome.` branding:** Retains the exact `Nome.` identity, palette (`#F8F7F3`, `#FF5347`, `#FFFFFF`, `#D9D9D9`, 4 Workspace pastels), `Inter` typography, 10 audio-bot mascots, and `Anda` register.
- **Dual core focus:** Equal emphasis on (1) fast, safe system-wide voice dictation (`Nome. Suara`) and (2) structured local note-taking including the full `Memo`, `Ruang Kerja`, `Action Items`, and optional `Kop Surat Resmi` UI saved completely locally as user-owned Markdown files (indexed by SQLite).
- **Independent product narrative:** All product documentation, UI, Figma presentation, and README describe `Nome.` on its own original merits without referencing competitors as inspiration or source templates.

