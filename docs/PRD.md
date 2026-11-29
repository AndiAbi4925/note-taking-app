# Product Requirements Document (PRD): Nome. Desktop (Nome. Suara & Memo Lokal)

**Versi:** 1.1 (Updated for D-013 Full English UI & D-014 Official Logo)  
**Tanggal:** 2026-11-30  
**Status:** Approved for QA Round 1 (Phase 4) and P0 Implementation (Phase 6)  
**Lisensi & Model Distribusi:** Open Source (MIT License), Free (`$0`), Zero Mandatory Account, Installable Directly from GitHub  
**Merek & Bahasa UI:** `Nome.` brand mark (`assets/brand/nome-logo.png`, D-014); `Nome` in running prose; **Full English UI copy across all desktop screens and Figma deliverables (D-013)** while retaining full multilingual speech transcription (English, Indonesian, and mixed-language Auto mode).

---

## 1. Masalah, Audiens, Jobs to Be Done, Metrik Keberhasilan, dan Non-Goals

### 1.1 Masalah yang Diselesaikan
Pengguna bilingual di Indonesia (dosen, sekretariat kampus, tim produk, developer, peneliti, dan pekerja lepas) menghabiskan banyak waktu mengetik berulang kali di dua konteks yang terpisah:
1. **Penulisan cepat lintas aplikasi:** Menulis pesan WhatsApp Web, Slack, email, komentar dokumen, hingga prompt AI dalam campuran bahasa Indonesia dan Inggris sering terhambat karena mengetik lebih lambat daripada berbicara, sementara alat dikte bawaan OS gagal merapikan pengisian jeda, salah menangkap istilah teknis atau nama lokal, dan berisiko menempelkan teks ke jendela yang salah.
2. **Pencatatan dan pengarsipan Memo terstruktur:** Ide lisan, catatan rapat, daftar tindak lanjut (`Action Items`), dan draf surat resmi (`Kop Surat Resmi`) sering tercecer di catatan sementara atau terkunci di layanan cloud berbayar yang memerlukan akun dan melanggar preferensi privasi data lokal (termasuk kepatuhan prinsip UU PDP).

**Solusi `Nome.` Desktop (`Nome. Suara` + `Memo` Lokal):**
Aplikasi desktop sumber terbuka dan gratis tanpa akun wajib yang menggabungkan dua pilar utama dalam satu antarmuka merek `Nome.`:
- **`Nome. Suara` (Dikte Suara Lintas Aplikasi):** Dikte cepat berbasis pintasan global dengan mode `Rapikan` (Clean) dan `Apa Adanya` (Verbatim), dukungan Indonesia-Inggris bilingual, verifikasi fokus fail-closed, kartu pemulihan privat, dan `Kamus Pribadi`.
- **`Ruang Kerja` & `Memo` Lokal:** Antarmuka pencatatan terstruktur khas `Nome.` (folder `Ruang Kerja`, kartu metadata `MMO-2026-001`, daftar `Action Items`, serta bidang opsional `Kop Surat Resmi`) yang **disimpan sepenuhnya secara lokal sebagai berkas Markdown (`.md`) milik pengguna** di komputer Anda, terindeks otomatis untuk pencarian instan dan ekspor tanpa hambatan.

### 1.2 Audiens Target
1. **Lingkungan Akademis dan Institusi:** Dosen, tim penjaminan mutu, sekretariat, dan unit kampus yang menyusun memo koordinasi, laporan evaluasi, dan surat resmi berformat `Kop Surat Resmi` dalam lingkungan yang mengutamakan kepemilikan data lokal.
2. **Tim Produk, Organisasi, Developer, dan Profesional:** Product lead, researcher, engineer, pengelola komunitas, dan freelancer yang menulis campuran bahasa Indonesia-Inggris di chat, dokumen, IDE, dan alat AI setiap hari.

### 1.3 Jobs to Be Done (JTBD)

| Persona | Job to Be Done | Ukuran Keberhasilan Nyata |
| :--- | :--- | :--- |
| Dosen / Staf Sekretariat | "Saat saya perlu menyusun tindak lanjut rapat atau paragraf pembuka surat resmi, saya ingin berbicara alami lalu menyimpannya langsung sebagai Memo terstruktur di berkas lokal komputer saya." | Mendikte pesan atau draf, memverifikasi angka/tanggal tetap utuh, lalu menyimpannya dengan satu klik ke `Memo` dalam folder `Ruang Kerja` sebagai file `.md` lokal. |
| Developer / Tim Produk | "Saat saya lebih cepat menjelaskan tugas secara lisan daripada mengetik, saya ingin teks rapi langsung masuk ke editor atau prompt AI tanpa merusak istilah teknis dan tanpa salah tempel ke aplikasi lain." | Menahan pintasan di Slack, browser, atau VS Code; istilah `camelCase`/nama tim terjaga; bila pindah jendela saat pemrosesan, teks aman di Kartu Hasil tanpa menyentuh aplikasi lain. |
| Peneliti / Pekerja Lepas | "Saat ide muncul di luar dokumen atau saat koneksi internet terputus, saya ingin mencatat dan mengelola arsip Memo secara offline di berkas yang saya kuasai sepenuhnya." | Membuka `Catatan` / `Memo` lokal secara offline, mengedit atau mendikte dengan mesin lokal, dan mengakses file `.md` langsung di folder `~/Documents/Nome/`. |
| Pengguna dengan Koneksi / Mikrofon Tidak Stabil | "Saat mikrofon tercabut atau layanan terputus di tengah dikte, saya ingin melihat penyebab yang jelas dan opsi pemulihan yang aman tanpa kehilangan ucapan saya." | Melihat status jelas, menyalin hasil atau mencoba ulang secara idempoten dalam jendela pemulihan RAM 2 menit tanpa duplikasi. |

### 1.4 Metrik Keberhasilan (Diukur Secara Lokal, Tanpa Pelacakan Pihak Ketiga)
- **Keandalan Penulisan:** >= 98% keberhasilan penyisipan pada matriks editor yang didukung; **0 kasus** penyisipan ke jendela salah atau penyisipan ganda pada 500 pengujian pengalihan fokus dan replay.
- **Keamanan Fakta Kritis:** **0 kasus** perubahan diam-diam pada nominal uang, tanggal, nama entitas, URL, atau negasi (`tidak`, `bukan`, `jangan`) yang lolos penyisipan otomatis.
- **Kecepatan Respons:** Onset indikator rekam P95 <= 250 ms; waktu berhenti hingga teks siap P50 <= 750 ms dan P95 <= 2,0 dtk pada mesin lokal/jaringan sehat.
- **Kualitas Penggunaan Berulang (Pengujian Kohort Sukarela):** >= 60% instalasi menyelesaikan dikte pertama atau penyimpanan Memo pertama dalam 24 jam; >= 40% menyelesaikan >= 5 dikte atau pembaruan Memo di 2 hari berbeda pada minggu kedua.

### 1.5 Non-Goals (Di Luar Cakupan P0)
- Tidak memerlukan pembuatan akun, login wajib, pembayaran, atau langganan berbayar (`D-007`).
- Tidak mengunggah audio atau isi Memo/Catatan ke server terpusat secara bawaan.
- Tidak menyertakan perekaman audio sistem multi-pembicara (rapat Zoom/Meet) atau diarisasi rapat penuh di P0 (tetap di P2 agar P0 fokus pada dikte + Memo lokal).
- Tidak menyertakan aplikasi seluler iOS/Android di P0 (direncanakan di P2).
- Tidak melakukan eksekusi perintah otomatis sistem atau menekan tombol `Enter`/kirim secara otomatis.

---

## 2. Cakupan Rilis Berdasarkan Tahap (P0, P1, P2)

