# Alur Pengguna (User Flows): Nome. Desktop

**Versi:** 1.0  
**Tanggal:** 2026-11-29  
**Cakupan:** Seluruh alur utama, kegagalan, pemulihan, pencatatan `Memo` lokal, dan varian platform macOS serta Windows (merujuk pada `docs/PRD.md`).

---

## 1. Instalasi dan Jalankan Pertama Kali (Tanpa Akun)

```mermaid
flowchart TD
    A["Unduh rilis GitHub / jalankan dari sumber"] --> B["Buka Nome. Desktop"]
    B --> C["Layar Selamat Datang (Tanpa Login Wajib)"]
    C --> D["Pilih folder lokal penyimpanan Memo\n(bawaan: ~/Documents/Nome)"]
    D --> E["Buat 4 Ruang Kerja bawaan + indeks SQLite lokal"]
    E --> F["Lanjut ke Langkah Izin Mikrofon"]
```

**Langkah:**
1. Pengguna memasang aplikasi dari rilis GitHub (`.dmg` macOS / installer Windows) atau menjalankan `npm run start`.
2. Layar selamat datang menampilkan identitas `Nome.` dengan pemberitahuan jelas: seluruh `Memo`, `Catatan`, dan `Riwayat` tersimpan lokal di komputer Anda tanpa memerlukan akun atau langganan.
3. Pengguna mengonfirmasi folder lokal bawaan (`~/Documents/Nome/`) atau memilih folder sendiri.
4. Aplikasi membuat subdirektori 4 `Ruang Kerja` (`diskusi-tim-mingguan`, `rencana-desain-produk`, `evaluasi-laporan`, `eksplorasi-ide-baru`) dan basis data indeks lokal `.nome-meta/index.sqlite`.

---

## 2. Konfigurasi Mesin Suara dan Ganti Profil Lokal (Menggantikan Login Wajib)

```mermaid
flowchart TD
    A["Buka Pengaturan -> Mesin Suara"] --> B{"Pilih Mode Mesin"}
    B -->|"Lokal / Demo Tanpa Kunci"| C["Aktif langsung tanpa API key & bekerja offline"]
    B -->|"Whisper HTTP Lokal"| D["Masukkan URL lokal (mis. http://127.0.0.1:8080)"]
    B -->|"BYO API Key (Groq / Deepgram / OpenAI)"| E["Masukkan API Key pribadi"]
    E --> F["Simpan terenkripsi di OS Keychain / Credential Manager"]
    D --> G["Klik Uji Koneksi"]
    F --> G
    G --> H{"Berhasil?"}
    H -->|Ya| I["Tampilkan status Siap & latensi uji"]
    H -->|Tidak| J["Tampilkan galat spesifik; mode Lokal tetap tersedia"]
```

**Langkah (termasuk ganti/hapus profil lokal):**
1. Secara bawaan aplikasi aktif pada mode `Lokal / Demo` agar langsung dapat dicoba tanpa kredensial.
2. Pengguna dapat menambahkan kunci API pribadi (Groq, Deepgram, OpenAI) atau endpoint Whisper lokal; kunci disimpan lewat `safeStorage` OS dan tidak pernah ditulis ke file teks biasa.
3. Pengguna dapat membuat atau beralih antar profil lokal (mis. `Pribadi` dan `Kampus`) di `Pengaturan -> Profil & Data`; perpindahan profil mengisolasi folder `Memo`, `Riwayat`, `Kamus`, dan kunci API.
4. Aksi `Hapus Kunci API` atau `Keluar Profil` segera menghapus kredensial dari penyimpanan OS dan membatalkan sesi aktif.

---

## 3. Izin Mikrofon dan Aksesibilitas (Disetujui vs Ditolak)

