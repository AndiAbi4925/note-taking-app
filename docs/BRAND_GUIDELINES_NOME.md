# Panduan Merek (Brand Guidelines) Nome.

Dokumen ini memperbarui panduan merek **Nome.** berdasarkan ekstraksi terverifikasi dari aplikasi web produksi (`https://nome-front-end.vercel.app`, berkas CSS `/build/assets/app-XM1Yy1rC.css`, markup HTML, dan modul klien `/js/nome-ui.js` serta `/js/memo-fields.js`), sekaligus menetapkan standar penggunaan logo, aturan sapaan, dan ekstensi merek untuk fitur dikte suara desktop.

**Label Bukti:**
- `[Verified]` diekstrak langsung dari CSS, HTML, JS, atau tampilan ter-render situs produksi `nome-front-end.vercel.app`.
- `[Inferred]` disimpulkan dari pola desain antarmuka situs produksi tanpa deklarasi token eksplisit.
- `[Extension]` aturan atau token baru yang ditambahkan khusus untuk aksesibilitas dan permukaan dikte suara desktop tanpa mengubah identitas inti `Nome.`.

---

## 1. Ringkasan Merek

- **Nama Merek:** `Nome.` sebagai identitas merek dan logo; ditulis `Nome` dalam teks naratif berjalan. `[Verified]`
- **Kategori Produk:** Sistem Notulensi, Transkripsi, dan Penulisan Berbasis Suara AI. `[Verified + Extension]`
- **Pernyataan Nilai Inti:** Mengubah ucapan dan percakapan (baik dikte cepat lintas aplikasi maupun rekaman rapat) menjadi tulisan rapi, transkrip berlabel pembicara, rangkuman keputusan, dan daftar tindak lanjut secara otomatis.
- **Pesan Utama Web (Hero):** *"1,090 Rapat Dirangkum Tanpa Ribet."* `[Verified]`

---

## 2. Audiens Target dan Konteks Penggunaan

1. **Lingkungan Akademis dan Institusi:** Dosen, tim penjaminan mutu, sekretariat, dan unit kerja kampus (termasuk konteks universitas Indonesia dengan zona waktu WIB/WITA dan dokumen berformat `Kop Surat Resmi` serta arsip keputusan). `[Verified]`
2. **Tim Produk, Organisasi, Profesional, dan Freelancer:** Pemimpin tim, product lead, researcher, developer, divisi operasional, komunitas, serta pekerja lepas yang membutuhkan penulisan cepat lintas aplikasi, catatan rapat terstruktur, pembagian tugas (`Action Items`), dan pelacakan riwayat lintas sesi. `[Verified]`

---

## 3. Kepribadian, Nada, Kosakata, dan Aturan Sapaan

### Karakter Suara Merek
- **Ringkas dan Praktis:** Menghilangkan kerumitan mencatat manual (*"Tanpa Ribet"*, *"Proses Cepat & Praktis"*). Utamakan hasil dan kejelasan langsung. `[Verified]`
- **Andal dan Terstruktur:** Menekankan kepastian status, akurasi fakta, kejelasan siapa berbicara apa, dan kelengkapan arsip. `[Verified]`
- **Ramah dan Adaptif:** Memahami bahasa Indonesia sehari-hari, istilah teknis, singkatan kampus, dan percampuran bahasa Indonesia-Inggris (code-switching) dalam diskusi formal maupun santai. `[Verified]`

### Kosakata Produk Wajib (Konsisten)

| Istilah Resmi | Penggunaan | Hindari |
| :--- | :--- | :--- |
| `Ruang Kerja` / `Workspace` | Folder pengelompokan catatan dan arsip tim | Folder proyek acak, Board |
| `Memo` | Catatan rapat atau draf yang diarsipkan ke sistem Nome | Minutes, Dokumen suara |
| `Diarisasi` | Pemisahan pembicara otomatis dengan penanda waktu | Speaker split |
| `Action Items` / `Pembagian Tugas` | Daftar tindak lanjut dan penanggung jawab | Todo acak |
| `Kop Surat Resmi` | Format ekspor resmi institusi (nomor surat, perihal, penanda tangan) | Official letterhead |
| `Riwayat` / `History` | Arsip lokal hasil dikte teks (baru untuk dikte desktop) `[Extension]` | Log ucapan |
| `Catatan` / `Notes` | Draf pribadi lokal dengan ekspor Markdown dan simpan ke Memo `[Extension]` | Scratchpad |
| `Kamus Pribadi` | Daftar istilah, nama, dan akronim khusus pengguna `[Extension]` | Glossary |

