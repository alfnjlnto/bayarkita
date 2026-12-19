# BayarKita — Aplikasi Web Pembayaran Tagihan Multi-Layanan & Pengisian Pulsa

BayarKita adalah aplikasi web frontend **client-side** (tanpa backend server nyata) yang mensimulasikan proses pembayaran tagihan rutin masyarakat Indonesia, cicilan biaya kuliah/SPP, serta pengisian pulsa dan paket data. Proyek ini dirancang dengan pendekatan **mobile-first** (fokus tampilan mobile untuk NIM genap) menggunakan palet warna hijau/teal dan dilengkapi dukungan **Dark / Light Mode**.

**Identitas Pengembang:**
- **Nama:** Alfian Julianto
- **NIM:** 231011403454 (Genap — fokus tampilan Mobile)
- **Kelas:** 07TPLE018
- **Program Studi:** Teknik Informatika

---

## Cara Menjalankan Aplikasi

1. Unduh atau clone repositori proyek ini ke komputer.
2. Buka folder `uas pemrograman`.
3. Buka file `index.html` langsung di browser (Chrome, Edge, atau Firefox), **atau** jalankan melalui ekstensi **Live Server** di Visual Studio Code (`Open with Live Server`).
4. Pastikan koneksi internet aktif agar library eksternal via CDN (Tailwind CSS, Font Awesome 6, `qrcode.js`, `jsPDF`, dan `Chart.js`) dapat dimuat.

---

## Struktur Folder

```text
uas pemrograman/
├── index.html          # Struktur SPA (7 view, anti-flash dark mode, modal & toast)
├── css/
│   └── style.css       # Custom properties, mobile-first, dark mode & @media print
├── js/
│   ├── data.js         # Data dummy tagihan, SPP, kode tagihan, prefix HP, VA, teller & FAQ
│   ├── utils.js        # Formatter Rupiah/tanggal, validator regex, localStorage & export PDF
│   ├── ui.js           # Render dinamis, logo SVG provider, Chart.js, tema, FAQ & profil
│   └── app.js          # Routing SPA, state, toggle tema, timer QRIS 5 menit & edge case
├── screenshots/        # Dokumentasi tangkapan layar desktop & mobile
└── README.md           # Dokumentasi proyek
```

---

## Daftar Fitur yang Diimplementasikan

### Fitur Wajib
- **Navigasi SPA Responsif (Mobile-First):** *Bottom navigation bar* di layar mobile dengan *safe area* dan *top navbar* terpusat di tablet/desktop.
- **Beranda / Dashboard:** Ringkasan saldo simulasi (awal `Rp15.000.000`) dengan tombol sembunyikan/tampilkan dan reset saldo, grid quick access 4×2, promo banner, serta daftar transaksi terbaru.
- **Bayar Tagihan Umum:** Mendukung **Listrik PLN**, **Air PDAM**, **Internet**, dan **Seminar/Event** (khusus Seminar menerima kode alfanumerik 8–12 karakter) lengkap dengan rincian nama, alamat/event, periode, jatuh tempo, tagihan pokok, denda, dan total.
- **Biaya Kuliah / SPP (Fitur Unggulan):**
  - Pencarian via **NIM 12 digit** yang menampilkan 6–8 item cicilan per semester (tampil sebagai card di mobile dan tabel di desktop), status Lunas/Belum Lunas, checkbox multi-pilih, tombol Pilih Semua, dan hitung total otomatis.
  - Pencarian langsung via **Kode Tagihan** (contoh: `986248962486438`).
- **Pengisian Pulsa & Paket Data:** Grid 6 provider dengan logo SVG inline (**Telkomsel**, **XL Axiata**, **Indosat Ooredoo**, **Tri (3)**, **Smartfren**, **Axis**), deteksi otomatis provider dari 4 digit prefix nomor HP (`08`), validasi 10–13 digit, nominal pulsa Rp10.000–Rp200.000 + input custom (admin Rp1.500), 4 paket data populer, serta preview sebelum bayar.
- **3 Metode Pembayaran:**
  - **Virtual Account (BCA, BNI, Mandiri, BRI):** Nomor VA 14 digit dibuat otomatis sesuai kode awal bank (`3901`, `8277`, `8801`, `1260`), dapat diacak ulang atau diedit manual untuk uji validasi format, dilengkapi tombol salin dan instruksi transfer.
  - **QRIS:** QR code simulasi via `qrcode.js` lengkap dengan hitung mundur 5 menit (tombol bayar otomatis terkunci saat waktu habis).
  - **Teller / Kasir:** Kode pembayaran otomatis (`TKR-...`) beserta daftar lokasi/jam operasional simulasi.
- **Bukti Pembayaran / Struk:** Modal konfirmasi setelah loading state (jeda simulasi ~850–1200 ms) dengan fitur **Cetak Struk** (`window.print()` + CSS `@media print`) dan **Download PDF** (`jsPDF`).
- **Riwayat Transaksi:** Tersimpan di `localStorage`, dilengkapi pencarian kata kunci, filter kategori, dan tombol hapus semua riwayat (sekaligus mereset status tagihan demo agar bisa diuji ulang).
- **Penanganan Edge Case:** NIM tidak terdaftar, membayar tagihan yang sudah lunas, nomor HP tidak valid, format Virtual Account tidak sesuai, klik bayar tanpa memilih metode pembayaran, saldo simulasi tidak mencukupi, QRIS kedaluwarsa, serta clear history.