```mermaid
flowchart TD
    A["Langkah Izin Mikrofon"] --> B["Tampilkan penjelasan penggunaan mikrofon"]
    B --> C["Minta izin OS (macOS TCC / Windows Privacy)"]
    C --> D{"Diizinkan?"}
    D -->|Ya| E["Aktifkan uji level suara langsung"]
    D -->|Tidak| F["Tampilkan dampak + tombol Buka Pengaturan Sistem"]
    F --> G["Pengguna kembali ke jendela Nome."]
    G --> H["Refresh status izin otomatis"]
    H --> D
    E --> I["Langkah Izin Aksesibilitas (macOS)"]
    I --> J{"Diizinkan?"}
    J -->|Ya| K["Aktifkan pintasan global & penyisipan lintas aplikasi"]
    J -->|Tidak| L["Tampilkan dampak: dikte tetap bisa di Latihan / Kartu Hasil"]
    L --> M["Tombol Buka Pengaturan Aksesibilitas"]
```

**Langkah:**
1. Aplikasi menjelaskan terlebih dahulu mengapa izin Mikrofon diperlukan sebelum memicu dialog OS.
2. Jika ditolak, UI menampilkan konsekuensi spesifik (tidak dapat merekam suara) dan tombol langsung menuju System Settings. Saat aplikasi menerima fokus kembali, status disegarkan otomatis.
3. Latihan mikrofon lokal tetap dapat selesai sebelum Aksesibilitas diaktifkan.
4. Pada langkah Aksesibilitas (macOS), jika pengguna menolak, aplikasi tetap dapat dipakai dalam mode `Kartu Hasil` atau `Dikte ke Memo` sambil memberi tautan perbaikan kapan saja.

---

## 4. Tes Perangkat Mikrofon dan Pencabutan di Tengah Sesi

```mermaid
flowchart TD
    A["Pilih Mikrofon (Bawaan Sistem / Eksplisit)"] --> B["Klik Uji Mikrofon"]
    B --> C["Tampilkan meter RMS 5 batang langsung"]
    C --> D{"Perangkat dicabut saat merekam?"}
    D -->|Tidak| E["Lanjutkan rekam normal"]
    D -->|Ya| F["Hentikan capture bersih + simpan audio valid di RAM <= 120 dtk"]
    F --> G["Tampilkan banner: Mikrofon terputus"]
    G --> H{"Pilihan Pengguna"}
    H -->|"Proses bagian tersimpan"| I["Kirim audio parsial -> Kartu Hasil (label Parsial)"]
    H -->|"Pilih mikrofon lain"| J["Buka pemilih mikrofon untuk sesi berikutnya"]
```

---

## 5. Dikte Tekan-dan-Tahan (Push-to-Talk) dan Proteksi Key-Repeat

```mermaid
flowchart TD
    A["Pengguna fokus kolom teks di Aplikasi A"] --> B["Tekan dan tahan pintasan (macOS: Fn / Ctrl+Option)"]
    B --> C{"Event key-repeat?"}
    C -->|Ya| D["Abaikan, pertahankan 1 sesi aktif"]
    C -->|Tidak| E["Kunci TargetSnapshot (PID, role, seleksi) + tampilkan HUD Mendengarkan"]
    E --> F["Pengguna berbicara lalu melepas pintasan"]
    F --> G{"Durasi < 350 ms?"}
    G -->|Ya| H["Anggap ketukan tak sengaja -> Batal tanpa menyisipkan"]
    G -->|Tidak| I["Masuk tahap Memproses -> Validasi Fakta -> Revalidasi Fokus"]
```

---

## 6. Dikte Bebas-Tangan (Hands-Free) dengan Debounce 250 ms

```mermaid
flowchart TD
    A["Tekan pintasan Hands-Free (Fn+Space) atau klik tombol di menu bar"] --> B{"Event ganda < 250 ms?"}
    B -->|Ya| C["Debounce: abaikan event kedua"]
    B -->|Tidak| D["Mulai sesi tanpa mencuri fokus jendela eksternal"]
    D --> E["HUD menampilkan tombol Selesai dan Esc Batal"]
    E --> F["Tekan pintasan lagi atau klik Selesai"]
    F --> G["Finalisasi satu rekaman utuh"]
```