### Standar Sapaan (Menutup Isu Konsistensi Bagian 7, Keputusan D-004)
Audit situs produksi menemukan 7 kemunculan sapaan formal **"Anda"** (Langkah Kerja, Fitur, Harga, CTA bawah, `/login`, `/memo`, `/history`) dan hanya 1 kemunculan akrab **"-mu"** (subjudul Hero: *"untukmu"*).

**Aturan Resmi Nome:**
1. **Gunakan `"Anda"` secara konsisten** untuk seluruh teks eksternal, legal, pengaturan, izin sistem (mikrofon dan aksesibilitas), notifikasi modal, pesan kesalahan, dan panduan langkah kerja. `[Extension / D-004]`
2. **Gunakan kalimat imperatif netral** tanpa kata ganti untuk tombol aksi dan status ringkas (contoh: *"Mulai Dikte"*, *"Salin Teks"*, *"Simpan ke Memo"*, *"Buka Pengaturan"*). `[Verified]`
3. **Hindari pencampuran `"kamu"` / `"-mu"` dan `"Anda"`** dalam satu alur atau komponen yang sama. Kemunculan tunggal `"untukmu"` pada subjudul Hero web dicatat sebagai penyelarasan terpisah agar tidak mengubah teks web secara diam-diam.

---

## 4. Sistem Identitas Visual (Token Terverifikasi)

### 4.1 Logo `Nome.` dan Aturan Penggunaan

- **Bentuk Logo Terverifikasi:** Berkas `/images/nome-logo.png` (`512x158 px`, rasio aspek `3.24:1`) menampilkan wordmark **`.Nome.`** berwarna hitam pekat (`#000000`) dengan titik pembuka dan penutup berwarna hitam serta ikon gelembung suara bergelombang berwarna coral-merah (`#FF5347`) di dalam huruf `o`. Pada navbar dan halaman masuk, logo dipasangkan di sebelah kanan lencana indikator rekam bulat coral-merah (`28x28 px` wadah, lingkaran dalam `24x24 px` gradien `#FF6B60 -> #FF5347 -> #E03D32` dengan titik tengah putih `8x8 px`). `[Verified]`
- **Penggunaan pada Latar Terang (`#F8F7F3`, `#FFFFFF`):** Gunakan logo penuh berwarna asli (`.Nome.` hitam + aksen `#FF5347`) dengan lencana indikator rekam coral-merah dan titik tengah putih. `[Verified]`
- **Penggunaan pada Latar Aksen Coral (`#FF5347`):** Invert wordmark menjadi putih solid (`#FFFFFF`, via `brightness-0 invert`) dan balik lencana indikator rekam menjadi lingkaran putih (`#FFFFFF`) dengan titik tengah `#FF5347`, sesuai implementasi footer produksi. `[Verified]`
- **Penggunaan pada Latar Gelap (`#141413` / `#0A0A0A`):** Gunakan wordmark putih solid (`#FFFFFF`) dengan aksen gelembung `o` tetap `#FF5347` (atau monokrom putih saat ruang sempit), dengan kontras minimum 10:1. `[Extension]`
- **Ukuran Minimum dan Ruang Kosong (Clear Space):**
  - Ukuran minimum wordmark di layar: tinggi `24 px` (sesuai ukuran footer produksi `77.77x24 px`); untuk area menu bar macOS atau system tray Windows `16-18 px`, gunakan **ikon indikator rekam coral-merah tunggal** (tanpa wordmark teks) agar tetap terbaca jelas. `[Verified footer height + Extension min rule]`
  - Ruang kosong minimum (clear space): setara tinggi huruf `o` (`0.5x` tinggi logo) di seluruh sisi. `[Extension]`
  - Larangan: jangan mengubah proporsi rasio `3.24:1`, jangan menghapus titik pada `.Nome.`, jangan mengganti warna aksen inti `#FF5347`, dan jangan menempatkan logo hitam langsung di atas permukaan gelap.

