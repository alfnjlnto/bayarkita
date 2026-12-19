/**
 * utils.js — Kumpulan helper function untuk aplikasi BayarKita.
 * Mencakup format data, generator kode, validasi form ketat,
 * manajemen state localStorage (saldo, transaksi, user, tema),
 * notifikasi toast, loading state, & export PDF struk.
 */

const STORAGE_KEYS = {
  balance: 'bayarkita_balance',
  transactions: 'bayarkita_transactions',
  paidRefs: 'bayarkita_paid_refs',
  user: 'bayarkita_user',
  theme: 'bayarkita_theme',
};

// ============================================================
// 1. FORMATTER & KEAMANAN TEKS
// ============================================================

/**
 * Format angka menjadi Rupiah tanpa spasi/desimal, contoh: 245000 -> "Rp245.000"
 */
function formatRupiah(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return 'Rp0';
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })
    .format(num)
    .replace(/\s/g, '');
}

/**
 * Format tanggal "YYYY-MM-DD" ke format Indonesia, contoh: "20 Desember 2026"
 */
function formatDateID(dateStr) {
  if (!dateStr) return '-';
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(parsed);
}

/**
 * Format timestamp ISO untuk struk & riwayat transaksi
 */
function formatDateTimeID(isoStr) {
  if (!isoStr) return '-';
  const parsed = new Date(isoStr);
  if (Number.isNaN(parsed.getTime())) return isoStr;
  const formatted = new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(parsed);
  return `${formatted} WIB`;
}

/**
 * Ambil maksimal 2 huruf inisial dari nama untuk avatar profil
 */
function getInitials(name) {
  const parts = String(name ?? '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!parts.length) return 'BK';
  return parts
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();
}

/**
 * Mencegah injeksi HTML saat merender teks dinamis via innerHTML
 */
function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// ============================================================
// 2. GENERATOR KODE TRANSAKSI, VA, QRIS & TELLER
// ============================================================

function generateTrxId() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = String(Math.floor(1000 + Math.random() * 9000));
  return `BK-${y}${m}${d}-${rand}`;
}

/**
 * Generate nomor Virtual Account 14 digit: prefix bank + digit acak
 */
function generateVA(bankPrefix = '8801') {
  const prefix = String(bankPrefix).replace(/\D/g, '');
  const randomLength = Math.max(0, 14 - prefix.length);
  let randomDigits = '';
  for (let i = 0; i < randomLength; i++) {
    randomDigits += Math.floor(Math.random() * 10);
  }
  return `${prefix}${randomDigits}`;
}

function generateTellerCode() {
  const num = Math.floor(10000000 + Math.random() * 90000000);
  return `TKR-${num}`;
}

function generateQRISPayload(trxRef, amount) {
  return `BAYARKITA-QRIS|REF=${trxRef}|AMT=${Number(amount) || 0}|MODE=DEMO`;
}

// ============================================================
// 3. VALIDASI INPUT & DETEKSI PROVIDER
// ============================================================

/**
 * Validasi nomor pelanggan tagihan umum:
 * - PLN / PDAM / Internet: 8–12 digit angka
 * - Seminar / Event: 8–12 karakter alfanumerik (otomatis huruf besar)
 */
function validateBillId(category, rawValue) {
  const trimmed = String(rawValue ?? '').trim();
  if (!trimmed) {
    return { valid: false, value: '', error: 'Nomor pelanggan / referensi wajib diisi.' };
  }

  if (category === 'seminar') {
    const normalized = trimmed.toUpperCase();
    if (!/^[A-Z0-9]{8,12}$/.test(normalized)) {
      return {
        valid: false,
        value: normalized,
        error: 'Kode registrasi seminar harus 8–12 karakter huruf/angka tanpa spasi.',
      };
    }
    return { valid: true, value: normalized, error: '' };
  }

  if (!/^\d+$/.test(trimmed)) {
    return { valid: false, value: trimmed, error: 'Nomor pelanggan hanya boleh berisi angka.' };
  }
  if (trimmed.length < 8 || trimmed.length > 12) {
    return { valid: false, value: trimmed, error: 'Nomor pelanggan harus terdiri dari 8–12 digit angka.' };
  }
  return { valid: true, value: trimmed, error: '' };
}

/**
 * Validasi NIM: wajib tepat 12 digit angka
 */
function validateNIM(rawValue) {
  const trimmed = String(rawValue ?? '').trim();
  if (!trimmed) {
    return { valid: false, value: '', error: 'NIM wajib diisi.' };
  }
  if (!/^\d{12}$/.test(trimmed)) {
    return { valid: false, value: trimmed, error: 'Format NIM tidak valid. Masukkan tepat 12 digit angka.' };
  }
  return { valid: true, value: trimmed, error: '' };
}

