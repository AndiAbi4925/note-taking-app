# Figma File Index and Requirement Traceability

- **Primary Figma File URL:** `https://www.figma.com/design/UnF5IeoOowUlXrVBBsOdr3/nome-app`
- **File Key:** `UnF5IeoOowUlXrVBBsOdr3` (per User Checkpoint 1 direction, Decision `D-012`)
- **UI Language & Brand Mark:** Full English across all 12 pages (`D-013`); official user-supplied `.Nome.` sticker logo (`assets/brand/nome-logo.png`, `1024x317` RGBA, `imageHash: bc7c1b6219bb3f2371e2a286b2a1b0e080e3dbf2`) placed in all 3 `Brand/NomeLogo` (`4:28`) variants (`D-014`)
- **Last Updated:** 2026-11-30

---

## 1. Page Directory (12 Pages in Required Order)

| Order | Page Name | Page Node ID | Primary Frame ID(s) | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| 1 | `1. Cover` | `0:1` | `5:321` | Official `.Nome.` logo, surface label (`Nome. Voice & Local Memos`), tagline, open-source MIT / zero-account status, version, date |
| 2 | `2. Research` | `2:2` | `6:21` | Category teardown, competitor matrix, ASR/cleanup stack comparison, audience & privacy insights, OS mechanics with sources |
| 3 | `3. Strategy` | `2:3` | `8:21` | Vision, independent open-source positioning, 3 `Nome.` personas, JTBD, quality metrics, P0/P1/P2 scope |
| 4 | `4. Brand` | `2:4` | `4:59` (Assets: `4:28` LogoSet, `4:8`, `4:13`, `4:18`, `4:22`, `4:27`) | Faithful `Nome.` identity (Light/Coral/Dark official logo rules `D-014`, 5 official SVG mascots, Full English voice `D-013`, core vocabulary, 4 Workspace pastels) + separated `EXTENSION` section |
| 5 | `5. User Flow` | `2:5` | `9:24` | Connected flow diagram frames `UF-01` to `UF-06` covering all 24 Phase 2 macOS and Windows flows |
| 6 | `6. Foundations` | `2:6` | `3:100` | Figma Variables (`Primitives`, `Color` Light/Dark, `Spacing`, `Radius`, `Motion` Default/Reduced), 10 Text Styles, 3 Effect Styles, WCAG 2.2 AA contrast specimens |
| 7 | `7. Components` | `2:7` | `5:5`..`5:274` | 16 Auto Layout & Variant components bound to variables (Button, Input, Toggle, StatusPill, ShortcutRecorder, DevicePickerWithMeter, 8-state RecordingOverlayHUD, ResultRecoveryCard, Toast, Modal, MenuBarPopover, SystemTrayMenu, MeetingMetadataCard, HistoryListRow, MemoEditorBar, EmptyErrorState) |
| 8 | `8. Wireframe` | `2:8` | `10:21` (`10:26`..`10:235`) | Complete low-fidelity inventory covering all 18 screens `S-01` to `S-18` |
| 9 | `9. Prototype` | `2:9` | macOS `11:21`..`11:211`; Windows `11:246`..`11:351` | Clickable desktop prototypes for macOS (6 frames) and Windows (4 frames) with 22 wired `ON_CLICK` reactions and 2 flow starting points |
| 10 | `10. Final` | `2:10` | `12:21`, `12:134`, `12:205`, `12:293`, `12:405`, `34:228` | 6 polished high-fidelity `1440x900` macOS and Windows screens separated strictly from Prototype (including dedicated `S-13` Personal Dictionary CRUD/duplicate guard & `S-17` Scoped Delete Confirmation Modal) |
| 11 | `11. Usability and Audit` | `2:11` | `13:21` | Nielsen heuristics, WCAG 2.2 AA contrast & target size, keyboard/focus order, VoiceOver/Narrator, reduced motion, PRD state coverage, brand audit, and 5-task Expert Walkthrough (`AUD-01`..`AUD-06`) |
| 12 | `12. Pitch Deck` | `2:12` | `14:21`..`14:519` (14 frames) | 14 vertical-column 16:9 (`1920x1080`) slides stacked in one column (`x=0`, `y=0..15080`) in Full English with the official `.Nome.` logo |