### 4.2 Palet Warna Inti (Terverifikasi dari `app-XM1Yy1rC.css` dan `index.html`)

| Token | Nilai HEX | Nilai RGB / OKLCH | Peran | Kontras WCAG | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `--bg-canvas` | `#F8F7F3` | `rgb(248, 247, 243)` | Latar utama kanvas halaman (kertas hangat) | `#000` di atas `#F8F7F3`: `19.59:1` (AAA) | `[Verified]` |
| `--surface-card` | `#FFFFFF` | `rgb(255, 255, 255)` | Permukaan kartu, modal, tombol sekunder | `#000` di atas `#FFF`: `21.00:1` (AAA) | `[Verified]` |
| `--surface-subtle` | `#FAFAFA` | `rgb(250, 250, 250)` | Kontainer dasbor/wireframe halus | `#000` di atas `#FAFAFA`: `20.08:1` (AAA) | `[Verified]` |
| `--text-main` | `#000000` | `rgba(0, 0, 0, 0.95)` pada body | Teks utama, judul, batas kartu aktif | `19.59:1` pada kanvas | `[Verified]` |
| `--text-secondary` | `#666666` | `rgba(0, 0, 0, 0.60)` | Teks isi kartu, subjudul bagian | `5.74:1` pada `#FFF` (AA) | `[Verified]` |
| `--text-muted` | `#737373` | `oklch(55.1% 0.027 264.364)` (`gray-500`) | Teks pengantar hero, metadata sekunder | `4.74:1` pada `#FFF` (AA) | `[Verified]` |
| `--border-muted` | `#D9D9D9` | `rgb(217, 217, 217)` | Garis tepi kartu datar `1px solid` | `1.41:1` (dekoratif kartu saja) | `[Verified]` |
| `--primary-accent` | `#FF5347` | `rgb(255, 83, 71)` | Aksen merek inti: lencana rekam, CTA besar, footer, fokus ikon | `#FFF` di atas `#FF5347`: `3.19:1` (AA Large / UI Icon) | `[Verified]` |
| `--primary-hover` | `#E0453A` | `rgb(224, 69, 58)` | Status hover tombol primer | `#FFF` di atas `#E0453A`: `4.13:1` | `[Verified]` |
| `--primary-gradient-start` | `#FF6B60` | `rgb(255, 107, 96)` | Awal gradien indikator rekam | Dekoratif | `[Verified]` |
| `--primary-gradient-end` | `#E03D32` | `rgb(224, 61, 50)` | Akhir gradien indikator rekam | `#FFF` di atas `#E03D32`: `4.37:1` | `[Verified]` |
| `--highlight-yellow` | `#FFD027` | `rgb(255, 208, 39)` | Sorotan stabilo di balik teks judul utama | `#000` di atas `#FFD027`: `14.30:1` (AAA) | `[Verified]` |
| `--mascot-ink` | `#262625` | `rgb(38, 38, 37)` | Garis dan badan utama seluruh maskot SVG | `14.8:1` pada `#F8F7F3` | `[Verified]` |

### 4.3 Palet Kategori, Status, dan Folder Ruang Kerja (Terverifikasi)

| Token | Latar HEX | Teks HEX | Kontras | Penggunaan Terverifikasi | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `--badge-voice` | `#F0EEFF` | `#5B45D9` | `5.57:1` (AA) | Pil `Input Suara` dan folder `Diskusi Tim Mingguan` | `[Verified]` |
| `--badge-ai` | `#E5F7FF` | `#0072B2` | `4.71:1` (AA) | Pil `AI Diarisasi` | `[Verified]` |
| `--badge-done` | `#E8F8EE` | `#1B7A42` | `4.88:1` (AA) | Pil `Hasil Notulensi` dan status `Selesai` | `[Verified]` |
| `--folder-blue` | `#EAF4FE` | `#000000` | `18.6:1` (AAA) | Folder `Rencana & Desain Produk` | `[Verified]` |
| `--folder-cream` | `#FEF6EC` | `#000000` | `19.4:1` (AAA) | Folder `Evaluasi & Laporan` | `[Verified]` |
| `--folder-gray` | `#F4F4F3` | `#000000` | `19.1:1` (AAA) | Folder `Eksplorasi Ide Baru` | `[Verified]` |