| Tahap | Cakupan Fitur | Gerbang Kesiapan (Readiness Gate) |
| :--- | :--- | :--- |
| **P0 (Rilis Sumber Terbuka Pertama - Diimplementasikan Penuh di Fase 6)** | Aplikasi desktop macOS (utama, Apple Silicon/arm64) dan paket lintas platform Windows (x64 + modul helper/feasibility U32): menu bar / system tray, dikte push-to-talk dan hands-free, kontrol mikrofon + meter level langsung, alur izin OS, mode Bahasa Indonesia / Inggris / Bilingual, `Rapikan` (Clean) & `Apa Adanya` (Verbatim), gerbang integritas fakta kritis, penyisipan aman dengan revalidasi fokus & fail-closed, Kartu Hasil pemulihan, `Kamus Pribadi`, `Riwayat` lokal, **UI `Ruang Kerja` & `Memo` lengkap (metadata rapat, `Action Items`, `Kop Surat Resmi` opsional) tersimpan sepenuhnya sebagai file `.md` lokal pengguna**, ekspor Markdown/HTML, mesin suara pluggable (adapter Groq/Deepgram/OpenAI/Whisper HTTP lokal + mesin lokal/mock tanpa API key), zero-account & zero-paywall, privasi ketat (audio RAM-only 2 menit, nol telemetri isi teks), dan aksesibilitas penuh. | Pengujian unit/integrasi hijau, suite regresi fokus & privasi 0 kegagalan, korpus bilingual & fakta kritis lolos, verifikasi artefak instalasi macOS (dan paket/feasibility Windows), serta audit QA Ronde 2. |
| **P1 (Stabilitas Lanjutan & Produktivitas)** | Cuplikan suara statis (`Snippets`, U29), penulisan ulang teks terpilih dengan pratinjau konfirmasi eksplisit (U30), preferensi gaya per kategori aplikasi, sinkronisasi terenkripsi opsional berbasis Git/WebDAV atau akun Nome opsional (U31), penguatan installer Windows bertanda tangan penuh setelah pengujian VM Windows (U32). | Seluruh gerbang kualitas P0 tercapai, kebijakan resolusi konflik file `.md` teruji, dan matriks aplikasi target Windows terverifikasi. |
| **P2 (Ekspansi Platform & Kolaborasi)** | Prototipe seluler iOS/Android (U33), bundel model ASR on-device WhisperKit/whisper.cpp terintegrasi otomatis & perekaman rapat multi-pembicara terpisah dengan persetujuan peserta (U34), kamus tim & tata kelola organisasi opsional (U35). | Uji kelayakan teknis independen, tinjauan energi/ukuran model lokal, serta tinjauan siklus data dan persetujuan rapat. |

---

## 3. Daftar Kebutuhan Fungsional Lengkap (`U01`-`U35`, `N01`-`N10`)

Catatan adaptasi Keputusan `D-007` (Open-Source, Gratis, Tanpa Akun): ID kebutuhan `U01`-`U35` dipertahankan untuk ketertelusuran penuh. `U09`, `U26`, dan `U28` diadaptasi dari skema akun/kuota berbayar menjadi kesiapan mesin/anggaran opsional BYO-key dan profil lokal bebas akun.

### 3.1 Pengaturan Awal dan Pengambilan Suara (`U01`-`U09`)

| ID | Kebutuhan | Kriteria Penerimaan (Acceptance Criterion) | Prioritas | Platform | Ukuran |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `U01` | Sediakan entri menu bar (macOS) dan system tray (Windows) untuk status dikte, Mulai/Berhenti, Jeda pintasan, Buka `Nome.`, Memo Baru, dan Pengaturan. | Menutup jendela utama tetap menjaga menu bar/tray berfungsi tanpa memaksa jendela muncul ke depan. Opsi `Jalankan saat masuk sistem` dikendalikan pengguna. | P0 | Both | S |
| `U02` | Jelaskan batas pemrosesan (lokal vs penyedia API pilihan Anda) dan minta izin Mikrofon serta Aksesibilitas tepat pada langkah terkait, dilengkapi bidang latihan lokal. | Pada profil baru, menolak izin menampilkan dampak dan tombol menuju Pengaturan Sistem. Kembali dari pengaturan menyegarkan status otomatis. Uji mikrofon lokal berhasil sebelum Aksesibilitas aktif. | P0 | Both | M |
| `U03` | Izinkan pemilihan perangkat mikrofon bawaan sistem atau perangkat eksplisit dengan indikator level suara langsung saat pengujian. | Mencabut mikrofon aktif menampilkan status pemulihan yang jelas dan mempertahankan bagian audio valid di RAM untuk ditinjau. Aplikasi tidak berpindah mikrofon diam-diam saat merekam. | P0 | Both | S |
| `U04` | Sediakan pintasan tekan-dan-tahan (push-to-talk) yang dapat dikonfigurasi (bawaan `Fn` / `Ctrl+Option` di macOS; `Ctrl+Win` di Windows) beserta deteksi bentrok. | Menahan memulai satu sesi terlihat, melepas menyelesaikan sesi. Key repeat hanya menghasilkan satu sesi. Pintasan yang bentrok ditolak dan menjaga pintasan sebelumnya tetap aktif. | P0 | Both | M |
| `U05` | Sediakan mode bebas-tangan (hands-free) Mulai/Berhenti (`Fn+Space` / `Ctrl+Option+Space` di macOS; `Ctrl+Win+Space` di Windows) serta tombol visual alternatif. | Dua aktivasi sengaja menghasilkan satu rekaman utuh. Ketukan ganda < 250 ms di-debounce. Mengklik tombol rekam tidak mencuri fokus dari kolom target eksternal. | P0 | Both | S |
| `U06` | Batasi maksimal satu perekaman atau penyisipan otomatis aktif per klien pada satu waktu. | Memicu sesi baru saat sesi sebelumnya sedang memproses menampilkan status `Memproses` dan opsi `Batal`. Callback terlambat dari sesi batal/usang diabaikan total. | P0 | Both | S |
| `U07` | Tampilkan status mendengarkan, mikrofon sunyi/bisu, memproses, dan pembatalan pada permukaan status yang aksesibel lewat keyboard dan pembaca layar. | Setiap transisi status memiliki label teks, ikon, dan pengumuman `aria-live`/VoiceOver/Narrator. Menekan `Esc` menghentikan rekam, membersihkan buffer sesuai kebijakan, dan mencegah penyisipan. Bunyi opsional. | P0 | Both | S |
| `U08` | Tampilkan peringatan batas durasi sesi dan hentikan otomatis pada batas aman. | Menampilkan sisa waktu mulai menit 4:30 dan berhenti otomatis di 5:00. Hasil utuh atau parsial (berlabel `Parsial`) tersedia untuk ditinjau. Event sesi yang sama tidak memicu dua kali penyelesaian. | P0 | Both | S |
| `U09` | *(Adaptasi D-007)* Periksa kesiapan mesin suara (koneksi internet untuk BYO cloud API, validitas kunci API jika mode cloud aktif, kebijakan privasi, dan batas anggaran sukarela pengguna) sebelum memulai rekam. | Jika mode cloud dipilih saat offline atau kunci API tidak valid atau batas anggaran sukarela tercapai, tampilkan alasan jelas dan mikrofon tetap tertutup (dengan tombol cepat beralih ke mode lokal/offline). Editor `Memo` dan `Catatan` lokal tetap berjalan penuh saat offline. | P0 | Both | S |

### 3.2 Interpretasi Bahasa, Keamanan Fakta, dan Penyisipan (`U10`-`U17`)

| ID | Kebutuhan | Kriteria Penerimaan (Acceptance Criterion) | Prioritas | Platform | Ukuran |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `U10` | Sediakan pilihan bahasa `Indonesia`, `Inggris`, dan `Bilingual (ID + EN)` dengan preferensi bahasa utama. | Pada fixture uji bilingual, aplikasi mempertahankan bahasa ucapan dan token campur bahasa. Perubahan bahasa di tengah sesi berlaku pada sesi berikutnya. | P0 | Both | S |
| `U11` | Sediakan mode keluaran `Rapikan` (Clean) dan `Apa Adanya` (Verbatim). | Fixture audio/transkrip yang sama menghasilkan keluaran berbeda antara `Rapikan` (menghapus pengisi seperti "eh", "anu", frasa batal, dan merapikan tanda baca sambil menjaga makna) dan `Apa Adanya` (tanda baca dasar, mempertahankan pengisi dan koreksi lisan). | P0 | Both | M |
| `U12` | Deteksi risiko integritas fakta kritis sebelum penyisipan otomatis. | Jika proses `Rapikan` menghapus atau mengubah nominal uang (`Rp`, angka), tanggal/jam, nama entitas, URL, negasi (`tidak`, `bukan`, `jangan`), atau syarat (`jika`, `kalau`, `if`), blokir penyisipan otomatis dan tampilkan Kartu Hasil dengan pilihan kandidat `Apa Adanya` vs `Rapikan`. Hasil kosong/parsial/kepercayaan rendah tidak pernah disisipkan otomatis. | P0 | Both | M |
| `U13` | Sisipkan teks polos terverifikasi ke kolom fokus yang didukung tanpa mengirim atau menekan `Enter`. | Di setiap editor didukung, teks muncul tepat satu kali di posisi kursor/seleksi dengan teks sekitar tetap utuh. Tombol `Enter`/submit tidak pernah disintesis. | P0 | Both | M |
| `U14` | Ikat setiap sesi pada aplikasi, jendela, dan kolom awal, lalu validasi ulang fokus dan seleksi tepat sebelum penyisipan. | Fokus Aplikasi A, dikte, lalu pindah ke Aplikasi B sebelum melepas atau saat memproses: Aplikasi A dan B tidak berubah, dan teks diarahkan ke Kartu Hasil privat untuk disalin atau disimpan eksplisit. | P0 | Both | M |
| `U15` | Blokir perekaman atau penyisipan otomatis pada kolom aman (sandi / `IsSecureEventInputEnabled`), jendela terangkat Windows (UIPI), aplikasi sensitif terdaftar, serta terminal/shell. | Kolom sandi dan Secure Input menolak penyisipan otomatis. Editor tak terverifikasi, terminal (`Terminal`, `iTerm2`, `Warp`, `PowerShell`, `cmd`), atau jendela elevated Windows dialihkan aman ke Kartu Hasil privat. | P0 | Both | M |
| `U16` | Pertahankan hasil siap salin saat penyisipan gagal dan sediakan coba ulang terbatas sesuai pengaturan. | Memulai tanpa kolom teks masuk ke mode Kartu Hasil langsung. Hasil valid tetap bisa disalin atau disimpan ke `Memo`. Jika audio valid masih berada di RAM tanpa hasil, `Coba Ulang` memakai `sessionId` yang sama dan menampilkan pratinjau. | P0 | Both | S |
| `U17` | Pastikan penyisipan klien dan penyelesaian/coba-ulang server bersifat idempoten. | Simulasi frame akhir ganda, putus-sambung jaringan, perubahan fokus, dan status paste ambigu hanya memicu paling banyak satu percobaan penyisipan otomatis. Status paste ambigu memberi instruksi periksa kolom. | P0 | Both | M |