/**
 * Validasi Kode Tagihan Kuliah (contoh: 986248962486438)
 */
function validateBillCode(rawValue) {
  const trimmed = String(rawValue ?? '').trim();
  if (!trimmed) {
    return { valid: false, value: '', error: 'Nomor / Kode Tagihan wajib diisi.' };
  }
  if (!/^\d{8,20}$/.test(trimmed)) {
    return { valid: false, value: trimmed, error: 'Kode tagihan harus berupa 8–20 digit angka.' };
  }
  return { valid: true, value: trimmed, error: '' };
}

/**
 * Validasi Nomor HP: 10–13 digit dan wajib diawali "08"
 */
function validatePhone(rawValue) {
  const cleaned = String(rawValue ?? '').replace(/[\s-]/g, '');
  if (!cleaned) {
    return { valid: false, value: '', error: 'Nomor handphone wajib diisi.' };
  }
  if (!/^\d+$/.test(cleaned)) {
    return { valid: false, value: cleaned, error: 'Nomor HP hanya boleh berisi angka.' };
  }
  if (!cleaned.startsWith('08')) {
    return { valid: false, value: cleaned, error: 'Nomor HP harus diawali dengan 08.' };
  }
  if (cleaned.length < 10 || cleaned.length > 13) {
    return { valid: false, value: cleaned, error: 'Panjang nomor HP harus 10–13 digit.' };
  }
  return { valid: true, value: cleaned, error: '' };
}

/**
 * Validasi nominal custom pulsa (Rp10.000 – Rp1.000.000)
 */
function validateCustomAmount(rawValue) {
  const num = Number(rawValue);
  if (rawValue === '' || rawValue === null || !Number.isFinite(num)) {
    return { valid: false, value: 0, error: 'Masukkan nominal angka yang valid.' };
  }
  if (num < 10000 || num > 1000000) {
    return { valid: false, value: num, error: 'Nominal custom harus antara Rp10.000 hingga Rp1.000.000.' };
  }
  return { valid: true, value: Math.round(num), error: '' };
}

/**
 * Validasi format Virtual Account: wajib 14 digit angka & sesuai prefix bank
 */
function validateVA(rawValue, bankPrefix = '') {
  const cleaned = String(rawValue ?? '').replace(/[\s-]/g, '');
  if (!cleaned) {
    return { valid: false, value: '', error: 'Nomor Virtual Account wajib diisi.' };
  }
  if (!/^\d+$/.test(cleaned)) {
    return { valid: false, value: cleaned, error: 'Nomor VA hanya boleh berisi angka.' };
  }
  if (bankPrefix && !cleaned.startsWith(bankPrefix)) {
    return {
      valid: false,
      value: cleaned,
      error: `Nomor VA bank ini harus diawali kode ${bankPrefix}.`,
    };
  }
  if (cleaned.length !== 14) {
    return {
      valid: false,
      value: cleaned,
      error: 'Format Nomor VA harus tepat 14 digit angka.',
    };
  }
  return { valid: true, value: cleaned, error: '' };
}

/**
 * Validasi email sederhana untuk profil & login simulasi
 */
function validateEmail(rawValue) {
  const trimmed = String(rawValue ?? '').trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
}

/**
 * Deteksi otomatis provider dari 4 digit prefix nomor HP
 */
function detectProvider(phone) {
  const cleaned = String(phone ?? '').replace(/\D/g, '');
  if (cleaned.length < 4 || typeof providers === 'undefined') return null;
  const prefix = cleaned.slice(0, 4);
  return providers.find((item) => item.prefixes.includes(prefix)) || null;
}

// ============================================================
// 4. MANAJEMEN STATE DI LOCALSTORAGE
// ============================================================

function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (err) {
    console.warn(`Gagal membaca localStorage [${key}]:`, err);
    return fallback;
  }
}

function writeJSON(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify(data));
    return true;
  } catch (err) {
    console.warn(`Gagal menyimpan localStorage [${key}]:`, err);
    return false;
  }
}

// --- Saldo Simulasi ---
function getBalance() {
  const saved = readJSON(STORAGE_KEYS.balance, null);
  if (typeof saved === 'number' && Number.isFinite(saved)) {
    return saved;
  }
  writeJSON(STORAGE_KEYS.balance, INITIAL_BALANCE);
  return INITIAL_BALANCE;
}

function setBalance(amount) {
  const safeAmount = Math.max(0, Math.round(Number(amount) || 0));
  writeJSON(STORAGE_KEYS.balance, safeAmount);
  return safeAmount;
}