### 4.4 Tipografi (Terverifikasi dari Google Fonts dan `app-XM1Yy1rC.css`)

- **Font Utama (`--font-sans`):** `"Inter", ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif` (bobot dimuat: `400, 500, 600, 700, 800, 900`). `[Verified]`
- **Font Monospace (`--font-mono`):** `ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace` (digunakan untuk kode dokumen seperti `RPT-2026-003`, label langkah `LANGKAH 01`, dan token pintasan). `[Verified]`

| Skala | Ukuran | Bobot | Line Height | Letter Spacing | Penggunaan | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Display Hero (`h1`) | `64px` (desktop), `44px` (mobile) | `900` (Black) | `1.05` | `-0.05em` | Judul utama halaman depan | `[Verified]` |
| Display Section (`h2`) | `58px` (desktop), `38px` (mobile) | `900` (Black) | `1.05` | `-0.05em` | Judul bagian utama | `[Verified]` |
| App Title (`h2/h3` desktop) | `24px` - `32px` | `900` (Black) | `1.20` | `-0.03em` | Judul paket, judul layar desktop / login | `[Verified]` |
| Card Heading (`h3`) | `19px` - `20px` | `800` (ExtraBold) | `1.35` - `1.50` | `-0.025em` | Judul kartu fitur, kartu rapat, langkah | `[Verified]` |
| Subheading (`h4`) | `16px` - `18px` | `700` (Bold) | `1.40` | `-0.02em` | Judul folder Ruang Kerja, sub-fitur | `[Verified]` |
| Body Lead | `17px` - `19px` | `400` (Regular) | `1.625` | `0em` | Pengantar bagian dan hero | `[Verified]` |
| Body Standard | `14px` - `15px` | `400` - `500` | `1.50` - `1.625` | `0em` | Paragraf isi, deskripsi kartu, editor | `[Verified]` |
| Button / Label | `13px` - `15px` | `600` - `700` | `1.25` | `0em` | Tombol pil, label kolom input | `[Verified]` |
| Caption / Badge | `11px` - `12px` | `600` - `800` | `1.33` | `0.025em` - `0.05em` | Pil kategori, badge status, metadata | `[Verified]` |
| Code / Doc ID | `12px` | `700` (Bold, Mono) | `1.33` | `0em` | `RPT-2026-003`, `LANGKAH 01`, chip pintasan | `[Verified]` |

### 4.5 Spasi, Radius, Elevasi, dan Kartu (Terverifikasi)

- **Grid dan Spasi:** Unit dasar `--spacing: 4px` (`0.25rem`). Padding kartu utama `24px` (`p-6`) hingga `32px` (`p-8`), kartu pricing `40px` (`p-10`), jarak antar kartu `20px` - `24px`. `[Verified]`
- **Radius Sudut:**
  - Highlight / micro: `2px` (`--radius-xs`)
  - Status tag / badge rapat: `6px` (`--radius-md`)
  - Input dan sub-kontrol: `12px` (`--radius-xl`)
  - Kartu rapat, kartu auth, ikon box: `16px` (`--radius-2xl`)
  - Kartu fitur, folder, pricing, modal: `24px` (`--radius-3xl`)
  - Tombol, pil navigasi, badge status: `9999px` (`rounded-full`) `[Verified]`
- **Elevasi (Prinsip Desain Datar):** Nome secara eksplisit menekan drop shadow global (`box-shadow: none !important`), mengandalkan kontras permukaan (`#FFFFFF` di atas `#F8F7F3`) dan garis tepi `1px solid #D9D9D9` (atau `2px solid #000000` untuk kartu unggulan/aktif). Pengecualian tunggal adalah permukaan melayang `.floating-glass-pill`: `background: rgba(255,255,255,0.60)`, `backdrop-filter: blur(16px)`, `border: 1px solid rgba(255,255,255,0.40)`, `ring: 1px solid rgba(0,0,0,0.08)`, `box-shadow: 0 4px 20px -2px rgba(0,0,0,0.06), 0 2px 6px -1px rgba(0,0,0,0.04)`. `[Verified]`
- **Kartu Metadata Rapat (`RPT-2026-003`):** `bg-white border border-[#D9D9D9]/70 rounded-2xl p-6`, baris atas monospace ID + tanggal/waktu + badge status hijau, judul `20px ExtraBold`, baris meta `14px text-black/60`, hover `border-black/40` dan judul berubah ke `#FF5347`. `[Verified]`