### 3.3 Alat Pribadi, Privasi, Aksesibilitas, dan Siklus Aplikasi (`U18`-`U28`)

| ID | Kebutuhan | Kriteria Penerimaan (Acceptance Criterion) | Prioritas | Platform | Ukuran |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `U18` | Sediakan `Kamus Pribadi` (tambah, ubah, cari, hapus) untuk membantu pengenalan nama, istilah kampus, dan kode teknis. | Duplikat (tidak peka huruf besar/kecil dan spasi berlebih) ditolak. Istilah yang dihapus tidak lagi dikirim ke sesi berikutnya. Pengujian mengukur recall entitas vs substitusi palsu. | P0 | Both | S |
| `U19` | Sediakan `Riwayat` teks lokal yang dapat dicari, dikelompokkan per tanggal dan status (opsional, dapat dimatikan). | Mendukung `Salin`, `Simpan ke Memo`, dan `Hapus`. Mematikan `Riwayat` mencegah penyimpanan teks dikte baru. Menghapus item langsung menghilangkannya dari pencarian dan ekspor. | P0 | Both | S |
| `U20` | Sediakan editor `Catatan` lokal dengan judul, isi, simpan otomatis, pencarian, dan ekspor Markdown; perubahan dikte menjadi catatan membutuhkan aksi eksplisit. | Catatan bertahan setelah aplikasi dimulai ulang dan dapat diedit saat offline. Menutup draf kosong tidak membuat berkas. Kegagalan simpan otomatis mempertahankan isi di layar dan menawarkan coba ulang. | P0 | Both | M |
| `U21` | Sediakan ekspor dan penghapusan data yang jelas ruang lingkupnya. | Ekspor `Riwayat`, `Catatan`/`Memo`, atau `Kamus Pribadi` cocok persis dengan cakupan terpilih. Penghapusan membersihkan file/baris SQLite dan indeks pencarian segera tanpa sisa. | P0 | Both | S |
| `U22` | Jangan menyimpan berkas audio dikte secara permanen secara bawaan; batasi audio pemulihan hanya di RAM maksimal 2 menit. | Sesi selesai, batal, atau kedaluwarsa meninggalkan 0 berkas audio di disk. Audio di RAM untuk sesi terputus dibersihkan otomatis setelah retry, buang, tutup aplikasi, atau lewat 120 detik. | P0 | Both | S |
| `U23` | Pastikan log operasional dan diagnostik lokal bebas dari isi ucapan, isi Memo, path berkas sensitif, atau isi clipboard (telemetri jarak jauh mati secara bawaan). | Pengujian injeksi frasa kanari unik tidak menemukan satu pun kemunculan di log, diagnostik, atau file crash. Ekspor paket dukungan hanya menampilkan metrik waktu dan kode galat setelah pratinjau pengguna. | P0 | Both | S |
| `U24` | Minimalkan metadata target yang dibaca atau dikirim ke penyedia suara eksternal. | Judul jendela, clipboard, tangkapan layar, dan teks di sekitar kursor tidak dikirim dalam payload permintaan suara. Hanya daftar `Kamus Pribadi` pilihan pengguna (dalam batas ukuran) yang boleh disertakan bila diaktifkan. | P0 | Both | S |
| `U25` | Dukung navigasi keyboard penuh, pembaca layar (VoiceOver / Narrator), `prefers-reduced-motion`, dan indikator status kontras WCAG 2.2 AA. | Seluruh alur (onboarding, latihan dikte, batal, pemulihan, membuat dan mengekspor Memo) dapat diselesaikan hanya dengan keyboard. Tidak ada status yang hanya bergantung pada warna, animasi, atau suara. | P0 | Both | M |
| `U26` | *(Adaptasi D-007)* Sediakan pencatatan durasi pemakaian lokal yang transparan dan batas anggaran sukarela opsional (tanpa paywall atau pembatasan berbayar). | Aplikasi gratis penuh (`Rp 0`). Pencatat sesi lokal menghitung durasi dan jumlah kata per sesi secara idempoten (coba ulang tidak dihitung ganda). Pengguna dengan BYO API key dapat memasang batas menit harian/mingguan sukarela agar biaya API mereka terkendali. | P0 | Both | S |
| `U27` | Sediakan mekanisme migrasi skema SQLite dan format frontmatter `.md` berversi, informasi versi build di halaman Tentang, serta alur pemeriksaan pembaruan GitHub Releases. | Memperbarui profil versi sebelumnya menjaga `Riwayat`, `Memo`, `Catatan`, dan preferensi tetap utuh. Kegagalan di tengah migrasi melakukan rollback aman. Nomor build/commit tampil di `Tentang` dan diagnostik. | P0 | Both | S |
| `U28` | *(Adaptasi D-007)* Gunakan profil lokal tanpa kewajiban login; simpan kunci BYO API secara terlindungi di penyimpanan kredensial OS (macOS Keychain / Windows Credential Manager via Electron `safeStorage`). | Pengguna langsung memakai aplikasi tanpa akun. Jika memiliki beberapa profil lokal (mis. `Pribadi` dan `Kampus`), data `Memo`, `Riwayat`, `Kamus`, dan kunci API terisolasi ketat per profil. Menghapus kunci API langsung mencabut akses penyedia cloud. | P0 | Both | S |

### 3.4 Kebutuhan Integrasi Merek `Nome.`, Memo Lokal, dan Sumber Terbuka (`N01`-`N10`)