---

## 2. Frame-to-PRD Requirement Mapping

| PRD Requirement(s) | Screen Code(s) | Wireframe Node ID | Prototype Node ID(s) | Final Hi-Fi Node ID(s) | Component Node ID(s) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `U01` Menu bar & system tray | `S-04`, `S-05`, `S-08` | `10:63`, `10:75`, `10:112` | `11:21`, `11:246` | `12:21`, `12:293`, `12:405` | `5:202`, `5:228` |
| `U02`, `N07` Zero-account onboarding & permissions | `S-01`, `S-02`, `S-03` | `10:26`, `10:38`, `10:50` | `11:21` | `12:293` | `5:274` (`PermissionDenied`) |
| `U03` Mic picker, RMS level & disconnect | `S-02`, `S-14`, `S-06` | `10:38`, `10:186`, `10:87` | `11:211` | `12:205`, `12:293` | `5:63`, `5:78` |
| `U04`-`U08` PTT, Hands-Free, single session, Esc, 5m cap | `S-03`, `S-06`, `S-14` | `10:50`, `10:87`, `10:186` | `11:89`, `11:293` | `12:205`, `12:293` | `5:52`, `5:78` (8 states) |
| `U09`, `U26`, `N08`, `N10` Pluggable engine, offline & soft budget | `S-06`, `S-15` | `10:87`, `10:198` | `11:211` | `12:205` | `5:78`, `5:274` (`OfflineCloud`) |
| `U10`, `U11` Multilingual & Clean vs Verbatim | `S-04`, `S-07`, `S-14` | `10:63`, `10:100`, `10:186` | `11:89`, `11:140` | `12:21`, `12:205`, `12:293` | `5:41`, `5:141` |
| `U12`-`U17` Fact guard, safe insert, focus lock, Secure/UIPI, retry | `S-06`, `S-07`, `S-18` | `10:87`, `10:100`, `10:235` | `11:116`, `11:140`, `11:317` | `12:293`, `12:405` | `5:78`, `5:141` |
| `U18` Personal Dictionary CRUD & duplicate guard | `S-13` | `10:174` | `11:211` | `34:228`, `12:205` | `5:18`, `5:5` |
| `U19` Local Dictation History | `S-12` | `10:161` | `11:116` | `12:205` | `5:255`, `5:274` (`EmptyHistory`) |
| `U20`, `N01`-`N06` Workspaces, Memos, Action Items, Official Letterhead, local `.md` | `S-08`, `S-09`, `S-10`, `S-11`, `S-17` | `10:112`, `10:124`, `10:137`, `10:149`, `10:223` | `11:178`, `11:351` | `12:21`, `12:134`, `12:405`, `34:228` | `5:244`, `5:264`, `5:32`, `5:194` |
| `U21`-`U24`, `U27`, `U28` Scoped export/delete, RAM-only audio, privacy, local profiles | `S-15`, `S-16`, `S-17` | `10:198`, `10:211`, `10:223` | `11:211` | `12:205`, `34:228` | `5:194`, `5:187` |
| `U25`, `N09` Accessibility WCAG 2.2 AA, VoiceOver/Narrator, `Nome.` brand & Full English | All (`S-01`..`S-18`) | All | All | All (`12:21`..`34:228`) | Page 4 (`4:59`), Page 6 (`3:100`), Page 11 (`13:21`) |
| `U32` Windows native tray, `Ctrl+Win`, UIPI recovery | `S-05`, `S-18` | `10:75`, `10:235` | `11:246`..`11:351` | `12:405` | `5:228`, `5:141` |