### 4.6 Inventaris Aset Maskot dan Ilustrasi (Terverifikasi)

Seluruh ilustrasi menggunakan gaya garis tinta gelap `#262625`, aksen coral `#FF5347`, dan isian kanvas `#F8F7F3` (serta abu `#525252` pada Recording Bot):

| Aset | Lokasi Web | Dimensi / `viewBox` | Penggunaan yang Direkomendasikan | Status |
| :--- | :--- | :--- | :--- | :--- |
| `recording_bot.svg` | `/images/recording_bot.svg` | `606x729` | Onboarding izin mikrofon, Langkah 1 `Input Suara` | `[Verified]` |
| `soundwave_bot.svg` | `/images/soundwave_bot.svg` | `1057x632` | Maskot utama dikte aktif dan layar beranda | `[Verified]` |
| `soundwave_blob.svg` | `/images/soundwave_blob.svg` | `1102x550` | Motif gelombang audio dan pengukur level input | `[Verified]` |
| `snake_bot.svg` | `/images/snake_bot.svg` | `1042x525` | Kartu ilustrasi alur kerja / status koneksi | `[Verified]` |
| `ai-bubble.svg` | `/images/ai-bubble.svg` | `686x616` | Indikator mode `Rapikan (Clean)` / pratinjau AI | `[Verified]` |
| `equalizer_bot.svg` | `/images/equalizer_bot.svg` | `464x743` | Langkah 2 `Diarisasi AI`, folder `Rencana & Desain Produk` | `[Verified]` |
| `note_bot.svg` | `/images/note_bot.svg` | `1015x615` | Langkah 3 `Hasil Notulensi`, editor Catatan / Memo | `[Verified]` |
| `whisper_bot.svg` | `/images/whisper_bot.svg` | `700x759` | Folder `Evaluasi & Laporan`, mode privat / aman | `[Verified]` |
| `sonic-orb.svg` | `/images/sonic-orb.svg` | `1022x633` | Folder `Eksplorasi Ide Baru`, status pemrosesan | `[Verified]` |
| `spirit_wave.svg` | `/images/spirit_wave.svg` | `567x653` | Fitur Transkrip Otomatis, empty state Riwayat | `[Verified]` |

---

## 5. Ekstensi Merek untuk Dikte Suara Desktop (`[Extension]`)

Seluruh elemen di bawah ini **bukan bagian dari situs web awal** dan ditandai secara eksplisit sebagai **Extension** agar identitas inti `Nome.` tidak berubah secara diam-diam.

### 5.1 Token Warna Aksesibilitas dan Status Sistem `[Extension]`

Audit kontras menemukan bahwa teks putih (`#FFFFFF`) di atas aksen inti `#FF5347` hanya mencapai `3.19:1` (lolos WCAG AA Large Text / ikon UI >= `3.0:1`, namun di bawah `4.5:1` untuk teks tombol kecil 13-15 px). Untuk menjaga `#FF5347` tetap utuh sebagai warna merek inti sekaligus memenuhi WCAG 2.2 AA pada aplikasi desktop:

| Token Ekstensi | Nilai HEX | Peran | Kontras WCAG | Label |
| :--- | :--- | :--- | :--- | :--- |
| `--primary-text-aa` | `#C93227` | Teks tautan dan label coral kecil di atas `#FFF` (`5.40:1`) dan `#F8F7F3` (`5.04:1`) | `>= 5.0:1` (AA) | `[Extension]` |
| `--primary-cta-aa` | `#D4382D` | Latar tombol teks kecil berlabel putih (13-15 px) ketika akurasi AA penuh diperlukan, atau gunakan `#000000` untuk aksi sekunder tegas | `#FFF` di atas `#D4382D`: `4.77:1` (AA) | `[Extension]` |
| `--border-interactive` | `#8A8A87` | Garis tepi input, toggle, dan keycap interaktif agar memenuhi kontras non-teks >= `3.0:1` | `3.46:1` pada `#FFF` (AA UI) | `[Extension]` |
| `--focus-ring` | `#000000` | Cincin fokus keyboard `2px solid #000000` dengan `2px` offset | `19.59:1` pada `#F8F7F3` | `[Extension]` |
| `--status-warn-bg` / `--status-warn-fg` | `#FEF3C7` / `#92400E` | Peringatan batas waktu (4m30s), mikrofon sunyi, offline | `7.12:1` (AAA) | `[Extension]` |
| `--status-error-bg` / `--status-error-fg` | `#FEE2E2` / `#991B1B` | Gagal sisip, izin ditolak, blokir kolom sandi, kehabisan kuota | `6.89:1` (AA+) | `[Extension]` |
| `--surface-overlay-dark` | `#161615` | Permukaan pil melayang (HUD overlay) kontras tinggi di atas jendela aplikasi pihak ketiga (dengan border `rgba(255,255,255,0.14)` dan teks `#F8F7F3`) | `#F8F7F3` di atas `#161615`: `16.9:1` (AAA) | `[Extension]` |

### 5.2 Permukaan Overlay Perekaman (Floating Recording Pill) `[Extension]`

Mengadopsi bentuk `.floating-glass-pill` dan lencana indikator rekam coral-merah `Nome.` dalam 8 status terpisah (tidak pernah mengandalkan warna atau animasi saja, selalu menyertakan ikon dan teks label serta pengumuman pembaca layar):

| Status | Visual Indikator | Label Bahasa Indonesia | Aksi Tersedia |
| :--- | :--- | :--- | :--- |
| Ready / Standby | Titik coral diam (tidak berkedip) | `Siap mendikte` | Pintasan aktif |
| Listening (Merekam) | Lencana coral berdenyut + 5 batang gelombang suara aktif + pengatur waktu `00:12` | `Mendengarkan...` | Lepas tombol / `Selesai` / `Esc Batal` |
| Silence / Muted | Batang gelombang datar abu-abu + ikon mic silang | `Suara belum terdeteksi` | `Periksa Mikrofon` / `Esc Batal` |
| Near Cap (>= 04:30) | Lencana peringatan kuning-amber `#FEF3C7` + hitung mundur `00:28 tersisa` | `Hampir mencapai batas 5 menit` | `Selesai Sekarang` |
| Processing (Memproses) | Ikon `sonic-orb` berputar pelan / bilah progres | `Merapikan teks...` | `Batal` |
| Inserted (Berhasil) | Centang hijau `#1B7A42` (hilang otomatis 1,5 dtk) | `Teks disisipkan` | `Urungkan / Lihat Riwayat` |
| Recovery / Private Card | Kartu putih `#FFFFFF` border `#000000` dengan pratinjau teks | `Kolom berubah` / `Perlu tinjauan` | `Salin`, `Simpan ke Catatan`, `Simpan ke Memo`, `Tukar Raw/Rapikan` |
| Blocked (Secure Field / Offline / Quota) | Ikon gembok / awan silang + lencana `#FEE2E2` | `Kolom aman diblokir` / `Offline` / `Kuota habis` | `Tutup` / `Buka Pengaturan` |

### 5.3 Chip Pintasan (Shortcut Keycaps), Gerak Gelombang, dan Desain Suara `[Extension]`

- **Chip Pintasan:** Latar `#F8F7F3` (atau `#262625` di atas overlay gelap), border `1px solid #8A8A87`, radius `6px`, font `--font-mono` `12px Bold`, bayangan tepi bawah tipis `0 1px 0 #D9D9D9` agar terbaca seperti tuts keyboard (contoh: `Fn`, `Ctrl + Option`, `Ctrl + Win`, `Esc`).
- **Token Gerak Gelombang Suara:**
  - Durasi mikro-transisi: `150ms cubic-bezier(0.16, 1, 0.3, 1)` (selaras dengan kurva `.animate-fade-in-up` produksi).
  - Gelombang suara langsung: 5 batang vertikal lebar `3px`, jarak `3px`, radius `9999px`, warna `#FF5347`, tinggi `4px` hingga `20px` mengikuti amplitudo RMS mikrofon pada 30 fps.
  - `prefers-reduced-motion: reduce`: hentikan denyut dan animasi batang; ganti dengan pengukur batang statis bertingkat dan indikator teks `Merekam (00:12)` agar tetap aksesibel (U25).