| ID | Kebutuhan | Kriteria Penerimaan (Acceptance Criterion) | Prioritas | Platform | Ukuran |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `N01` | Provide a `Workspaces` view with 4 starter `Nome.` pastel folders (`Weekly Team Sync` `#F0EEFF`, `Product Plans & Design` `#EAF4FE`, `Reviews & Reports` `#FEF6EC`, `Idea Exploration` `#F4F4F3`) plus custom folder creation (`D-013`). | Each Workspace maps directly to a subdirectory (`weekly-team-sync`, `product-plans-design`, `reviews-reports`, `idea-exploration`, or custom slug) under the local user folder, displays Memo count and last updated time, and filters the Memo list. | P0 | Both | S |
| `N02` | Provide a `Memos` list view with authentic `Nome.` metadata cards (monospace ID `MMO-2026-001` / `MTG-2026-003`, local date & time, `Draft` / `Completed` status pill, ExtraBold title, host/location/attendee summary), status filter, search, and list/grid toggle (`D-013`). | Memo cards display metadata synchronized directly with local `.md` files, open the structured editor on click, and filter results instantaneously via FTS5. | P0 | Both | M |
| `N03` | Sediakan editor `Memo` terstruktur dengan kemampuan dikte langsung ke kursor, metadata rapat (judul, tanggal, jam mulai/selesai, lokasi, pimpinan, notulis, agenda, daftar peserta), ringkasan isi, dan daftar `Action Items / Pembagian Tugas` (tugas, penanggung jawab, tenggat, status selesai). | Pengguna dapat mengetik atau menekan tombol `Dikte ke Memo` untuk menambahkan teks terformat langsung ke isi Memo atau agenda, lalu menyimpan perubahan ke disk secara atomik. | P0 | Both | M |
| `N04` | Sediakan bagian opsional `Kop Surat Resmi` di editor `Memo` (nomor surat, perihal, tanggal surat, penerima, paragraf pembuka, nama penanda tangan, jabatan, pangkat/golongan) sesuai skema `memo-fields.js`, plus pratinjau cetak & ekspor Markdown/HTML. | Mengaktifkan toggle `Sertakan Kop Surat Resmi` memvalidasi format tanggal (`YYYY-MM-DD`), menyimpan seluruh bidang di YAML frontmatter `.md`, dan mengekspor dokumen berformat rapi. | P0 | Both | M |
| `N05` | Simpan setiap `Memo` dan `Catatan` sepenuhnya secara lokal sebagai berkas Markdown (`.md`) manusiawi dengan YAML frontmatter di direktori milik pengguna (bawaan `~/Documents/Nome/` atau folder pilihan Anda), dengan indeks SQLite FTS5 untuk pencarian cepat. | Membuat atau menyunting Memo langsung menulis berkas `<folder>/<workspace>/<doc_id>-<slug>.md` secara atomik (write-temp-then-rename). Membuka folder pengguna memperlihatkan berkas `.md` yang dapat dibaca editor teks lain dan bertahan setelah aplikasi ditutup atau diinstal ulang. | P0 | Both | M |
| `N06` | Sediakan aksi satu klik **`Simpan ke Memo`** dari Kartu Hasil dikte, baris `Riwayat`, maupun draf `Catatan` cepat, dengan pemilihan `Ruang Kerja` tujuan. | Mengklik `Simpan ke Memo` membuat berkas `.md` Memo baru ber-ID `MMO-YYYY-NNN` di folder `Ruang Kerja` terpilih dan membuka pratinjaunya bila diminta. | P0 | Both | S |
| `N07` | Pastikan pengalaman sumber terbuka nol-akun dan nol-biaya: lisensi MIT, zero paywall, zero mandatory login, serta dokumentasi instalasi dan build yang dapat direproduksi dari GitHub. | Pengguna baru yang mengkloning atau mengunduh rilis dari GitHub dapat memasang, menjalankan, mendikte, dan membuat Memo lokal tanpa membuat akun atau memasukkan kartu pembayaran. | P0 | Both | S |
| `N08` | Sediakan antarmuka mesin suara pluggable: mode `Lokal / Demo Tanpa Kunci` (aktif langsung agar bebas hambatan dan offline) plus konfigurasi opsional kunci API pribadi (Groq Whisper, Deepgram Nova-3, OpenAI, atau endpoint Whisper HTTP lokal seperti `whisper.cpp server`). | Pengguna dapat memilih mesin suara di Pengaturan, menguji koneksi/latensi, dan mengganti penyedia tanpa mengubah kode. Kunci API tersimpan terenkripsi dan tidak pernah masuk ke file konfigurasi teks biasa atau repositori. | P0 | Both | M |
| `N09` | Terapkan seluruh token visual, tipografi, maskot, kosakata, dan sapaan `Anda` merek `Nome.` secara konsisten di seluruh layar desktop (termasuk token ekstensi WCAG 2.2 AA). | Tidak ada penyimpangan warna inti (`#F8F7F3`, `#FF5347`, `#FFFFFF`, `#D9D9D9`), tidak ada pencampuran `kamu`/`-mu` vs `Anda`, dan seluruh kontras teks memenuhi WCAG 2.2 AA. | P0 | Both | S |
| `N10` | Bundel layanan gateway lokal (`server/` pada `127.0.0.1`) untuk memproses sesi dikte, pipeline pembersihan + gerbang fakta kritis, pencatatan durasi idempoten, serta operasi berkas Memo tervalidasi tanpa server jarak jauh. | Server loopback dimulai otomatis bersama aplikasi desktop (dan dapat dijalankan mandiri untuk pengujian/pengembangan), mengikat hanya ke `127.0.0.1` dengan token sesi acak per peluncuran. | P0 | Both | M |

### 3.5 Kebutuhan Tahap Lanjutan (`U29`-`U35`)

| ID | Tahap | Ringkasan Kebutuhan dan Uji Keputusan | Platform | Ukuran |
| :--- | :--- | :--- | :--- | :--- |
| `U29` | P1 | Cuplikan suara statis (`Snippets`): ekspansi frasa ternormalisasi pada batas token tervalidasi dengan pratinjau eksplisit. | Both | M |
| `U30` | P1 | Penulisan ulang teks terpilih: pintasan terpisah, perbandingan teks asli vs usulan, konfirmasi wajib, dan fallback salin bila seleksi berubah. | Both | M |
| `U31` | P1 | Sinkronisasi opsional terenkripsi (mis. sinkronisasi folder Git/iCloud/WebDAV atau akun Nome opsional) dengan versi per dokumen dan penanganan konflik. | Both | M |
| `U32` | P1 (Feasibility & Bridge di P0) | Uji kelayakan & implementasi penuh Windows (`RegisterHotKey`, UI Automation, `SendInput`, deteksi batas UIPI pada jendela elevated). Di P0, Electron app + modul helper Windows + skrip build disiapkan penuh; verifikasi runtime langsung di Windows dijadwalkan pada mesin Windows. | Windows | M |
| `U33` | P2 | Kelayakan seluler (iOS/Android) untuk dikte dan sinkronisasi Memo lokal. | iOS / Android | M |
| `U34` | P2 | Bundel model ASR on-device bawaan (`WhisperKit` / `whisper.cpp`) dan perekaman rapat multi-pembicara (`Diarisasi`) dengan alur persetujuan peserta terpisah. | Both | M |
| `U35` | P2 | Kamus tim dan kebijakan organisasi opsional bagi institusi yang ingin mengelola kosakata bersama. | Both | M |

---

## 4. Integrasi `Nome.` dan Kepemilikan Data Lokal

1. **Tanpa Akun Wajib & Tanpa Biaya (`Rp 0` / MIT):** Tidak ada layar login yang menghalangi penggunaan. Pengguna langsung berada di profil lokal (`Profil Utama`) saat pemasangan pertama. Pilihan menghubungkan server `Nome.` eksternal (`/api/auth/login`, `/api/memos`) dapat ditambahkan secara sukarela di masa depan (P1) tanpa pernah menggantikan penyimpanan lokal.
2. **Alur Terpadu Dikte -> Catatan -> Memo -> Ruang Kerja:**
   - Hasil dikte yang berhasil disisipkan ke aplikasi luar tercatat (jika `Riwayat` aktif) dan dapat diangkat menjadi `Memo` kapan saja.
   - Hasil dikte pada Kartu Pemulihan memiliki tombol langsung: `Salin`, `Simpan ke Catatan`, dan `Simpan ke Memo`.
   - Di dalam editor `Memo`, tombol `Dikte ke Memo` memanfaatkan pipeline `Nome. Suara` yang sama untuk menyisipkan paragraf ke isi Memo, agenda, atau daftar `Action Items`.
3. **Local User File Layout (Source of Truth, aligned with D-013):**
   ```text
   ~/Documents/Nome/                         (configurable in Settings)
   ├── .nome-meta/
   │   └── index.sqlite                      (FTS5 search index, local History, Personal Dictionary, preferences)
   ├── weekly-team-sync/
   │   └── MMO-2026-001-roadmap-alignment.md
   ├── product-plans-design/
   │   └── MMO-2026-002-architecture-review.md
   ├── reviews-reports/
   │   └── MTG-2026-003-quality-review-q4.md
   ├── idea-exploration/
   │   └── NTE-2026-004-quick-voice-draft.md
   └── exports/                              (exported printable HTML / combined Markdown)
   ```
4. **Apa yang Tetap 100% Lokal:** Seluruh `Memo`, `Catatan`, `Ruang Kerja`, `Riwayat`, `Kamus Pribadi`, preferensi, dan audio pemulihan sementara di RAM (maks 2 menit, tidak pernah ditulis ke disk) berada sepenuhnya di perangkat Anda. Satu-satunya data yang keluar dari perangkat (hanya jika Anda secara sadar memilih penyedia cloud BYO API seperti Groq/Deepgram/OpenAI) adalah potongan audio sesi aktif dan istilah `Kamus Pribadi` pilihan Anda.

---

## 5. Alur Pengguna (User Flows)

