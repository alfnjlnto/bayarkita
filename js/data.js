/**
 * data.js — Data simulasi (client-side) untuk aplikasi BayarKita.
 * Semua data pelanggan, tagihan, transaksi, bank, dan lokasi di bawah
 * bersifat fiktif / dummy khusus untuk keperluan demo tugas.
 */

// 1. Konfigurasi Umum & Akun Default (Fake Login)
const INITIAL_BALANCE = 15000000; // Saldo awal simulasi: Rp15.000.000
const ADMIN_FEE_PULSA = 1500;     // Biaya admin pulsa reguler / custom

const DEFAULT_USER = {
  name: "Alfian Julianto",
  nim: "231011403454",
  className: "07TPLE018",
  email: "alfian.julianto@bayarkita.demo",
  isLoggedIn: true,
};

// 2. Data Tagihan Umum (5 PLN, 3 PDAM, 3 Internet, 3 Seminar/Event)
const billData = {
  pln: {
    "512345678901": {
      name: "Budi Santoso",
      address: "Jl. Melati No. 12, Sukahati, Cibinong",
      tariff: "R1 / 1300 VA",
      period: "Desember 2026",
      baseAmount: 245000,
      penalty: 0,
      dueDate: "2026-12-20",
      status: "unpaid",
    },
    "512345678902": {
      name: "Siti Aminah",
      address: "Perum Puri Nirwana Blok B4, Bogor",
      tariff: "R1 / 2200 VA",
      period: "Desember 2026",
      baseAmount: 485000,
      penalty: 15000,
      dueDate: "2026-12-20",
      status: "unpaid",
    },
    "512345678903": {
      name: "Hendra Wijaya",
      address: "Jl. Pemda No. 45, Cibinong",
      tariff: "R1 / 900 VA",
      period: "Desember 2026",
      baseAmount: 138000,
      penalty: 0,
      dueDate: "2026-12-20",
      status: "unpaid",
    },
    "512345678904": {
      name: "Rina Marlina",
      address: "Jl. Raya Jakarta-Bogor KM 42",
      tariff: "B1 / 3500 VA",
      period: "Desember 2026",
      baseAmount: 790000,
      penalty: 25000,
      dueDate: "2026-12-20",
      status: "unpaid",
    },
    "512345678905": {
      name: "Dedi Kurniawan",
      address: "Komp. Graha Pakansari No. 8",
      tariff: "R1 / 1300 VA",
      period: "November 2026",
      baseAmount: 212000,
      penalty: 0,
      dueDate: "2026-11-20",
      status: "paid", // Contoh tagihan sudah lunas (uji edge case)
    },
  },

  pdam: {
    "80123456": {
      name: "Ahmad Fauzi",
      address: "Jl. KSR Dadi Kusmayadi No. 19",
      area: "PDAM Tirta Kahuripan — Cibinong",
      usage: "18 m³",
      period: "Desember 2026",
      baseAmount: 96500,
      penalty: 0,
      dueDate: "2026-12-25",
      status: "unpaid",
    },
    "80123457": {
      name: "Dewi Lestari",
      address: "Perum Bumi Sentosa Blok C2",
      area: "PDAM Tirta Kahuripan — Sukahati",
      usage: "27 m³",
      period: "Desember 2026",
      baseAmount: 148000,
      penalty: 10000,
      dueDate: "2026-12-25",
      status: "unpaid",
    },
    "80123458": {
      name: "Taufik Hidayat",
      address: "Jl. Tegar Beriman No. 77",
      area: "PDAM Tirta Kahuripan — Cibinong",
      usage: "14 m³",
      period: "November 2026",
      baseAmount: 72000,
      penalty: 0,
      dueDate: "2026-11-25",
      status: "paid", // Contoh tagihan sudah lunas (uji edge case)
    },
  },

  internet: {
    "122334455661": {
      name: "Alfian Julianto",
      address: "Jl. Sukahati Raya No. 10, Bogor",
      provider: "IndiHome Fiber",
      package: "Internet 50 Mbps + WiFi",
      period: "Desember 2026",
      baseAmount: 315000,
      penalty: 0,
      dueDate: "2026-12-20",
      status: "unpaid",
    },
    "122334455662": {
      name: "Nadia Putri",
      address: "Apt. Kalibata City Tower D Lt. 9",
      provider: "Biznet Home",
      package: "Biznet Home Internet 100 Mbps",
      period: "Desember 2026",
      baseAmount: 375000,
      penalty: 15000,
      dueDate: "2026-12-18",
      status: "unpaid",
    },
    "122334455663": {
      name: "Rizky Pratama",
      address: "Jl. Margonda Raya No. 201, Depok",
      provider: "MyRepublic",
      package: "Nova 100 Mbps",
      period: "Desember 2026",
      baseAmount: 335000,
      penalty: 0,
      dueDate: "2026-12-22",
      status: "unpaid",
    },
  },

  // Khusus kategori Seminar/Event: ID mendukung format alfanumerik (8–12 karakter)
  seminar: {
    "SEM202601": {
      name: "Alfian Julianto",
      address: "Seminar Nasional AI & Web Modern 2026",
      provider: "Himpunan Teknik Informatika",
      period: "27 Desember 2026 • Auditorium",
      baseAmount: 75000,
      penalty: 0,
      dueDate: "2026-12-26",
      status: "unpaid",
    },
    "TECH2026A": {
      name: "Putri Maharani",
      address: "Workshop UI/UX Mobile-First dengan Tailwind",
      provider: "TechCommunity ID",
      period: "10 Januari 2027 • Online Zoom",
      baseAmount: 120000,
      penalty: 0,
      dueDate: "2027-01-08",
      status: "unpaid",
    },
    "CYBER2026": {
      name: "Fajar Nugroho",
      address: "Bootcamp Pengantar Cyber Security",
      provider: "IDDev Academy",
      period: "17 Januari 2027 • Hybrid",
      baseAmount: 150000,
      penalty: 0,
      dueDate: "2027-01-15",
      status: "unpaid",
    },
  },
};