function resetBalance() {
  return setBalance(INITIAL_BALANCE);
}

// --- Riwayat Transaksi ---
function getTransactions() {
  const list = readJSON(STORAGE_KEYS.transactions, []);
  return Array.isArray(list) ? list : [];
}

function saveTransaction(trx) {
  const list = getTransactions();
  list.unshift(trx); // Transaksi terbaru selalu di paling atas
  writeJSON(STORAGE_KEYS.transactions, list);
  return list;
}

function clearTransactions() {
  writeJSON(STORAGE_KEYS.transactions, []);
}

// --- Penanda Tagihan yang Sudah Lunas ---
function getPaidRefs() {
  const list = readJSON(STORAGE_KEYS.paidRefs, []);
  return Array.isArray(list) ? list : [];
}

function savePaidRef(refKey) {
  if (!refKey) return;
  const refs = getPaidRefs();
  if (!refs.includes(refKey)) {
    refs.push(refKey);
    writeJSON(STORAGE_KEYS.paidRefs, refs);
  }
}

function isRefPaid(refKey) {
  return getPaidRefs().includes(refKey);
}

function clearPaidRefs() {
  writeJSON(STORAGE_KEYS.paidRefs, []);
}

// --- Data User / Fake Login ---
function getUser() {
  const fallback =
    typeof DEFAULT_USER !== 'undefined'
      ? DEFAULT_USER
      : {
          name: 'Alfian Julianto',
          nim: '231011403454',
          className: '07TPLE018',
          email: 'alfian.julianto@bayarkita.demo',
          isLoggedIn: true,
        };

  const saved = readJSON(STORAGE_KEYS.user, null);
  if (saved && typeof saved === 'object') {
    return { ...fallback, ...saved };
  }
  writeJSON(STORAGE_KEYS.user, fallback);
  return { ...fallback };
}

function saveUser(updates = {}) {
  const next = { ...getUser(), ...updates };
  writeJSON(STORAGE_KEYS.user, next);
  return next;
}

function logoutUser() {
  return saveUser({ isLoggedIn: false });
}

// --- Preferensi Tema (Light / Dark Mode) ---
function getTheme() {
  try {
    return localStorage.getItem(STORAGE_KEYS.theme) === 'dark' ? 'dark' : 'light';
  } catch (err) {
    return 'light';
  }
}

function setTheme(theme) {
  const safeTheme = theme === 'dark' ? 'dark' : 'light';
  try {
    localStorage.setItem(STORAGE_KEYS.theme, safeTheme);
  } catch (err) {
    console.warn('Gagal menyimpan tema:', err);
  }
  return safeTheme;
}

// ============================================================
// 5. FEEDBACK UI: TOAST, LOADING, DELAY & CLIPBOARD
// ============================================================

function showToast(message, type = 'info', duration = 3200) {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const styles = {
    success: {
      wrap: 'bg-emerald-600 text-white border-emerald-700',
      icon: 'fa-solid fa-circle-check',
    },
    error: {
      wrap: 'bg-rose-600 text-white border-rose-700',
      icon: 'fa-solid fa-circle-xmark',
    },
    warning: {
      wrap: 'bg-amber-500 text-white border-amber-600',
      icon: 'fa-solid fa-triangle-exclamation',
    },
    info: {
      wrap: 'bg-slate-800 text-white border-slate-900',
      icon: 'fa-solid fa-circle-info',
    },
  };

  const config = styles[type] || styles.info;
  const toast = document.createElement('div');
  toast.className = `toast-item pointer-events-auto flex items-start gap-2.5 px-4 py-3 rounded-xl border shadow-lg text-xs sm:text-sm font-medium ${config.wrap}`;
  toast.setAttribute('role', 'status');
  toast.innerHTML = `
    <i class="${config.icon} mt-0.5 shrink-0"></i>
    <span class="flex-1 leading-snug">${escapeHtml(message)}</span>
    <button type="button" aria-label="Tutup notifikasi" class="opacity-80 hover:opacity-100 ml-1 shrink-0">
      <i class="fa-solid fa-xmark"></i>
    </button>
  `;

  const closeBtn = toast.querySelector('button');
  const removeToast = () => {
    toast.style.transition = 'opacity 0.2s ease, transform 0.2s ease';
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(-6px)';
    setTimeout(() => toast.remove(), 220);
  };

  closeBtn.addEventListener('click', removeToast);
  container.appendChild(toast);

  if (duration > 0) {
    setTimeout(removeToast, duration);
  }
}