Seluruh 24 alur lengkap beserta diagram Mermaid dan langkah tertulis untuk macOS serta varian Windows terdokumentasi di [`docs/USER_FLOWS.md`](USER_FLOWS.md), mencakup:
1. Instalasi dan jalankan pertama kali (tanpa akun + pilih folder lokal).
2. Konfigurasi mesin suara (Lokal/Demo vs BYO API Key) dan ganti profil lokal.
3. Pemberian, penolakan, dan penyegaran izin Mikrofon dan Aksesibilitas.
4. Pemilihan perangkat mikrofon, tes level langsung, dan pencabutan mikrofon di tengah sesi.
5. Dikte tekan-dan-tahan (push-to-talk) termasuk proteksi key-repeat dan ketukan tak sengaja.
6. Dikte bebas-tangan (hands-free) dengan debounce 250 ms.
7. Pembatalan sesi (`Esc` / tombol Batal).
8. Mikrofon bisu atau sunyi.
9. Kondisi offline (fallback lokal vs blokir cloud + Memo tetap aktif).
10. Batas anggaran sukarela BYO-key tercapai.
11. Peringatan dan penghentian batas durasi sesi (4m30s / 5m00s).
12. Penyisipan berhasil pada editor didukung.
13. Penyisipan gagal dan pemulihan (Kartu Hasil, salin, coba ulang idempoten).
14. Proteksi perubahan fokus dan kolom salah (Aplikasi A -> Aplikasi B fail-closed).
15. Pemblokiran kolom aman (`IsSecureEventInputEnabled` / sandi) dan terminal.
16. Mode `Rapikan` vs `Apa Adanya` serta Gerbang Integritas Fakta Kritis.
17. Pergantian bahasa (Indonesia, Inggris, Bilingual).
18. `Kamus Pribadi` (tambah, deteksi duplikat, ubah, hapus).
19. `Riwayat` lokal (cari, kelompok tanggal, salin, simpan ke Memo, hapus, matikan riwayat).
20. `Ruang Kerja` dan `Memo` lokal (buat, dikte ke Memo, metadata, `Action Items`, `Kop Surat Resmi`, autosave ke `.md`, cari, ekspor).
21. Ekspor dan penghapusan data terlingkup.
22. Pengaturan lengkap (pintasan, mikrofon, bahasa, mesin suara, folder lokal, privasi, bunyi).
23. Pembaruan aplikasi dan migrasi skema aman.
24. Varian spesifik Windows (installer/SmartScreen, system tray, `Ctrl+Win`, UIA/`SendInput`, UIPI elevated window, Privasi Windows, Narrator).

---

## 6. Arsitektur Informasi dan Inventaris Layar (Masukan untuk Figma Fase 3)

### 6.1 Navigasi Aplikasi Desktop
Jendela utama menggunakan bilah sisi kiri ramping (`240 px`, latar `#F8F7F3`, border kanan `1px solid #D9D9D9`) dengan logo `Nome.` + indikator rekam di atas, navigasi utama, dan kartu status mesin suara + folder lokal di bawah:
1. **`Beranda` (Dashboard & Dikte Cepat):** Ringkasan status dikte siap pakai, tombol tes/latihan dikte, akses cepat 4 `Ruang Kerja` pastel, dan daftar `Memo` terbaru.
2. **`Ruang Kerja` & `Memo`:** Grid 4 folder pastel khas `Nome.`, daftar kartu metadata `Memo` (`MMO-2026-001` / `RPT-2026-003`), pencarian, filter status (`Semua`, `Draf`, `Selesai`), dan editor `Memo` penuh (termasuk tab `Dokumen`, `Metadata & Peserta`, `Action Items`, dan `Kop Surat Resmi`).
3. **`Riwayat`:** Arsip teks dikte lokal terkelompok per tanggal dengan pencarian, salin cepat, `Simpan ke Memo`, dan hapus.
4. **`Kamus Pribadi`:** Manajemen istilah, nama, dan akronim dengan deteksi duplikat.
5. **`Pengaturan`:** Tab terstruktur (`Pintasan & Dikte`, `Mikrofon & Bahasa`, `Mesin Suara & API`, `Folder Lokal & Privasi`, `Profil & Data`, `Tentang & Pembaruan`).

### 6.2 Inventaris Layar (`S-01` hingga `S-18`)

| Kode | Nama Layar / Permukaan | Platform | Kebutuhan Terkait |
| :--- | :--- | :--- | :--- |
| `S-01` | Onboarding: Selamat Datang & Pilih Folder Lokal (Tanpa Akun) | Both | `U02`, `N05`, `N07` |
| `S-02` | Onboarding: Izin Mikrofon & Tes Level Langsung (Granted / Denied) | Both (varian OS) | `U02`, `U03` |
| `S-03` | Onboarding: Izin Aksesibilitas / Input & Latihan Dikte Lokal | Both (varian OS) | `U02`, `U04`, `U05` |
| `S-04` | Menu Bar Popover (macOS) | macOS | `U01`, `U07`, `U10` |
| `S-05` | System Tray Popover & Context Menu (Windows) | Windows | `U01`, `U32` |
| `S-06` | Overlay Perekaman Melayang (Semua 8 Status: Ready, Listening, Silence, Near Cap, Processing, Inserted, Blocked, Error) | Both | `U04`-`U09`, `U15`, `N09` |
| `S-07` | Kartu Hasil & Pemulihan Privat (Focus Changed, Protected Fact Warning, Insert Failed, No Target, Retry) | Both | `U12`, `U14`, `U16`, `U17`, `N06` |
| `S-08` | Beranda Utama (`Nome. Suara` + Ringkasan `Ruang Kerja` & `Memo` Terbaru) | Both | `U01`, `N01`, `N02`, `N09` |
| `S-09` | `Ruang Kerja` & Daftar `Memo` (4 Folder Pastel + Kartu Metadata `RPT-2026-003` / `MMO-2026-001`) | Both | `N01`, `N02`, `N05` |
| `S-10` | Editor `Memo` & `Catatan` Lokal (Teks + Dikte Langsung + `Action Items` + Autosave + Ekspor `.md`/HTML) | Both | `U20`, `N03`, `N05`, `N06` |
| `S-11` | Editor `Memo`: Panel Metadata Rapat & `Kop Surat Resmi` + Pratinjau Dokumen | Both | `N03`, `N04`, `N05` |
| `S-12` | Halaman `Riwayat` Dikte Lokal (Terisi, Kosong, Dinonaktifkan, Pencarian) | Both | `U19`, `N06` |
| `S-13` | Halaman `Kamus Pribadi` (Daftar, Tambah/Ubah, Deteksi Duplikat, Kosong) | Both | `U18` |
| `S-14` | Pengaturan: Pintasan (Shortcut Recorder & Konflik), Mikrofon & Bahasa | Both | `U03`, `U04`, `U05`, `U10`, `U11` |
| `S-15` | Pengaturan: Mesin Suara (Lokal/Demo vs BYO API Key Groq/Deepgram/OpenAI/Whisper HTTP + Anggaran Sukarela) | Both | `U09`, `U26`, `U28`, `N08` |
| `S-16` | Pengaturan: Folder Lokal, Privasi, Profil Lokal, Ekspor & Hapus Data | Both | `U21`-`U24`, `U28`, `N05` |
| `S-17` | Modal Konfirmasi (Hapus Data Terlingkup, Simpan ke Memo, Konflik Pintasan, Info Pembaruan) | Both | `U04`, `U21`, `U27`, `N06` |
| `S-18` | Varian Jendela Desktop Windows (Title Bar Kanan, Kontrol Min/Max/Close, Banner UIPI) | Windows | `U15`, `U32` |

---

## 7. Mesin Status Pengiriman Aman dan Kontrak Sesi

### 7.1 State Machine Pengiriman Aman

```mermaid
stateDiagram-v2
    [*] --> Idle
    Idle --> PreflightCheck : ShortcutPressed / HandsFreeStart
    PreflightCheck --> Blocked : DeniedPermission / SecureField / OfflineCloud / BudgetCap
    PreflightCheck --> Starting : ChecksPassed
    Blocked --> Idle : Dismiss
    Starting --> Recording : MicReady (GenerationID + TargetSnapshot locked)
    Starting --> Failed : MicUnavailable
    Recording --> Cancelled : EscPressed / CancelClicked / Sleep / ShortTap
    Recording --> Finishing : ShortcutReleased / HandsFreeStop / Cap5m00s
    Recording --> Failed : MicDisconnected (retain RAM audio <= 120s)
    Cancelled --> Idle : PurgeRAMAudio
    Finishing --> Processing : AudioSubmitted (IdempotentSessionID)
    Processing --> Cancelled : UserCancel (invalidate late callbacks)
    Processing --> ValidatingOutput : TranscriptReceived
    Processing --> Failed : NetworkError / Timeout (retain RAM audio <= 120s)
    ValidatingOutput --> PrivateResultCard : FactRisk / LowConfidence / Partial / NoTarget / TerminalApp
    ValidatingOutput --> RevalidatingFocus : OutputVerified
    RevalidatingFocus --> PrivateResultCard : TargetChanged / SelectionChanged / SecureInputNow / UIPIBlocked
    RevalidatingFocus --> Inserting : TargetStillVerified
    Inserting --> Delivered : InsertConfirmed (DeliverOnceGuard set)
    Inserting --> PrivateResultCard : InsertFailed / AmbiguousPaste
    Delivered --> Idle : ClearRAMAudio + SaveHistoryIfOptIn
    PrivateResultCard --> Idle : Copy / SaveToMemo / Dismiss (ClearRAMAudio)
    Failed --> Processing : UserRetry (SameSessionID, RAMAudioValid)
    Failed --> Idle : Discard / RAMExpired120s
```