// 3. Data Biaya Kuliah / SPP berdasarkan NIM (3 NIM, masing-masing 6–8 cicilan)
const sppStudents = {
  "231011403454": {
    name: "Alfian Julianto",
    major: "Teknik Informatika",
    className: "07TPLE018",
    semesterLabel: "Ganjil 2025/2026",
    bills: [
      { id: "spp-1", desc: "SPP Semester Ganjil 2025/2026 - Cicilan ke-1", semester: "20251", amount: 500000, dueDate: "2025-09-10", status: "paid" },
      { id: "spp-2", desc: "SPP Semester Ganjil 2025/2026 - Cicilan ke-2", semester: "20251", amount: 500000, dueDate: "2025-10-10", status: "paid" },
      { id: "spp-3", desc: "SPP Semester Ganjil 2025/2026 - Cicilan ke-3", semester: "20251", amount: 500000, dueDate: "2025-11-10", status: "unpaid" },
      { id: "spp-4", desc: "Biaya Ujian Tengah Semester (UTS)", semester: "20251", amount: 350000, dueDate: "2025-11-15", status: "unpaid" },
      { id: "spp-5", desc: "SPP Semester Ganjil 2025/2026 - Cicilan ke-4", semester: "20251", amount: 500000, dueDate: "2025-12-10", status: "unpaid" },
      { id: "spp-6", desc: "SPP Semester Ganjil 2025/2026 - Cicilan ke-5", semester: "20251", amount: 500000, dueDate: "2026-01-10", status: "unpaid" },
      { id: "spp-7", desc: "Biaya Ujian Akhir Semester (UAS)", semester: "20251", amount: 350000, dueDate: "2026-01-20", status: "unpaid" },
    ],
  },
  "231011401001": {
    name: "Siti Rahma",
    major: "Teknik Informatika",
    className: "07TPLE018",
    semesterLabel: "Ganjil 2025/2026",
    bills: [
      { id: "sr-1", desc: "SPP Semester Ganjil 2025/2026 - Cicilan ke-1", semester: "20251", amount: 450000, dueDate: "2025-09-10", status: "paid" },
      { id: "sr-2", desc: "SPP Semester Ganjil 2025/2026 - Cicilan ke-2", semester: "20251", amount: 450000, dueDate: "2025-10-10", status: "paid" },
      { id: "sr-3", desc: "SPP Semester Ganjil 2025/2026 - Cicilan ke-3", semester: "20251", amount: 450000, dueDate: "2025-11-10", status: "paid" },
      { id: "sr-4", desc: "Biaya Praktikum Pemrograman Web", semester: "20251", amount: 250000, dueDate: "2025-11-25", status: "unpaid" },
      { id: "sr-5", desc: "SPP Semester Ganjil 2025/2026 - Cicilan ke-4", semester: "20251", amount: 450000, dueDate: "2025-12-10", status: "unpaid" },
      { id: "sr-6", desc: "Biaya Ujian Akhir Semester (UAS)", semester: "20251", amount: 350000, dueDate: "2026-01-20", status: "unpaid" },
    ],
  },
  "231011401002": {
    name: "Dimas Saputra",
    major: "Sistem Informasi",
    className: "07SIFE002",
    semesterLabel: "Genap 2025/2026",
    bills: [
      { id: "ds-1", desc: "SPP Semester Genap 2025/2026 - Cicilan ke-1", semester: "20252", amount: 550000, dueDate: "2026-02-10", status: "paid" },
      { id: "ds-2", desc: "SPP Semester Genap 2025/2026 - Cicilan ke-2", semester: "20252", amount: 550000, dueDate: "2026-03-10", status: "unpaid" },
      { id: "ds-3", desc: "SPP Semester Genap 2025/2026 - Cicilan ke-3", semester: "20252", amount: 550000, dueDate: "2026-04-10", status: "unpaid" },
      { id: "ds-4", desc: "Biaya Ujian Tengah Semester (UTS)", semester: "20252", amount: 400000, dueDate: "2026-04-15", status: "unpaid" },
      { id: "ds-5", desc: "SPP Semester Genap 2025/2026 - Cicilan ke-4", semester: "20252", amount: 550000, dueDate: "2026-05-10", status: "unpaid" },
      { id: "ds-6", desc: "Biaya Kemahasiswaan & Perpustakaan", semester: "20252", amount: 150000, dueDate: "2026-05-20", status: "unpaid" },
      { id: "ds-7", desc: "SPP Semester Genap 2025/2026 - Cicilan ke-5", semester: "20252", amount: 550000, dueDate: "2026-06-10", status: "unpaid" },
      { id: "ds-8", desc: "Biaya Ujian Akhir Semester (UAS)", semester: "20252", amount: 400000, dueDate: "2026-06-25", status: "unpaid" },
    ],
  },
};