function showLoading(text = 'Memproses permintaan...') {
  const overlay = document.getElementById('loading-overlay');
  const label = document.getElementById('loading-text');
  if (label) label.textContent = text;
  if (overlay) overlay.classList.remove('hidden');
}

function hideLoading() {
  const overlay = document.getElementById('loading-overlay');
  if (overlay) overlay.classList.add('hidden');
}

/**
 * Simulasi jeda API (default 1000ms) agar alur loading terasa realistis
 */
function simulateDelay(ms = 1000) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Salin teks ke clipboard (punya fallback jika dibuka via file://)
 */
async function copyToClipboard(text, label = 'Kode') {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
    } else {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      document.execCommand('copy');
      textarea.remove();
    }
    showToast(`${label} berhasil disalin!`, 'success', 2000);
  } catch (err) {
    showToast(`Gagal menyalin ${label}. Silakan salin manual.`, 'error');
  }
}

// ============================================================
// 6. EXPORT STRUK KE PDF (jsPDF via CDN)
// ============================================================

function downloadReceiptPDF(trx) {
  if (!trx) return;
  if (!window.jspdf || !window.jspdf.jsPDF) {
    showToast('Library PDF gagal dimuat. Pastikan koneksi internet aktif.', 'error');
    return;
  }

  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: 'mm', format: 'a5', orientation: 'portrait' });

  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 14;
  let y = 16;

  const ensureSpace = (needed = 10) => {
    if (y + needed > pageH - 14) {
      doc.addPage();
      y = 16;
    }
  };

  // Header Brand
  doc.setFillColor(13, 148, 136);
  doc.rect(0, 0, pageW, 28, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('BayarKita', margin, 13);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text('Bukti Pembayaran Resmi (Simulasi Demo)', margin, 20);

  y = 38;
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('STATUS: TRANSAKSI BERHASIL (LUNAS)', pageW / 2, y, { align: 'center' });

  y += 6;
  doc.setDrawColor(203, 213, 225);
  doc.setLineDashPattern([2, 2], 0);
  doc.line(margin, y, pageW - margin, y);
  doc.setLineDashPattern([], 0);

  const drawRow = (label, value, isBold = false) => {
    const labelWrapped = doc.splitTextToSize(String(label ?? '-'), pageW - margin * 2 - 36);
    const valueWrapped = doc.splitTextToSize(String(value ?? '-'), pageW - margin * 2 - 44);
    const lineCount = Math.max(labelWrapped.length, valueWrapped.length);
    const rowHeight = Math.max(6, lineCount * 4.5 + 1.5);

    ensureSpace(rowHeight);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.8);
    doc.setTextColor(100, 116, 139);
    doc.text(labelWrapped, margin, y);

    doc.setFont('helvetica', isBold ? 'bold' : 'normal');
    doc.setTextColor(15, 23, 42);
    doc.text(valueWrapped, pageW - margin, y, { align: 'right' });

    y += rowHeight;
  };

  y += 7;
  drawRow('ID Transaksi', trx.id, true);
  drawRow('Waktu Bayar', formatDateTimeID(trx.date));
  drawRow('Kategori', trx.category);
  drawRow('Layanan', trx.title);
  drawRow('Nama / Akun', trx.customerName);
  drawRow('No. Tujuan / ID', trx.targetNumber);
  drawRow('Metode Bayar', trx.method);
  if (trx.paymentCode) {
    drawRow('Kode / No. Ref', trx.paymentCode);
  }

  ensureSpace(16);
  y += 2;
  doc.setDrawColor(226, 232, 240);
  doc.line(margin, y, pageW - margin, y);
  y += 6;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text('Rincian Pembayaran', margin, y);
  y += 6;

  const items = Array.isArray(trx.items) ? trx.items : [];
  items.forEach((item) => {
    drawRow(item.label, formatRupiah(item.amount));
  });

  ensureSpace(26);
  y += 2;
  doc.setDrawColor(13, 148, 136);
  doc.line(margin, y, pageW - margin, y);
  y += 7;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(15, 118, 110);
  doc.text('TOTAL BAYAR', margin, y);
  doc.text(formatRupiah(trx.total), pageW - margin, y, { align: 'right' });

  y += 12;
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(7.8);
  doc.setTextColor(100, 116, 139);
  const note = 'Catatan: Struk ini dihasilkan oleh aplikasi simulasi frontend BayarKita. Tidak ada dana sungguhan yang berpindah.';
  doc.text(doc.splitTextToSize(note, pageW - margin * 2), pageW / 2, y, { align: 'center' });

  doc.save(`Struk-${trx.id}.pdf`);
  showToast('Struk PDF berhasil diunduh!', 'success');
}