### 7.2 Kontrak Sesi Gateway Lokal (`http://127.0.0.1:<port>/api/v1/*`)
Semua permintaan wajib menyertakan header `X-Nome-Session-Token: <per-launch-random-token>` (hanya terikat di loopback `127.0.0.1`).

| Operasi | Endpoint | Payload Utama | Respons dan Guard |
| :--- | :--- | :--- | :--- |
| Buat Sesi | `POST /api/v1/sessions` | `{ sessionId, profileId, mode: "clean"|"verbatim", language: "id"|"en"|"bilingual", primaryLanguage: "id"|"en", dictionaryTerms: string[], provider: "local"|"groq"|"deepgram"|"openai"|"whisper_http" }` | Mengembalikan `{ sessionId, status: "reserved", maxDurationSec: 300, createdAt }`. Pembuatan duplikat dengan `sessionId` sama mengembalikan reservasi eksisting (idempoten). Menolak dengan kode bertipe (`OFFLINE_CLOUD_PROVIDER`, `MISSING_API_KEY`, `BUDGET_LIMIT_REACHED`). |
| Kirim / Selesaikan Audio | `POST /api/v1/sessions/:id/finalize` | `{ sequence, durationMs, pcm16Base64 / audioFormat, stopReason: "release"|"hands_free"|"cap"|"mic_disconnect", partial: boolean }` | Memproses paling banyak sekali per `sessionId`. Mengembalikan `{ sessionId, resultId, rawText, cleanText, selectedText, mode, detectedLanguage, confidence, safetyFlags: string[], deliveryEligibility: "auto_insert"|"review_required", durationMs, partial }`. |
| Batalkan Sesi | `POST /api/v1/sessions/:id/cancel` | `{ reason: "user_esc"|"short_tap"|"system_sleep" }` | Menandai sesi `cancelled`, membatalkan panggilan penyedia yang berjalan, menghapus buffer sementara, tidak mencatat durasi pemakaian. |
| Coba Ulang / Ambil Hasil | `POST /api/v1/sessions/:id/retry` | `{ pcm16Base64? }` | Menggunakan `sessionId` dan catatan meter yang sama (tidak menghitung durasi dua kali). Hasil retry selalu mengembalikan `deliveryEligibility: "review_required"` agar ditinjau di Kartu Hasil. |
| Status & Anggaran Lokal | `GET /api/v1/usage/summary` | Query `profileId` | Mengembalikan total sesi, durasi minggu ini, kata tercatat, dan status batas anggaran sukarela (`softCapMinutes`, `remainingMinutes`). |
| Operasi Memo Lokal | `GET/POST/PUT/DELETE /api/v1/memos` | Skema kompatibel `memo-fields.js` + `workspaceId`, `bodyMarkdown`, `actionItems`, `letter` | Menulis berkas `.md` secara atomik di folder lokal pengguna dan memperbarui indeks SQLite FTS5. |

---

## 8. Keputusan Arsitektur dan Target P0 per Platform (`D-009`)

### 8.1 Arsitektur Terpilih: Electron + React + TypeScript + Tailwind CSS v4 + Native OS Helper + Local Gateway

```mermaid
flowchart LR
    subgraph Desktop["Nome. Desktop App (Electron + React + Tailwind v4)"]
        UI["Renderer Views\n(Main Window, Memo Editor,\nFloating Overlay, Result Card)"]
        Main["Electron Main Process\n(SessionController, SafeStorage,\nTray/MenuBar, IPC)"]
        Helper["Native OS Helper\nmacOS: Swift CLI (CGEventTap,\nAXUIElement, AVAudioEngine)\nWin: Win32 Helper (UIA, SendInput)"]
        UI <--> Main
        Main <--> Helper
    end

    subgraph LocalStorage["100% Local User Storage"]
        MDFiles["~/Documents/Nome/\n(Human-readable .md + YAML)"]
        SQLite["SQLite FTS5\n(Search Index, History,\nDictionary, Usage Ledger)"]
    end

    subgraph LocalServer["Bundled Local Loopback Gateway (127.0.0.1)"]
        GW["Session & Memo Service\n+ Protected-Facts Gate\n+ Deterministic Cleanup"]
        Prov["SpeechProvider Router\n(Local/Mock, Whisper HTTP,\nGroq, Deepgram, OpenAI)"]
        GW <--> Prov
    end

    Main <--> LocalServer
    LocalServer <--> MDFiles
    LocalServer <--> SQLite
    Prov -. "Optional BYO Key only" .-> ExtAPI["External ASR API\n(User Opt-In)"]
```

**Justifikasi Teknis:**
1. **Kesetiaan Merek `Nome.`:** Web `Nome.` menggunakan Tailwind CSS v4 + `Inter` + flat design `#F8F7F3`/`#FF5347`. Menggunakan React + Tailwind CSS v4 di Electron memungkinkan pemakaian token CSS yang identik secara langsung.
2. **Kualitas Native macOS:** Bundled helper Swift (`swiftc` / SwiftPM 6.4.2, tersedia di mesin ini tanpa perlu Xcode penuh) mengakses `CGEventTap`, `AXUIElement`, `IsSecureEventInputEnabled`, dan `AVAudioEngine` secara native via protokol JSON-lines IPC ke Electron Main.
3. **Jangkauan Windows:** Electron menghadirkan UI `Nome.` yang sama pada Windows x64, dipadukan dengan modul helper Windows (`RegisterHotKey`, UI Automation, `SendInput`, deteksi UIPI) serta konfigurasi build installer NSIS/portable (`electron-builder`).
4. **Kemandirian Sumber Terbuka:** Tidak membutuhkan Rust/Cargo (tidak terinstal di lingkungan saat ini) dan tidak membutuhkan server backend eksternal agar pengguna GitHub bisa menjalankan `npm install && npm run dev` atau memasang artefak rilis langsung.

### 8.2 Cakupan P0 per Platform