### Fitur Nilai Tambah
- **Dark / Light Mode Toggle:** Tersedia di header desktop dan hero beranda mobile, dilengkapi script anti-flash agar layar tidak berkedip saat refresh, disimpan di `localStorage`, area QRIS dan hasil cetak struk tetap berlatar putih agar mudah dipindai/dicetak, serta warna grafik `Chart.js` ikut menyesuaikan tema.
- **Statistik Pengeluaran (`Chart.js`):** Grafik doughnut distribusi pengeluaran per kategori pada halaman Riwayat Transaksi.
- **Profil Pengguna & Fake Login:** Data akun tersimpan di `localStorage`, mendukung edit profil (nama, NIM, kelas, email), logout, dan login simulasi.
- **Halaman Bantuan & FAQ:** Accordion interaktif dan daftar kode demo siap salin.
- **Aksesibilitas (ARIA & Keyboard):** Semantic HTML, *skip link*, atribut `aria-current`, `aria-selected`, `aria-pressed`, `aria-expanded`, `aria-live` untuk toast, penutupan modal lewat tombol `Escape`, serta dukungan `prefers-reduced-motion`.

---

## Penyimpanan LocalStorage

| Key | Isi Data |
|---|---|
| `bayarkita_balance` | Saldo simulasi pengguna |
| `bayarkita_transactions` | Daftar histori transaksi yang berhasil dibayar |
| `bayarkita_paid_refs` | Penanda tagihan yang sudah lunas agar status bertahan setelah refresh |
| `bayarkita_user` | Data profil dan status login simulasi |
| `bayarkita_theme` | Preferensi tema tampilan (`light` atau `dark`) |

---

## Data Simulasi (Demo)

| Layanan | Contoh ID / Kode | Keterangan |
|---|---|---|
| Listrik PLN | `512345678901` – `512345678904` | Belum lunas (`512345678902` & `512345678904` ada denda) |
| Listrik PLN | `512345678905` | Sudah lunas (uji edge case) |
| Air PDAM | `80123456`, `80123457` | Belum lunas (`80123458` sudah lunas) |
| Internet | `122334455661` – `122334455663` | IndiHome, Biznet Home, MyRepublic |
| Seminar/Event | `SEM202601`, `TECH2026A`, `CYBER2026` | Format alfanumerik (8–12 karakter) |
| NIM SPP | `231011403454` | Alfian Julianto (7 item: 2 lunas, 5 belum lunas) |
| NIM SPP | `231011401001` | Siti Rahma (6 item: 3 lunas, 3 belum lunas) |
| NIM SPP | `231011401002` | Dimas Saputra (8 item: 1 lunas, 7 belum lunas) |
| Kode Tagihan | `986248962486438` | Tagihan UTS — Semester 20252 (Belum Lunas) |
| Kode Tagihan | `986248962486439` | Tagihan UAS — Semester 20252 (Belum Lunas) |
| Kode Tagihan | `986248962486440` | Tagihan Herregistrasi — Semester 20252 (Lunas) |
| Prefix HP | `0812` (TSEL), `0818` (XL), `0857` (IM3), `0896` (3), `0882` (SF), `0838` (AXIS) | Deteksi otomatis 6 provider |
| Akun Demo | `alfian.julianto@bayarkita.demo` | Password bebas minimal 6 karakter saat login ulang |

---

## Teknologi yang Digunakan

- **Core:** HTML5, CSS3 (Flexbox, Grid, Custom Properties, `@media print`), Vanilla JavaScript (ES6+), `localStorage`
- **CDN Libraries:** Tailwind CSS v3, Font Awesome 6, `qrcode.js`, `jsPDF`, `Chart.js`

---

## Tangkapan Layar

### Dashboard & QRIS

| Dashboard Desktop | Dashboard Mobile | QRIS & Countdown Timer |
|---|---|---|
| ![Dashboard Web](screenshots/dashboard%20web.png) | ![Dashboard Mobile](screenshots/dashboard%20mobile.png) | ![QRIS](screenshots/qris.png) |

### Dark Mode

| Dark Mode Desktop | Dark Mode Mobile |
|---|---|
| ![Web Dark Mode](screenshots/web%20dark.png) | ![Mobile Dark Mode](screenshots/mobile%20dark.png) |

## Link Demo & Video Tutorial

- **Repository GitHub:** Tambahkan URL repositori publik di akun GitHub `alfnjlnto` setelah di-push.
- **Link Demo (GitHub Pages / Netlify):** Tambahkan URL deployment aktif setelah proses hosting selesai.
- **Video Tutorial (YouTube, maks. 5 menit):** Tambahkan URL video demo penggunaan aplikasi setelah diunggah.

---

## Catatan Penting

Seluruh fitur pembayaran, saldo, kode VA, QRIS, kode teller, dan login pada aplikasi **BayarKita** bersifat simulasi di sisi klien untuk keperluan tugas akademik. Tidak ada uang sungguhan maupun koneksi ke database/API eksternal.