- **Desain Suara (Opsional, Dapat Dimatikan di Pengaturan):**
  - Mulai rekam: nada pendek hangat naik (`440 Hz -> 587 Hz`, `60 ms`, volume lembut).
  - Selesai / tersisip: klik tonal konfirmasi (`660 Hz`, `50 ms`).
  - Batal / diblokir: nada turun pelan (`330 Hz -> 260 Hz`, `70 ms`).
  - Seluruh bunyi dapat dimatikan total dan tidak pernah menjadi satu-satunya sinyal status (U07, U25).

---

## 6. Struktur Produk dan Paket Layanan (Referensi Produksi)

- **Alur Rapat Nome (Eksisting):** 1) `Input Suara` (`MP3`, `WAV`, `M4A`, `OGG`, maks `100 MB` di klien web / hingga 3 jam), 2) `AI Diarisasi` (hingga 15 pembicara), 3) `Hasil Notulensi` (ekspor `PDF` termasuk `Kop Surat Resmi`, `Word`, `Markdown`). `[Verified]`
- **Paket Web Eksisting:**
  - `Gratis` (`Rp 0 / selamanya`): 5 sesi rapat/bulan, maks 45 menit/sesi, 2 pembicara, ekspor `.txt` & Markdown, arsip 30 hari. `[Verified]`
  - `Pro Unlimited` (`Rp 49.000 / bulan`, uji coba 14 hari): rapat tanpa batas, 15 pembicara, ekspor resmi kop surat PDF/Word/Markdown, arsip permanen & pencarian semantik. `[Verified]`
- **Penyelarasan Kuota Dikte Desktop:** Proposal kuota untuk fitur dikte suara desktop didokumentasikan terpisah di `docs/BRAND_INTEGRATION.md` dan `docs/PRD.md` sebagai usulan produk (bukan klaim paket produksi saat ini).

---

## 7. Desktop v1.0 Update: Full English UI and Official Logo Asset (D-013, D-014)

Per User Checkpoint 2 direction (2026-11-30), the `Nome.` Desktop open-source application and Figma design file (`UnF5IeoOowUlXrVBBsOdr3`) apply two binding updates while preserving the verified `Nome.` visual system (`#F8F7F3`, `#FFFFFF`, `#D9D9D9`, `#FF5347`, `#FFD027`, `Inter`, 4 Workspace pastels, and official SVG mascots):

1. **Full English UI Copy (`D-013`):** All desktop application screens, menu bar / system tray menus, HUD overlays, recovery cards, modals, onboarding, settings, and Pitch Deck copy are written in clear, natural English using direct second-person ("you / your") for guides/permissions/errors and imperative verbs for actions (`Start Dictation`, `Save to Memo`, `Copy Text`, `Export .md`). Canonical English vocabulary mapping:
   - `Ruang Kerja` -> `Workspaces` (starter folders: `Weekly Team Sync`, `Product Plans & Design`, `Reviews & Reports`, `Idea Exploration`)
   - `Memo` -> `Memos` (`MTG-2026-003`, `MMO-2026-001`)
   - `Action Items / Pembagian Tugas` -> `Action Items`
   - `Kop Surat Resmi` -> `Official Letterhead`
   - `Riwayat` -> `Dictation History`
   - `Kamus Pribadi` -> `Personal Dictionary`
   - `Rapikan` / `Apa Adanya` -> `Clean` / `Verbatim`
   - Speech transcription itself remains multilingual (English, Indonesian, and mixed-language `Auto` mode).
2. **Official `.Nome.` Logo Asset (`D-014`):** The user-supplied high-resolution `.Nome.` sticker logo (`1024x317`, RGBA, `3.23:1` aspect ratio) is stored at `assets/brand/nome-logo.png` and used across all surfaces (Light `#F8F7F3`/`#FFFFFF`, Coral `#FF5347`, Dark `#161615`). Its built-in white sticker outline preserves legibility on light, coral, and dark backgrounds without distorting the mark. Compact 16-18px menu bar and system tray icons continue to use the coral recording orb mark.