---

## 7. Pembatalan (`Esc`), Mikrofon Bisu/Sunyi, Offline, dan Batas Anggaran

```mermaid
flowchart TD
    S["Aktivasi Dikte"] --> P{"Preflight"}
    P -->|"Cloud dipilih & Offline"| O1["Tutup mic; tampilkan Offline + tombol Beralih ke Lokal / Buka Memo"]
    P -->|"Anggaran BYO tercapai"| O2["Tutup mic; tampilkan Batas Anggaran Sukarela + link Pengaturan"]
    P -->|"Lolos Preflight"| R["Merekam"]
    R -->|"Tekan Esc / Klik Batal"| C1["Stop mic, hapus buffer RAM, batalkan callback terlambat -> Idle"]
    R -->|"RMS di bawah ambang sepanjang sesi"| M1["Tampilkan Suara tidak terdeteksi; nol penyisipan -> Idle"]
```

---

## 8. Batas Durasi Sesi (Peringatan 4m30s, Berhenti Otomatis 5m00s)

```mermaid
flowchart TD
    A["Sesi merekam mencapai 04:30"] --> B["HUD menampilkan lencana kuning: 00:30 tersisa"]
    B --> C{"Pengguna berhenti sebelum 05:00?"}
    C -->|Ya| D["Finalisasi normal (1 kali)"]
    C -->|Tidak, mencapai 05:00| E["Stop otomatis (guard 1x finish per sessionId)"]
    E --> F["Proses seluruh audio tertangkap -> Kartu Hasil / sisip bila aman"]
```

---

## 9. Penyisipan Berhasil, Gagal & Pemulihan, Perubahan Fokus, dan Blokir Kolom Aman

```mermaid
flowchart TD
    A["Hasil transkrip & pembersihan diterima"] --> B{"Gerbang Fakta Kritis & Kepercayaan lolos?"}
    B -->|Tidak| RC["Kartu Hasil Privat (Pilihan Rapikan vs Apa Adanya)"]
    B -->|Ya| C{"Target masih Aplikasi/Kolom yang sama?\nTidak Secure Input? Bukan Terminal/UIPI?"}
    C -->|Tidak| RC2["Fail-Closed: Aplikasi A & B tidak disentuh\nTampilkan Kartu Hasil ('Kolom berubah' / 'Kolom aman')"]
    C -->|Ya| D["Sisipkan teks polos (AX atau guarded clipboard paste)\nJANGAN pernah sintesis Enter"]
    D --> E{"Penyisipan terkonfirmasi?"}
    E -->|Ya| F["Set DeliverOnceGuard, tampilkan konfirmasi 1,5 dtk, hapus RAM audio"]
    E -->|"Gagal / Ambigu"| RC3["Tampilkan Kartu Hasil + instruksi periksa kolom + Salin / Coba Ulang"]
    RC --> ACT["Aksi eksplisit: Salin | Simpan ke Catatan | Simpan ke Memo | Coba Ulang"]
    RC2 --> ACT
    RC3 --> ACT
```

**Langkah rinci untuk 4 skenario kritis:**
1. **Penyisipan Berhasil (U13):** Teks muncul tepat sekali pada kursor; clipboard sebelumnya hanya dipulihkan jika `changeCount` tidak berubah; tombol `Enter` tidak pernah dikirim.
2. **Perubahan Fokus / Kolom Salah (U14):** Fokus di Aplikasi A -> dikte -> pengguna pindah ke Aplikasi B sebelum lepas atau saat memproses -> revalidasi mendeteksi perubahan PID/elemen -> teks tidak masuk ke A maupun B, melainkan muncul aman di Kartu Hasil privat.
3. **Blokir Kolom Aman & Terminal (U15):** Jika `IsSecureEventInputEnabled()` aktif, subrole adalah `AXSecureTextField`, atau aplikasi aktif masuk daftar terminal (`Terminal`, `iTerm2`, `Warp`, `PowerShell`, `cmd`), perekaman/penyisipan otomatis diblokir dan pengguna mendapat pesan jelas.
4. **Kegagalan Penyisipan & Retry Idempoten (U16, U17):** Jika jaringan putus saat memproses, audio tetap di RAM maks 120 detik; tombol `Coba Ulang` mengirim ulang dengan `sessionId` sama dan selalu masuk ke Kartu Hasil tanpa penghitungan ganda.