// 4. Pencarian Langsung via Kode Tagihan Kuliah (termasuk contoh 986248962486438)
const sppBillCodes = {
  "986248962486438": {
    code: "986248962486438",
    nim: "231011403454",
    studentName: "Alfian Julianto",
    desc: "Tagihan UTS",
    semester: "20252",
    amount: 450000,
    dueDate: "2026-04-20",
    status: "unpaid",
  },
  "986248962486439": {
    code: "986248962486439",
    nim: "231011401001",
    studentName: "Siti Rahma",
    desc: "Tagihan UAS",
    semester: "20252",
    amount: 450000,
    dueDate: "2026-06-25",
    status: "unpaid",
  },
  "986248962486440": {
    code: "986248962486440",
    nim: "231011401002",
    studentName: "Dimas Saputra",
    desc: "Tagihan Herregistrasi",
    semester: "20252",
    amount: 300000,
    dueDate: "2026-02-05",
    status: "paid",
  },
};

// 5. Data 6 Provider Seluler & Mapping Prefix Nomor HP (tanpa tumpang tindih)
const providers = [
  {
    id: "telkomsel",
    name: "Telkomsel",
    shortName: "TSEL",
    color: "#dc2626",
    bgSoft: "#fef2f2",
    prefixes: ["0811", "0812", "0813", "0821", "0822", "0823", "0851", "0852", "0853"],
  },
  {
    id: "xl",
    name: "XL Axiata",
    shortName: "XL",
    color: "#1d4ed8",
    bgSoft: "#eff6ff",
    prefixes: ["0817", "0818", "0819", "0859", "0877", "0878"],
  },
  {
    id: "indosat",
    name: "Indosat Ooredoo",
    shortName: "IM3",
    color: "#ca8a04",
    bgSoft: "#fefce8",
    prefixes: ["0814", "0815", "0816", "0855", "0856", "0857", "0858"],
  },
  {
    id: "tri",
    name: "Tri (3)",
    shortName: "3",
    color: "#7e22ce",
    bgSoft: "#faf5ff",
    prefixes: ["0895", "0896", "0897", "0898", "0899"],
  },
  {
    id: "smartfren",
    name: "Smartfren",
    shortName: "SF",
    color: "#be123c",
    bgSoft: "#fff1f2",
    prefixes: ["0881", "0882", "0883", "0884", "0885", "0886", "0887", "0888", "0889"],
  },
  {
    id: "axis",
    name: "Axis",
    shortName: "AXIS",
    color: "#9333ea",
    bgSoft: "#faf5ff",
    prefixes: ["0831", "0832", "0833", "0838"],
  },
];