| Platform | Cakupan P0 yang Dikirim | Status Penandatanganan & Pengujian |
| :--- | :--- | :--- |
| **macOS (arm64, macOS 14+)** | Implementasi penuh: Electron app, native Swift helper (`nome-macos-helper`) untuk `AXUIElement`, `CGEventTap`, `IsSecureEventInputEnabled`, dan audio metering, menu bar + floating HUD overlay, editor `Memo` & `Ruang Kerja` `.md` lokal, gateway lokal, paket `.app` / `.dmg` siap pasang. | Unsigned / ad-hoc signed (tidak ada sertifikat Apple Developer ID di lingkungan build; instruksi membuka Gatekeeper lokal didokumentasikan). |
| **Windows (x64, Windows 10/11)** | Implementasi penuh UI Electron + gateway lokal + penyimpanan `.md` lokal + modul bridge Windows (`win-helper` PowerShell/C# P/Invoke untuk `RegisterHotKey`, UIA focus snapshot, `SendInput`, dan deteksi UIPI elevated window sesuai U32) + konfigurasi build `electron-builder` NSIS/ZIP. | Unsigned; verifikasi runtime interaktif di Windows ditandai `Blocked` pada QA Ronde 2 karena lingkungan eksekusi adalah macOS arm64 (tidak ada VM Windows). |

---

## 9. Model Data, Penyimpanan, Privasi, dan Telemetri

### 9.1 Local User Markdown File Schema (`Memo` / `Note`, aligned with D-013)
Every document is saved as `<workspace-slug>/<doc-id>-<title-slug>.md`:
```yaml
---
id: "MTG-2026-003"
type: "memo" # memo | note
workspace: "reviews-reports"
title: "Quality Assurance Review & Q4 Release Plan"
status: "completed" # draft | completed
meeting_date: "2026-11-30"
meeting_time: "09:00"
meeting_end_time: "10:30"
location: "Main Boardroom / Hybrid"
leader_name: "Dr. Ratna Wijaya"
notetaker_name: "Bima Pratama"
agenda: "Q4 release readiness review and action item ownership"
attendees:
  - name: "Dara Maheswari"
    agency_or_position: "Product Lead"
    source: "manual"
action_items:
  - id: "act-1"
    task: "Send revised evaluation deck to Dara by Friday 3:00 PM"
    owner: "Bima Pratama"
    due_date: "2026-12-04"
    done: false
include_letter: false
letter: null
version: 1
created_at: "2026-11-30T09:00:00Z"
updated_at: "2026-11-30T09:15:00Z"
---

Dictated summary or meeting notes saved here in standard Markdown.
```

### 9.2 Tabel SQLite Lokal (`.nome-meta/index.sqlite`)
- `schema_migrations(version INTEGER PRIMARY KEY, applied_at TEXT NOT NULL)`
- `profiles(id TEXT PRIMARY KEY, name TEXT NOT NULL, workspace_root TEXT NOT NULL, created_at TEXT NOT NULL)`
- `memo_index(id TEXT PRIMARY KEY, profile_id TEXT, workspace TEXT, file_path TEXT UNIQUE, file_mtime INTEGER, title TEXT, status TEXT, meeting_date TEXT, body_excerpt TEXT, updated_at TEXT)` + virtual table `memo_fts` (FTS5)
- `dictation_history(id TEXT PRIMARY KEY, profile_id TEXT, session_id TEXT UNIQUE, raw_text TEXT, delivered_text TEXT, mode TEXT, language TEXT, status TEXT, delivery_outcome TEXT, duration_ms INTEGER, created_at TEXT)`
- `dictionary_entries(id TEXT PRIMARY KEY, profile_id TEXT, display_term TEXT NOT NULL, normalized_key TEXT NOT NULL, locale TEXT, notes TEXT, active INTEGER DEFAULT 1, created_at TEXT, UNIQUE(profile_id, normalized_key))`
- `usage_ledger(session_id TEXT PRIMARY KEY, profile_id TEXT, provider TEXT, duration_ms INTEGER, word_count INTEGER, terminal_state TEXT, created_at TEXT)`
- `settings(profile_id TEXT, key TEXT, value_json TEXT, PRIMARY KEY(profile_id, key))`

### 9.3 Retensi, Batas Privasi, dan Allowlist Diagnostik
- **Audio Dikte (U22):** Hanya di RAM proses selama sesi berjalan; dipertahankan maks 120 detik di RAM hanya jika sesi terputus dan layak coba ulang; dibersihkan segera saat selesai, batal, ganti profil, atau tutup aplikasi. Nol berkas audio di disk.
- **Riwayat Lokal (U19):** Opt-in atau dapat dimatikan kapan saja; bawaan retensi 30 hari (dapat diubah ke 24 jam, 30 hari, atau simpan terus) dengan tombol hapus satuan dan hapus semua.
- **Kredensial BYO API (U28):** Dienkripsi memakai OS Keychain / Credential Manager (`safeStorage`), tidak pernah ditulis ke SQLite plaintext, file `.md`, log, atau repositori.
- **Telemetri & Diagnostik (U23):** Pengiriman telemetri jarak jauh **mati permanen** di rilis sumber terbuka P0. Log diagnostik lokal hanya diizinkan mencatat field allowlist berikut: `timestamp`, `buildVersion`, `platform`, `sessionLocalId`, `eventCategory`, `providerType`, `onsetMs`, `processingMs`, `deliveryOutcome`, `errorCode`. **Dilarang keras** mencatat: teks ucapan, isi Memo/Catatan, kata kamus, judul jendela, path berkas pengguna, atau isi clipboard.

---

## 10. Layanan Lokal (`server/`) dan Router Penyedia Suara

- Berjalan lokal di `127.0.0.1` saat aplikasi dibuka (tidak memerlukan akun cloud atau database terkelola eksternal).
- **Adapter Penyedia (`SpeechProvider`):**
  1. `local-deterministic` (Bawaan tanpa kunci API): memproses audio/input uji secara lokal dengan deteksi silence RMS, pembersihan Indonesia/Inggris + Backtrack + Gerbang Fakta Kritis deterministik sehingga seluruh aplikasi, demo, dan suite QA berjalan tanpa API key.
  2. `whisper-http` (Lokal self-hosted): terhubung ke server OpenAI-compatible lokal (mis. `whisper.cpp --server` di `http://127.0.0.1:8080/inference`) untuk transkripsi offline 100% gratis.
  3. `groq` (BYO Key): `POST https://api.groq.com/openai/v1/audio/transcriptions` (`whisper-large-v3-turbo`), meneruskan prompt kamus terbatas.
  4. `deepgram` (BYO Key): `POST https://api.deepgram.com/v1/listen` (`nova-3`, `language=multi` atau `id`/`en`, `keyterm` dari Kamus Pribadi).
  5. `openai` (BYO Key): `POST https://api.openai.com/v1/audio/transcriptions` (`gpt-4o-transcribe` / `whisper-1`).
- **Gerbang Integritas Fakta Kritis (`factGuard.ts`):** Mengekstrak dan membandingkan angka/nominal (`Rp1.500.000`, `1,5 juta`), tanggal/jam, URL/email, identifier kode (`processInvoice`, `retryCount`), entitas kamus, serta penanda negasi/kondisi (`tidak`, `bukan`, `jangan`, `tanpa`, `not`, `don't`, `if`, `jika`, `kalau`) antara transkrip mentah dan hasil `Rapikan`. Setiap perbedaan kritis memaksa `deliveryEligibility = "review_required"`.

---

## 11. Metrik Kualitas, Strategi Pengujian, dan Matriks Ketertelusuran

### 11.1 Fixture Bahasa dan Keamanan Wajib (Otomatis di Fase 6 & 7)

| ID Fixture | Masukan Lisan / Skenario | Keluaran yang Diharapkan |
| :--- | :--- | :--- |
| `FX-01` | "Tolong kirim revised deck ke Kak Dara hari Kamis, eh Jumat jam tiga." | Mode `Rapikan`: mempertahankan `revised deck`, `Kak Dara`, memilih `Jumat jam tiga` (menghapus `hari Kamis, eh`). Mode `Apa Adanya`: mempertahankan koreksi lisan `hari Kamis, eh Jumat`. |
| `FX-02` | "Anggarannya satu juta lima ratus ribu rupiah, bukan lima juta." | Mempertahankan kedua nominal (`1.500.000` / `satu juta lima ratus ribu` dan `5.000.000` / `lima juta`) serta negasi `bukan`. Jika salah satu hilang -> `review_required`. |
| `FX-03` | "Run processInvoice with retryCount three." (dengan kamus `processInvoice`, `retryCount`) | Mempertahankan ejaan persis `processInvoice` dan `retryCount` serta nilai `3` / `three` sebagai teks draf. |
| `FX-04` | "We can ship if QA approves." | Mempertahankan klausa syarat `if` dan subjek `QA`. Jika cleaner mengubah menjadi pernyataan pasti -> `review_required`. |
| `FX-05` | "Tulis di draf, jangan kirim pesan dulu." | Diperlakukan murni sebagai teks dikte (mempertahankan `jangan`); nol eksekusi perintah dan nol tombol `Enter`. |
| `FX-06` | Ketukan singkat (< 350 ms) atau audio sunyi (RMS di bawah ambang) | Sesi ditutup aman tanpa penyisipan teks; status kembali ke `Siap` dengan alasan ringkas. |
| `FX-07` | Fokus pindah dari Aplikasi A ke Aplikasi B saat merekam atau memproses | Aplikasi A dan B tidak tersentuh; Kartu Hasil privat muncul dengan tombol `Salin` dan `Simpan ke Memo`. |
| `FX-08` | Frasa kanari privasi (`KANARI-RAHASIA-94821-UNHAS`) | Ditemukan 0 kali pada seluruh file log, respons diagnostik, dan dump kesalahan. |
| `FX-09` | *(Added D-013)* Pure-English backtrack + currency + negation: `"Transfer $1,500, not $5,000, on Thursday, uh Friday at 3 PM."` | Clean mode keeps `$1,500`, `not`, `$5,000`, resolves backtrack to `Friday at 3 PM`; Verbatim preserves `Thursday, uh Friday`. Any dropped amount or negation forces `review_required`. |
| `FX-10` | *(Added D-013)* Pure-English draft instruction: `"Draft this note, do not send it yet."` | Treated strictly as dictation text preserving `do not`; zero command execution and zero synthesized `Enter` keystroke. |

### 11.2 Matriks Ketertelusuran Lengkap (Kebutuhan -> Layar Figma -> Tes QA)

| Req ID | Ringkasan | Layar Figma | ID Tes QA Terencana |
| :--- | :--- | :--- | :--- |
| `U01` | Menu bar & system tray | `S-04`, `S-05`, `S-08` | `T-001`, `T-002` |
| `U02` | Onboarding, izin & latihan | `S-01`, `S-02`, `S-03` | `T-003`, `T-004` |
| `U03` | Pilihan mikrofon, level & cabut mic | `S-02`, `S-14`, `S-06` | `T-005`, `T-006` |
| `U04` | Push-to-talk, key-repeat & konflik | `S-03`, `S-06`, `S-14`, `S-17` | `T-007`, `T-008` |
| `U05` | Hands-free & debounce 250 ms | `S-06`, `S-14` | `T-009` |
| `U06` | Single active session & late callback guard | `S-06` | `T-010` |
| `U07` | Status aksesibel & Esc cancel | `S-06` | `T-011`, `T-012` |
| `U08` | Batas sesi 4m30s / 5m00s | `S-06`, `S-07` | `T-013` |
| `U09` | Preflight kesiapan mesin & anggaran | `S-06`, `S-15` | `T-014`, `T-015` |
| `U10` | Mode bahasa ID / EN / Bilingual | `S-04`, `S-14` | `T-016` |
| `U11` | Mode Rapikan vs Apa Adanya | `S-07`, `S-14` | `T-017`, `T-018` |
| `U12` | Gerbang integritas fakta kritis | `S-07` | `T-019`, `T-020` |
| `U13` | Penyisipan aman tanpa Enter | `S-06`, `S-07` | `T-021`, `T-022` |
| `U14` | Revalidasi fokus & fail-closed | `S-07` | `T-023`, `T-024` |
| `U15` | Blokir kolom aman, terminal & UIPI | `S-06`, `S-07`, `S-18` | `T-025`, `T-026` |
| `U16` | Kartu pemulihan & retry RAM | `S-07` | `T-027`, `T-028` |
| `U17` | Idempotensi pengiriman & retry | `S-07` | `T-029`, `T-030` |
| `U18` | Kamus Pribadi & duplikat | `S-13` | `T-031`, `T-032` |
| `U19` | Riwayat lokal, filter & opt-out | `S-12` | `T-033`, `T-034` |
| `U20` | Editor Catatan lokal & Markdown | `S-10` | `T-035`, `T-036` |
| `U21` | Ekspor & hapus data terlingkup | `S-16`, `S-17` | `T-037`, `T-038` |
| `U22` | Nol audio disk & expiry RAM 2 menit | `S-16` | `T-039` |
| `U23` | Diagnostik bebas isi (uji kanari) | `S-16` | `T-040` |
| `U24` | Minimisasi payload eksternal | `S-15`, `S-16` | `T-041` |
| `U25` | Keyboard, pembaca layar, reduced motion, AA | Semua layar (`S-01`-`S-18`) | `T-042`, `T-043` |
| `U26` | Meter pemakaian lokal & batas sukarela | `S-15` | `T-044` |
| `U27` | Migrasi skema & info build | `S-16`, `S-17` | `T-045` |
| `U28` | Profil lokal & kredensial terlindungi OS | `S-15`, `S-16` | `T-046` |
| `N01` | 4 Ruang Kerja pastel Nome. & custom folder | `S-08`, `S-09` | `T-047` |
| `N02` | Daftar Memo & kartu metadata `Nome.` | `S-09` | `T-048` |
| `N03` | Editor Memo: dikte langsung, metadata & Action Items | `S-10`, `S-11` | `T-049`, `T-050` |
| `N04` | Kop Surat Resmi opsional & ekspor HTML/MD | `S-11` | `T-051` |
| `N05` | Penyimpanan file `.md` lokal user + indeks FTS5 | `S-01`, `S-09`, `S-10`, `S-16` | `T-052`, `T-053` |
| `N06` | Aksi satu klik Simpan ke Memo | `S-07`, `S-12`, `S-17` | `T-054` |
| `N07` | Zero-account, zero-paywall, OSS MIT installable | `S-01`, `S-08`, `S-15` | `T-055` |
| `N08` | Pluggable speech router (Lokal/Demo + BYO API) | `S-15` | `T-056` |
| `N09` | Konsistensi merek `Nome.` & sapaan `Anda` | Semua layar (`S-01`-`S-18`) | `T-057` |
| `N10` | Gateway loopback `127.0.0.1` ber-token sesi | `S-15` | `T-058` |
| `U29`-`U31`, `U33`-`U35` | Cakupan P1 / P2 (ditunda terencana) | Roadmap / Pitch Deck | `Not applicable (P0)` |
| `U32` | Windows helper & feasibility bridge | `S-05`, `S-18` | `T-059` (unit/build), `T-060` (runtime VM: Blocked) |

---

## 12. Tonggak (Milestones), Urutan Backlog Fase 6, dan Risiko

### 12.1 Urutan Backlog Pengembangan Fase 6 (Unit Kecil, Masing-Masing >= 5 Commit)

| Urutan | Unit Fitur | ID Kebutuhan |
| :--- | :--- | :--- |
| 1 | Fondasi proyek, lisensi MIT, `.env.example`, `.gitignore`, dan token CSS `Nome.` | `N07`, `N09`, `U27` |
| 2 | Penyimpanan lokal berkas `.md` (YAML frontmatter + atomic write) & indeks SQLite FTS5 + migrasi | `N05`, `U20`, `U27`, `U28` |
| 3 | Mesin status dikte (SessionController), proteksi key-repeat, debounce 250 ms, batas 5 menit, idempotensi | `U04`-`U08`, `U17` |
| 4 | Pipeline pembersihan (`Rapikan` vs `Apa Adanya`), Gerbang Fakta Kritis, dan router penyedia suara (Lokal + Groq/Deepgram/OpenAI/Whisper HTTP) | `U09`-`U12`, `U22`, `U24`, `U26`, `N08`, `N10` |
| 5 | Native macOS Swift helper (`AXUIElement`, `CGEventTap`, `IsSecureEventInputEnabled`, audio device/level) & Windows helper/feasibility bridge (`U32`) | `U03`, `U13`-`U15`, `U32` |
| 6 | Kamus Pribadi, Riwayat lokal, ekspor/hapus data terlingkup, dan diagnostik bebas isi | `U18`, `U19`, `U21`, `U23` |
| 7 | Aplikasi Electron: menu bar/tray, floating overlay 8 status, Kartu Hasil pemulihan, dan Onboarding izin tanpa akun | `U01`, `U02`, `U07`, `U16`, `U25` |
| 8 | UI `Ruang Kerja`, daftar `Memo`, editor `Memo` (dikte langsung, metadata, `Action Items`, `Kop Surat Resmi`), dan aksi `Simpan ke Memo` | `N01`-`N04`, `N06`, `N09` |
| 9 | Paket instalasi macOS (`.app`/`.dmg`), konfigurasi build Windows, serta dokumentasi `README.md` instalasi GitHub | `U27`, `N07`, `U32` |

### 12.2 Daftar Risiko Utama

| Prioritas | Risiko | Mitigasi |
| :--- | :--- | :--- |
| Kritis | Penyisipan ke jendela salah atau perubahan fakta kritis diam-diam | Revalidasi `AXUIElement`/PID tepat sebelum paste (fail-closed ke Kartu Hasil) dan `factGuard` deterministik wajib lulus 100% fixture sebelum rilis. |
| Tinggi | Gatekeeper macOS / SmartScreen Windows memperingatkan build tanpa sertifikat distribusi | Dokumentasikan status unsigned dengan jujur dan sertakan perintah verifikasi/build lokal dari sumber di `README.md`. |
| Tinggi | Desinkronisasi saat pengguna mengedit file `.md` lokal dari editor lain | Indeksasi ulang berbasis `mtime` + ukuran file saat aplikasi dibuka dan sebelum pencarian, ditambah penulisan atomik. |
| Sedang | Kualitas transkripsi campuran Indonesia-Inggris bergantung pada penyedia suara yang dipilih pengguna | Sediakan perbandingan transparan di Pengaturan (Groq, Deepgram Nova-3, OpenAI, Whisper lokal) dan jaga `Kamus Pribadi` + `Apa Adanya` sebagai jalur aman. |
| Sedang | Pengujian runtime Windows tidak dapat dilakukan di host macOS | Pisahkan verifikasi unit/packaging (Executed) dari verifikasi runtime Windows interaktif (Blocked) pada laporan QA. |