---

## 10. Mode `Rapikan` vs `Apa Adanya`, Ganti Bahasa, dan `Kamus Pribadi`

```mermaid
flowchart LR
    A["Pilih Bahasa (ID / EN / Bilingual) & Mode (Rapikan / Apa Adanya)"] --> B["Snapshot aturan dikunci saat sesi mulai"]
    B --> C["Kirim daftar istilah aktif dari Kamus Pribadi (jika penyedia mendukung)"]
    C --> D{"Mode"}
    D -->|Apa Adanya| E["Tanda baca dasar; pertahankan pengisi & koreksi lisan"]
    D -->|Rapikan| F["Hapus filler & frasa batal; jalankan Gerbang Fakta Kritis"]
    F --> G["Teks siap atau Kartu Tinjauan (tukar Rapikan/Apa Adanya)"]
```

**Alur `Kamus Pribadi` (U18):**
1. Buka tab `Kamus Pribadi` -> ketik istilah (mis. `Dara Maheswari`, `processInvoice`, `UNHAS`) -> klik `Tambah Istilah`.
2. Sistem menormalisasi huruf kecil dan spasi berlebih untuk menolak duplikat dengan pesan jelas.
3. Pengeditan atau penghapusan langsung berlaku pada sesi dikte berikutnya (bukan di tengah sesi aktif).

---

## 11. `Riwayat` Lokal, `Ruang Kerja`, dan Editor `Memo` Lokal (Disimpan ke Berkas `.md`)

```mermaid
flowchart TD
    subgraph Dictation["Dari Dikte atau Riwayat"]
        R1["Kartu Hasil / Baris Riwayat"] -->|"Klik Simpan ke Memo"| M0["Modal pilih Ruang Kerja tujuan"]
    end
    subgraph Workspace["Ruang Kerja & Memo Lokal"]
        W1["Pilih 1 dari 4 Folder Pastel Ruang Kerja (atau folder kustom)"] --> W2["Lihat daftar Kartu Metadata Memo (MMO-2026-001)"]
        W2 -->|"Klik Memo / Buat Memo Baru"| E1["Buka Editor Memo"]
        M0 --> E1
        E1 --> E2["Ketik atau klik 'Dikte ke Memo' langsung di kursor"]
        E2 --> E3["Isi Metadata Rapat, Peserta, dan Action Items"]
        E3 --> E4{"Aktifkan Kop Surat Resmi?"}
        E4 -->|Ya| E5["Isi Nomor Surat, Perihal, Penerima, Penanda Tangan (validasi YYYY-MM-DD)"]
        E4 -->|Tidak| E6["Autosave atomik ke ~/Documents/Nome/<workspace>/<id>-<slug>.md"]
        E5 --> E6
        E6 --> E7["Perbarui indeks SQLite FTS5 secara instan"]
        E7 --> E8["Ekspor ke Markdown (.md) atau HTML siap cetak"]
    end
```