// Nominal Pulsa Wajib + harga sudah termasuk biaya admin Rp1.500
const pulsaNominals = [
  { amount: 10000, price: 11500 },
  { amount: 25000, price: 26500 },
  { amount: 50000, price: 51500 },
  { amount: 100000, price: 101500 },
  { amount: 200000, price: 201500 },
];

// Paket Data Populer
const dataPackages = [
  { id: "pkg-1", name: "Harian Hemat 3 GB", detail: "3 GB All Network • 3 Hari", price: 15000 },
  { id: "pkg-2", name: "Mingguan Turbo 10 GB", detail: "10 GB Utama + Apps • 7 Hari", price: 32000 },
  { id: "pkg-3", name: "Bulanan Combo 25 GB", detail: "25 GB Utama • 30 Hari", price: 78000 },
  { id: "pkg-4", name: "Bulanan Max 50 GB", detail: "50 GB Utama + Nelpon • 30 Hari", price: 125000 },
];

// 6. Opsi Bank untuk Virtual Account (4 digit prefix + 10 digit acak = 14 digit)
const bankOptions = [
  {
    id: "bca",
    name: "BCA",
    prefix: "3901",
    steps: [
      "Buka aplikasi myBCA atau BCA mobile.",
      "Pilih menu Transfer > BCA Virtual Account.",
      "Masukkan nomor VA di atas dan periksa detail tagihan.",
      "Konfirmasi nominal lalu masukkan PIN.",
    ],
  },
  {
    id: "bni",
    name: "BNI",
    prefix: "8277",
    steps: [
      "Buka aplikasi wondr / BNI Mobile Banking.",
      "Pilih Transfer > Virtual Account Billing.",
      "Masukkan nomor VA di atas.",
      "Periksa tagihan lalu konfirmasi dengan Password Transaksi.",
    ],
  },
  {
    id: "mandiri",
    name: "Mandiri",
    prefix: "8801",
    steps: [
      "Buka aplikasi Livin' by Mandiri.",
      "Pilih menu Bayar > Multipayment.",
      "Cari 'BayarKita' lalu masukkan nomor VA.",
      "Konfirmasi detail dan masukkan PIN Livin'.",
    ],
  },
  {
    id: "bri",
    name: "BRI",
    prefix: "1260",
    steps: [
      "Buka aplikasi BRImo.",
      "Pilih menu BRIVA > Pembayaran Baru.",
      "Masukkan nomor VA di atas.",
      "Cek nominal lalu konfirmasi dengan PIN BRImo.",
    ],
  },
];