**Langkah:**
1. Dari `Riwayat` (U19), pengguna dapat mencari berdasarkan teks/tanggal, menyalin, menghapus, mematikan pencatatan riwayat baru, atau mengklik `Simpan ke Memo`.
2. Di `Ruang Kerja`, 4 folder pastel khas `Nome.` memetakan langsung ke subdirektori di komputer Anda.
3. Di editor `Memo` (U20, N03-N05), setiap perubahan disimpan otomatis secara atomik ke file `.md` milik pengguna. Jika autosave gagal (mis. disk penuh/izin folder berubah), teks tetap di layar dengan tombol `Coba Simpan Ulang`. Menutup draf kosong tidak membuat file sampah.

---

## 12. Ekspor & Penghapusan Data Terlingkup, Pengaturan, dan Migrasi Pembaruan

```mermaid
flowchart TD
    A["Pengaturan -> Profil & Data"] --> B{"Aksi"}
    B -->|"Ekspor Data"| C["Pilih cakupan: Memo & Catatan (.md/.zip), Riwayat (.json/.md), Kamus (.json)"]
    C --> D["Tulis salinan ke lokasi pilihan pengguna"]
    B -->|"Hapus Data"| E["Pilih cakupan spesifik -> Modal konfirmasi menampilkan daftar konten terdampak"]
    E --> F["Hapus file/baris terkait + bersihkan indeks FTS5 segera"]
    B -->|"Periksa Pembaruan / Migrasi"| G["Jalankan migrasi berversi SQLite & frontmatter dalam transaksi"]
    G --> H{"Sukses?"}
    H -->|Ya| I["Simpan versi skema baru; semua Memo & Riwayat utuh"]
    H -->|Tidak| J["Rollback aman sebelum penulisan dilanjutkan + tampilkan info diagnostik"]
```

---

## 13. Varian Platform Windows (Perbedaan Spesifik dari macOS)

| Langkah / Alur | Perilaku macOS | Varian Windows |
| :--- | :--- | :--- |
| Instalasi & Keamanan | Paket `.dmg` / `.app`; Gatekeeper untuk build unsigned. | Installer NSIS `.exe` / paket `.zip` portable; panduan Microsoft Defender SmartScreen untuk build unsigned. |
| Entri Latar Belakang | Ikon di **Menu Bar** kanan atas (`NSMenu`/popover) dengan indikator rekam coral. | Ikon di **System Tray** kanan bawah taskbar dengan klik-kiri buka popover dan klik-kanan menu konteks (`Mulai Dikte`, `Buka Nome.`, `Memo Baru`, `Jeda Pintasan`, `Pengaturan`, `Keluar`). |
| Kontrol Jendela | Tombol lampu lalu lintas di kiri atas (`titleBarStyle: hiddenInset`). | Kontrol Minimize / Maximize / Close standar Windows di kanan atas. |
| Pintasan Bawaan | Tahan `Fn` (atau `Ctrl + Option`); hands-free `Fn + Space`. | Tahan `Ctrl + Win` (atau `Ctrl + Alt + Space` via `RegisterHotKey`); hands-free `Ctrl + Win + Space`. |
| Izin Sistem | Izin **Mikrofon** dan **Aksesibilitas** di System Settings -> Privacy & Security. | Izin **Mikrofon** di Windows Settings -> Privacy & security -> Microphone (`ms-settings:privacy-microphone`). Tidak memerlukan izin Aksesibilitas terpisah untuk aplikasi standar. |
| Penyisipan & Jendela Elevated (UIPI) | `AXUIElement` + guarded `Cmd + V` via `CGEvent`; blokir `IsSecureEventInputEnabled`. | UI Automation (`IUIAutomation`) + `SendInput` / guarded `Ctrl + V`; jika jendela target berjalan sebagai **Administrator (High Integrity)** sementara `Nome.` berjalan normal (Medium Integrity), **UIPI memblokir injeksi** -> fail-closed ke Kartu Hasil privat dengan banner *"Aplikasi target berjalan sebagai Administrator. Salin teks dari sini."* |
| Pembaca Layar | VoiceOver (`AXAnnouncement`). | Windows Narrator & NVDA (`aria-live="polite"` / `"assertive"`). |