// 7. Lokasi Pembayaran Teller / Kasir (Simulasi)
const tellerLocations = [
  {
    name: "Loket BayarKita Cibinong City",
    address: "Jl. Tegar Beriman No. 1, Cibinong, Bogor",
    hours: "08.00 – 20.00 WIB",
  },
  {
    name: "Gerai Mitra Kampus Utama",
    address: "Gedung Layanan Mahasiswa Lt. 1",
    hours: "08.00 – 16.00 WIB",
  },
  {
    name: "Indomaret / Alfamart Terdekat",
    address: "Seluruh cabang bertanda BayarKita / PPOB",
    hours: "Buka 24 Jam",
  },
];

// 8. Data Bantuan / FAQ & Pintasan Kode Demo Siap Salin
const FAQ_ITEMS = [
  {
    q: "Apakah transaksi di BayarKita memakai uang sungguhan?",
    a: "Tidak. Seluruh proses pembayaran, saldo, Virtual Account, QRIS, dan kode teller berjalan di sisi klien (simulasi frontend) tanpa koneksi ke bank maupun backend server nyata.",
  },
  {
    q: "Di mana data transaksi dan profil disimpan?",
    a: "Seluruh data tersimpan di LocalStorage browser kamu. Saat halaman di-refresh, saldo simulasi, riwayat transaksi, status lunas tagihan, dan perubahan profil tetap tersimpan.",
  },
  {
    q: "Bagaimana cara membayar beberapa cicilan SPP sekaligus?",
    a: "Buka menu SPP → masukkan NIM 12 digit (contoh: 231011403454) → centang beberapa cicilan yang berstatus Belum Lunas. Total tagihan otomatis terhitung pada bar checkout di bawah.",
  },
  {
    q: "Apakah nomor Virtual Account bisa diuji validasinya?",
    a: "Ya. Nomor VA 14 digit dibuat otomatis sesuai kode awal bank (BCA 3901, BNI 8277, Mandiri 8801, BRI 1260), tetapi bisa diedit manual atau diacak ulang untuk menguji validasi format.",
  },
  {
    q: "Bagaimana cara mencetak atau menyimpan struk PDF?",
    a: "Setelah pembayaran berhasil (atau lewat tombol Struk di halaman Riwayat), pilih Cetak Struk untuk membuka dialog print browser atau Download PDF untuk mengunduh file struk.",
  },
  {
    q: "Bagaimana cara mengulang demo tagihan yang sudah lunas?",
    a: "Masuk ke menu Riwayat lalu tekan tombol Hapus Semua Riwayat agar status tagihan demo kembali ke awal. Gunakan tombol Isi Saldo di Beranda untuk mengembalikan saldo ke Rp15.000.000.",
  },
];

const DEMO_COPY_CODES = [
  { label: "PLN (Belum Lunas)", code: "512345678901" },
  { label: "PLN (Ada Denda)", code: "512345678902" },
  { label: "PLN (Sudah Lunas)", code: "512345678905" },
  { label: "PDAM (Belum Lunas)", code: "80123456" },
  { label: "Internet (IndiHome)", code: "122334455661" },
  { label: "Seminar (Alfanumerik)", code: "SEM202601" },
  { label: "NIM SPP (Alfian)", code: "231011403454" },
  { label: "Kode Tagihan UTS", code: "986248962486438" },
  { label: "HP Telkomsel", code: "081234567890" },
  { label: "HP XL Axiata", code: "081834567890" },
];