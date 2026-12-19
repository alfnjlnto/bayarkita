/**
 * app.js — Logika utama, state management, event handling,
 * routing SPA (7 view), Dark/Light Mode, timer QRIS, validasi VA,
 * dan alur transaksi lengkap aplikasi BayarKita.
 */

const QRIS_DURATION_SECONDS = 300; // 5 menit hitung mundur QRIS

// State utama aplikasi selama sesi berjalan
const appState = {
  activeView: 'home',
  balanceHidden: false,

  // Tagihan Umum
  billCategory: 'pln',
  activeBill: null, // { category, customerId, data, total, refKey }

  // Biaya Kuliah / SPP
  sppTab: 'nim', // 'nim' | 'code'
  activeSppNim: null,
  activeSppStudent: null,
  sppSelectedIds: new Set(),
  activeSppCodeRecord: null,

  // Pulsa & Paket Data
  topupTab: 'pulsa', // 'pulsa' | 'data'
  topupPhone: '',
  topupProviderId: null,
  topupNominal: null,
  topupCustomAmount: null,
  topupPackageId: null,

  // Modal Pembayaran & Struk
  pendingPayment: null,
  selectedMethod: null, // 'va' | 'qris' | 'teller'
  selectedBankId: 'bca',
  generatedVaByBank: {},
  generatedTellerCode: null,
  qrisPayload: null,
  qrisSecondsLeft: QRIS_DURATION_SECONDS,
  qrisInterval: null,
  qrisExpired: false,
  isProcessingPayment: false,

  // Struk yang sedang dibuka
  activeReceipt: null,
};

// ============================================================
// 1. INISIALISASI SAAT DOM SIAP
// ============================================================

document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  bindNavigationEvents();
  bindHomeEvents();
  bindBillEvents();
  bindSppEvents();
  bindTopupEvents();
  bindHistoryEvents();
  bindFaqEvents();
  bindProfileEvents();
  bindPaymentModalEvents();
  bindReceiptModalEvents();
  bindGlobalEvents();

  // Render kondisi awal seluruh halaman & komponen
  refreshUserUI();
  refreshBalanceUI();
  refreshTransactionsUI();
  selectBillCategory('pln');
  renderSppSampleChips();
  renderSppEmptyOrError(
    'Masukkan NIM Mahasiswa',
    'Gunakan 12 digit NIM atau ketuk salah satu NIM Demo di atas untuk melihat daftar cicilan semester.'
  );
  initTopupUI();
  renderFaqSection();
  navigateTo('home');
});

// ============================================================
// 2. HELPER UMUM & NAVIGASI SPA (7 VIEW)
// ============================================================

function setFieldError(errorId, message) {
  const el = document.getElementById(errorId);
  if (!el) return;
  if (message) {
    el.textContent = message;
    el.classList.remove('hidden');
  } else {
    el.textContent = '';
    el.classList.add('hidden');
  }
}

function navigateTo(viewName) {
  const validViews = ['home', 'bills', 'spp', 'topup', 'history', 'faq', 'profile'];
  const target = validViews.includes(viewName) ? viewName : 'home';
  appState.activeView = target;

  document.querySelectorAll('.view-section').forEach((sec) => {
    sec.classList.toggle('hidden', sec.id !== `view-${target}`);
  });

  // Sinkron status aktif & ARIA pada navigasi mobile dan desktop
  document.querySelectorAll('.nav-btn, .desktop-nav-btn').forEach((btn) => {
    const isActive = btn.dataset.target === target;
    btn.classList.toggle('is-active', isActive);
    if (isActive) {
      btn.setAttribute('aria-current', 'page');
    } else {
      btn.removeAttribute('aria-current');
    }
  });

  if (target === 'home') {
    refreshBalanceUI();
    refreshHomeRecentUI();
  } else if (target === 'history') {
    refreshHistoryUI();
  } else if (target === 'profile') {
    refreshUserUI();
  }

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function bindNavigationEvents() {
  document.querySelectorAll('.nav-btn, .desktop-nav-btn').forEach((btn) => {
    btn.addEventListener('click', () => navigateTo(btn.dataset.target));
  });

  document.querySelectorAll('[data-go-view]').forEach((el) => {
    el.addEventListener('click', () => navigateTo(el.dataset.goView));
  });

  document.querySelectorAll('[data-go-bill]').forEach((el) => {
    el.addEventListener('click', () => {
      selectBillCategory(el.dataset.goBill);
      navigateTo('bills');
    });
  });
}

// ============================================================
// 3. USER & BERANDA (SALDO SIMULASI)
// ============================================================

function refreshUserUI() {
  const user = getUser();
  renderUserUI(user);
  renderProfileSection(user);
}

function refreshBalanceUI() {
  renderBalance(getBalance(), appState.balanceHidden);
}

function refreshHomeRecentUI() {
  renderHomeRecent(getTransactions());
}

function refreshTransactionsUI() {
  refreshHomeRecentUI();
  refreshHistoryUI();
}

function bindHomeEvents() {
  document.getElementById('btn-toggle-balance')?.addEventListener('click', () => {
    appState.balanceHidden = !appState.balanceHidden;
    refreshBalanceUI();
  });

  document.getElementById('btn-reset-balance')?.addEventListener('click', () => {
    resetBalance();
    refreshBalanceUI();
    showToast(`Saldo simulasi dikembalikan ke ${formatRupiah(INITIAL_BALANCE)}.`, 'success');
  });
}

// ============================================================
// 4. TAGIHAN UMUM (PLN, PDAM, INTERNET, SEMINAR)
// ============================================================

function selectBillCategory(category) {
  if (!BILL_CATEGORY_META[category]) return;
  appState.billCategory = category;
  appState.activeBill = null;
  updateBillFormMeta(category);
  renderBillSampleChips(category);
  renderBillEmptyState();
}

function bindBillEvents() {
  document.querySelectorAll('.bill-cat-btn').forEach((btn) => {
    btn.addEventListener('click', () => selectBillCategory(btn.dataset.category));
  });

  const input = document.getElementById('bill-customer-id');
  const form = document.getElementById('bill-form');
  const sampleWrap = document.getElementById('bill-sample-chips');
  const resultWrap = document.getElementById('bill-result');

  // Validasi real-time saat mengetik
  input?.addEventListener('input', () => {
    if (!input.value.trim()) {
      setFieldError('bill-error', '');
      return;
    }
    const res = validateBillId(appState.billCategory, input.value);
    setFieldError('bill-error', res.valid ? '' : res.error);
  });

  // Isi otomatis dari chip ID Demo
  sampleWrap?.addEventListener('click', (e) => {
    const chip = e.target.closest('[data-sample-bill]');
    if (!chip || !input) return;
    input.value = chip.dataset.sampleBill;
    setFieldError('bill-error', '');
    input.focus();
  });

  // Submit Cek Tagihan
  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const validation = validateBillId(appState.billCategory, input.value);
    if (!validation.valid) {
      setFieldError('bill-error', validation.error);
      showToast(validation.error, 'error');
      input?.focus();
      return;
    }

    input.value = validation.value;
    setFieldError('bill-error', '');

    showLoading('Mengecek tagihan...');
    try {
      await simulateDelay(900);
      const categoryData = billData[appState.billCategory] || {};
      const bill = categoryData[validation.value];

      if (!bill) {
        appState.activeBill = null;
        renderBillNotFound(appState.billCategory, validation.value);
        showToast('Nomor pelanggan tidak ditemukan.', 'warning');
        return;
      }

      const refKey = `${appState.billCategory}:${validation.value}`;
      const alreadyPaid = bill.status === 'paid' || isRefPaid(refKey);
      const total = (bill.baseAmount || 0) + (bill.penalty || 0);

      appState.activeBill = {
        category: appState.billCategory,
        customerId: validation.value,
        data: bill,
        total,
        refKey,
      };

      renderBillResult(appState.billCategory, validation.value, bill, alreadyPaid);
      showToast(
        alreadyPaid ? 'Tagihan ditemukan (status sudah Lunas).' : 'Tagihan ditemukan! Silakan lanjut bayar.',
        alreadyPaid ? 'info' : 'success'
      );
    } finally {
      hideLoading();
    }
  });

  // Klik tombol bayar pada hasil tagihan
  resultWrap?.addEventListener('click', (e) => {
    if (!e.target.closest('#btn-pay-bill')) return;
    const active = appState.activeBill;
    if (!active) return;

    // Edge case: membayar tagihan yang sudah lunas
    if (active.data.status === 'paid' || isRefPaid(active.refKey)) {
      showToast('Tagihan ini sudah lunas dan tidak perlu dibayar lagi.', 'info');
      return;
    }

    const meta = BILL_CATEGORY_META[active.category];
    const items = [{ label: `Tagihan Pokok (${active.data.period})`, amount: active.data.baseAmount }];
    if (active.data.penalty > 0) {
      items.push({ label: 'Denda Keterlambatan', amount: active.data.penalty });
    }

    openPaymentModal({
      category: meta.shortName,
      title: meta.name,
      customerName: active.data.name,
      targetNumber: active.customerId,
      items,
      total: active.total,
      refKeys: [active.refKey],
      onPaid: () => {
        renderBillSampleChips(appState.billCategory);
        renderBillResult(active.category, active.customerId, active.data, true);
      },
    });
  });
}

// ============================================================
// 5. BIAYA KULIAH / SPP (VIA NIM & KODE TAGIHAN)
// ============================================================

function switchSppTab(mode) {
  appState.sppTab = mode === 'code' ? 'code' : 'nim';
  const isNim = appState.sppTab === 'nim';

  const tabNim = document.getElementById('spp-tab-nim');
  const tabCode = document.getElementById('spp-tab-code');

  tabNim?.classList.toggle('is-active', isNim);
  tabCode?.classList.toggle('is-active', !isNim);
  tabNim?.setAttribute('aria-selected', isNim ? 'true' : 'false');
  tabCode?.setAttribute('aria-selected', isNim ? 'false' : 'true');

  document.getElementById('spp-panel-nim')?.classList.toggle('hidden', !isNim);
  document.getElementById('spp-panel-code')?.classList.toggle('hidden', isNim);
}

function syncSppSelectionUI() {
  const student = appState.activeSppStudent;
  const nim = appState.activeSppNim;
  if (!student || !nim) return;

  const unpaidBills = (student.bills || []).filter(
    (b) => b.status !== 'paid' && !isRefPaid(`spp:${nim}:${b.id}`)
  );

  // Bersihkan ID yang sudah tidak berstatus belum lunas
  appState.sppSelectedIds.forEach((id) => {
    const stillUnpaid = unpaidBills.some((b) => b.id === id);
    if (!stillUnpaid) appState.sppSelectedIds.delete(id);
  });

  const selectedBills = unpaidBills.filter((b) => appState.sppSelectedIds.has(b.id));
  const total = selectedBills.reduce((sum, b) => sum + b.amount, 0);
  const allSelected = unpaidBills.length > 0 && selectedBills.length === unpaidBills.length;

  renderSppBillsList(nim, student, appState.sppSelectedIds);
  updateSppSummaryBar(selectedBills.length, total, allSelected, unpaidBills.length > 0);
}

function bindSppEvents() {
  document.getElementById('spp-tab-nim')?.addEventListener('click', () => switchSppTab('nim'));
  document.getElementById('spp-tab-code')?.addEventListener('click', () => switchSppTab('code'));

  const nimInput = document.getElementById('spp-nim-input');
  const nimForm = document.getElementById('spp-nim-form');
  const nimSamples = document.getElementById('spp-sample-nims');
  const billsContainer = document.getElementById('spp-bills-container');
  const selectAllBtn = document.getElementById('spp-select-all');
  const paySppBtn = document.getElementById('btn-pay-spp');

  // Validasi real-time NIM (12 digit angka)
  nimInput?.addEventListener('input', () => {
    if (!nimInput.value.trim()) {
      setFieldError('spp-nim-error', '');
      return;
    }
    const res = validateNIM(nimInput.value);
    setFieldError('spp-nim-error', res.valid ? '' : res.error);
  });

  nimSamples?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-sample-nim]');
    if (!btn || !nimInput) return;
    nimInput.value = btn.dataset.sampleNim;
    setFieldError('spp-nim-error', '');
    nimInput.focus();
  });

  // Submit Lihat Tagihan Semester
  nimForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const validation = validateNIM(nimInput.value);
    if (!validation.valid) {
      setFieldError('spp-nim-error', validation.error);
      showToast(validation.error, 'error');
      nimInput?.focus();
      return;
    }

    setFieldError('spp-nim-error', '');
    showLoading('Memuat daftar cicilan semester...');
    try {
      await simulateDelay(950);
      const student = sppStudents[validation.value];

      // Edge case: NIM tidak terdaftar
      if (!student) {
        appState.activeSppNim = null;
        appState.activeSppStudent = null;
        appState.sppSelectedIds.clear();
        renderSppEmptyOrError(
          'NIM Tidak Terdaftar',
          `Data tagihan untuk NIM ${validation.value} tidak ditemukan. Gunakan salah satu NIM Demo di atas.`,
          true
        );
        showToast('NIM tidak terdaftar dalam data simulasi.', 'warning');
        return;
      }

      appState.activeSppNim = validation.value;
      appState.activeSppStudent = student;
      appState.sppSelectedIds.clear();
      syncSppSelectionUI();
      showToast(`Data tagihan ${student.name} berhasil dimuat.`, 'success');
    } finally {
      hideLoading();
    }
  });

  // Checkbox multi-cicilan (card mobile & tabel desktop)
  billsContainer?.addEventListener('change', (e) => {
    const checkbox = e.target.closest('[data-spp-check]');
    if (!checkbox || checkbox.disabled) return;
    const billId = checkbox.dataset.sppCheck;
    if (checkbox.checked) {
      appState.sppSelectedIds.add(billId);
    } else {
      appState.sppSelectedIds.delete(billId);
    }
    syncSppSelectionUI();
  });

  // Tombol Pilih Semua / Batal Pilih
  selectAllBtn?.addEventListener('click', () => {
    if (!appState.activeSppStudent || !appState.activeSppNim) return;
    const unpaidBills = appState.activeSppStudent.bills.filter(
      (b) => b.status !== 'paid' && !isRefPaid(`spp:${appState.activeSppNim}:${b.id}`)
    );
    const allSelected = unpaidBills.length > 0 && unpaidBills.every((b) => appState.sppSelectedIds.has(b.id));
    if (allSelected) {
      appState.sppSelectedIds.clear();
    } else {
      unpaidBills.forEach((b) => appState.sppSelectedIds.add(b.id));
    }
    syncSppSelectionUI();
  });

  // Checkout cicilan terpilih
  paySppBtn?.addEventListener('click', () => {
    const nim = appState.activeSppNim;
    const student = appState.activeSppStudent;
    if (!nim || !student) return;

    const selectedBills = student.bills.filter(
      (b) =>
        appState.sppSelectedIds.has(b.id) &&
        b.status !== 'paid' &&
        !isRefPaid(`spp:${nim}:${b.id}`)
    );

    if (!selectedBills.length) {
      showToast('Pilih minimal satu cicilan yang belum lunas terlebih dahulu.', 'warning');
      return;
    }

    const total = selectedBills.reduce((sum, b) => sum + b.amount, 0);
    openPaymentModal({
      category: 'SPP',
      title: `SPP Kuliah (${selectedBills.length} Item)`,
      customerName: student.name,
      targetNumber: nim,
      items: selectedBills.map((b) => ({ label: b.desc, amount: b.amount })),
      total,
      refKeys: selectedBills.map((b) => `spp:${nim}:${b.id}`),
      onPaid: () => {
        appState.sppSelectedIds.clear();
        syncSppSelectionUI();
      },
    });
  });

  // Panel B: Input Kode Tagihan (No Tagihan)
  const codeInput = document.getElementById('spp-code-input');
  const codeForm = document.getElementById('spp-code-form');
  const codeSamples = document.getElementById('spp-sample-codes');
  const codeResult = document.getElementById('spp-code-result');

  codeInput?.addEventListener('input', () => {
    if (!codeInput.value.trim()) {
      setFieldError('spp-code-error', '');
      return;
    }
    const res = validateBillCode(codeInput.value);
    setFieldError('spp-code-error', res.valid ? '' : res.error);
  });

  codeSamples?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-sample-code]');
    if (!btn || !codeInput) return;
    codeInput.value = btn.dataset.sampleCode;
    setFieldError('spp-code-error', '');
    codeInput.focus();
  });

  codeForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const validation = validateBillCode(codeInput.value);
    if (!validation.valid) {
      setFieldError('spp-code-error', validation.error);
      showToast(validation.error, 'error');
      codeInput?.focus();
      return;
    }

    setFieldError('spp-code-error', '');
    showLoading('Mencari kode tagihan...');
    try {
      await simulateDelay(850);
      const record = sppBillCodes[validation.value] || null;
      appState.activeSppCodeRecord = record;

      if (!record) {
        renderSppCodeResult(null, false);
        showToast('Kode tagihan tidak ditemukan.', 'warning');
        return;
      }

      const alreadyPaid = record.status === 'paid' || isRefPaid(`sppcode:${record.code}`);
      renderSppCodeResult(record, alreadyPaid);
      showToast(
        alreadyPaid ? 'Kode tagihan ditemukan (sudah Lunas).' : 'Kode tagihan ditemukan!',
        alreadyPaid ? 'info' : 'success'
      );
    } finally {
      hideLoading();
    }
  });

  codeResult?.addEventListener('click', (e) => {
    if (!e.target.closest('#btn-pay-spp-code')) return;
    const record = appState.activeSppCodeRecord;
    if (!record) return;

    const refKey = `sppcode:${record.code}`;
    if (record.status === 'paid' || isRefPaid(refKey)) {
      showToast('Kode tagihan ini sudah lunas.', 'info');
      return;
    }

    openPaymentModal({
      category: 'SPP',
      title: `${record.desc} (${record.semester})`,
      customerName: record.studentName,
      targetNumber: `${record.nim} / ${record.code}`,
      items: [{ label: `${record.desc} - Semester ${record.semester}`, amount: record.amount }],
      total: record.amount,
      refKeys: [refKey],
      onPaid: () => {
        renderSppSampleChips();
        renderSppCodeResult(record, true);
      },
    });
  });
}

// ============================================================
// 6. PULSA & PAKET DATA
// ============================================================

function initTopupUI() {
  renderTopupProviders(appState.topupProviderId);
  renderTopupNominals(appState.topupNominal);
  renderTopupPackages(appState.topupPackageId);
  refreshTopupPreview();
}

function getSelectedProviderObj() {
  return providers.find((p) => p.id === appState.topupProviderId) || null;
}

function getSelectedTopupProduct() {
  if (appState.topupTab === 'pulsa') {
    if (appState.topupNominal) {
      const preset = pulsaNominals.find((n) => n.amount === appState.topupNominal);
      if (preset) {
        return { label: `Pulsa Reguler ${formatRupiah(preset.amount)}`, price: preset.price };
      }
    }
    if (appState.topupCustomAmount) {
      return {
        label: `Pulsa Custom ${formatRupiah(appState.topupCustomAmount)}`,
        price: appState.topupCustomAmount + ADMIN_FEE_PULSA,
      };
    }
    return { label: '-', price: 0 };
  }

  const pkg = dataPackages.find((p) => p.id === appState.topupPackageId);
  if (pkg) {
    return { label: `${pkg.name} (${pkg.detail})`, price: pkg.price };
  }
  return { label: '-', price: 0 };
}

function refreshTopupPreview() {
  const product = getSelectedTopupProduct();
  updateTopupPreview({
    phone: appState.topupPhone || '-',
    provider: getSelectedProviderObj(),
    productLabel: product.label,
    price: product.price,
  });
}

function bindTopupEvents() {
  const phoneInput = document.getElementById('topup-phone');
  const provGrid = document.getElementById('topup-provider-grid');
  const tabPulsa = document.getElementById('topup-tab-pulsa');
  const tabData = document.getElementById('topup-tab-data');
  const panelPulsa = document.getElementById('topup-pulsa-panel');
  const panelData = document.getElementById('topup-data-panel');
  const nominalGrid = document.getElementById('topup-nominal-grid');
  const customInput = document.getElementById('topup-custom-amount');
  const packageGrid = document.getElementById('topup-package-grid');
  const payBtn = document.getElementById('btn-pay-topup');

  // Input HP + deteksi otomatis provider dari prefix
  phoneInput?.addEventListener('input', () => {
    const cleaned = phoneInput.value.replace(/\D/g, '').slice(0, 13);
    phoneInput.value = cleaned;
    appState.topupPhone = cleaned;

    const detected = detectProvider(cleaned);
    updateTopupDetectedBadge(detected);

    if (detected) {
      appState.topupProviderId = detected.id;
      renderTopupProviders(detected.id);
    } else if (!cleaned || cleaned.length >= 4) {
      appState.topupProviderId = null;
      renderTopupProviders(null);
    }

    if (!cleaned) {
      setFieldError('topup-phone-error', '');
    } else {
      const val = validatePhone(cleaned);
      setFieldError('topup-phone-error', val.valid ? '' : val.error);
    }

    refreshTopupPreview();
  });

  // Pilih provider manual
  provGrid?.addEventListener('click', (e) => {
    const card = e.target.closest('[data-provider-id]');
    if (!card) return;
    const clickedId = card.dataset.providerId;
    const detected = detectProvider(appState.topupPhone);

    if (detected && detected.id !== clickedId) {
      showToast(
        `Nomor ${appState.topupPhone} terdeteksi sebagai ${detected.name}. Ubah nomor HP jika ingin ganti provider.`,
        'info'
      );
      return;
    }

    appState.topupProviderId = clickedId;
    renderTopupProviders(clickedId);
    updateTopupDetectedBadge(getSelectedProviderObj());
    refreshTopupPreview();
  });

  // Switch Pulsa vs Paket Data
  const setTopupMode = (mode) => {
    appState.topupTab = mode;
    const isPulsa = mode === 'pulsa';
    tabPulsa?.classList.toggle('is-active', isPulsa);
    tabData?.classList.toggle('is-active', !isPulsa);
    tabPulsa?.setAttribute('aria-selected', isPulsa ? 'true' : 'false');
    tabData?.setAttribute('aria-selected', isPulsa ? 'false' : 'true');
    panelPulsa?.classList.toggle('hidden', !isPulsa);
    panelData?.classList.toggle('hidden', isPulsa);
    refreshTopupPreview();
  };

  tabPulsa?.addEventListener('click', () => setTopupMode('pulsa'));
  tabData?.addEventListener('click', () => setTopupMode('data'));

  // Pilih nominal pulsa preset
  nominalGrid?.addEventListener('click', (e) => {
    const card = e.target.closest('[data-nominal]');
    if (!card) return;
    appState.topupNominal = Number(card.dataset.nominal);
    appState.topupCustomAmount = null;
    if (customInput) customInput.value = '';
    setFieldError('topup-custom-error', '');
    renderTopupNominals(appState.topupNominal);
    refreshTopupPreview();
  });

  // Input nominal custom pulsa
  customInput?.addEventListener('input', () => {
    const raw = customInput.value.trim();
    if (!raw) {
      appState.topupCustomAmount = null;
      setFieldError('topup-custom-error', '');
      refreshTopupPreview();
      return;
    }

    appState.topupNominal = null;
    renderTopupNominals(null);

    const validation = validateCustomAmount(raw);
    if (!validation.valid) {
      appState.topupCustomAmount = null;
      setFieldError('topup-custom-error', validation.error);
    } else {
      appState.topupCustomAmount = validation.value;
      setFieldError('topup-custom-error', '');
    }
    refreshTopupPreview();
  });

  // Pilih paket data
  packageGrid?.addEventListener('click', (e) => {
    const card = e.target.closest('[data-package-id]');
    if (!card) return;
    appState.topupPackageId = card.dataset.packageId;
    renderTopupPackages(appState.topupPackageId);
    refreshTopupPreview();
  });

  // Lanjut pembayaran Pulsa / Paket Data
  payBtn?.addEventListener('click', () => {
    const phoneVal = validatePhone(appState.topupPhone);
    if (!phoneVal.valid) {
      setFieldError('topup-phone-error', phoneVal.error);
      showToast(phoneVal.error, 'error');
      phoneInput?.focus();
      return;
    }

    const provider = getSelectedProviderObj() || detectProvider(phoneVal.value);
    if (!provider) {
      showToast('Provider belum dikenali. Pilih salah satu provider secara manual.', 'warning');
      return;
    }

    if (appState.topupTab === 'pulsa' && customInput?.value.trim() && !appState.topupCustomAmount) {
      const customCheck = validateCustomAmount(customInput.value.trim());
      setFieldError('topup-custom-error', customCheck.error);
      showToast(customCheck.error, 'error');
      customInput.focus();
      return;
    }

    const product = getSelectedTopupProduct();
    if (!product.price) {
      showToast(
        appState.topupTab === 'pulsa'
          ? 'Pilih nominal pulsa atau masukkan nominal custom.'
          : 'Pilih salah satu paket data terlebih dahulu.',
        'warning'
      );
      return;
    }

    const items =
      appState.topupTab === 'pulsa' && appState.topupCustomAmount
        ? [
            { label: `Pulsa Custom ${provider.name}`, amount: appState.topupCustomAmount },
            { label: 'Biaya Admin', amount: ADMIN_FEE_PULSA },
          ]
        : [{ label: `${product.label} (${provider.name})`, amount: product.price }];

    openPaymentModal({
      category: 'Pulsa',
      title: `${provider.name} — ${appState.topupTab === 'pulsa' ? 'Pulsa' : 'Paket Data'}`,
      customerName: `Pelanggan ${provider.name}`,
      targetNumber: phoneVal.value,
      items,
      total: product.price,
      refKeys: [],
      onPaid: () => {
        appState.topupNominal = null;
        appState.topupCustomAmount = null;
        appState.topupPackageId = null;
        if (customInput) customInput.value = '';
        initTopupUI();
      },
    });
  });
}

// ============================================================
// 7. RIWAYAT TRANSAKSI, CHART.JS & HAPUS RIWAYAT
// ============================================================

function refreshHistoryUI() {
  const all = getTransactions();
  const totalSpent = all.reduce((sum, trx) => sum + (Number(trx.total) || 0), 0);

  const search = (document.getElementById('history-filter-search')?.value || '').trim().toLowerCase();
  const category = document.getElementById('history-filter-category')?.value || 'all';

  const filtered = all.filter((trx) => {
    const matchCategory = category === 'all' || trx.category === category;
    if (!matchCategory) return false;
    if (!search) return true;
    const haystack = `${trx.id} ${trx.title} ${trx.customerName} ${trx.targetNumber} ${trx.method}`.toLowerCase();
    return haystack.includes(search);
  });

  renderHistory(filtered, all.length, totalSpent);
  renderSpendingChart(all);
}

function bindHistoryEvents() {
  document.getElementById('history-filter-search')?.addEventListener('input', refreshHistoryUI);
  document.getElementById('history-filter-category')?.addEventListener('change', refreshHistoryUI);

  // Edge case: Clear history transaksi + reset status tagihan demo
  document.getElementById('btn-clear-history')?.addEventListener('click', () => {
    const all = getTransactions();
    if (!all.length) {
      showToast('Riwayat transaksi masih kosong.', 'info');
      return;
    }

    const confirmed = window.confirm(
      'Hapus semua riwayat transaksi? Status tagihan demo yang sudah dibayar juga akan direset agar dapat diuji ulang.'
    );
    if (!confirmed) return;

    clearTransactions();
    clearPaidRefs();
    refreshTransactionsUI();
    renderBillSampleChips(appState.billCategory);
    renderSppSampleChips();

    if (appState.activeBill) {
      const stillPaid = appState.activeBill.data.status === 'paid';
      renderBillResult(appState.activeBill.category, appState.activeBill.customerId, appState.activeBill.data, stillPaid);
    }
    if (appState.activeSppStudent) {
      syncSppSelectionUI();
    }
    if (appState.activeSppCodeRecord) {
      const stillPaid = appState.activeSppCodeRecord.status === 'paid';
      renderSppCodeResult(appState.activeSppCodeRecord, stillPaid);
    }

    showToast('Riwayat transaksi & status tagihan demo berhasil direset.', 'success');
  });
}

// ============================================================
// 8. HALAMAN BANTUAN & FAQ ACCORDION
// ============================================================

function bindFaqEvents() {
  const container = document.getElementById('faq-container');
  if (!container) return;

  container.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-faq-toggle]');
    if (!btn) return;
    const item = btn.closest('.faq-item');
    const body = item?.querySelector('.faq-body');
    const chevron = btn.querySelector('i');
    if (!body) return;

    const isExpanded = btn.getAttribute('aria-expanded') === 'true';
    btn.setAttribute('aria-expanded', isExpanded ? 'false' : 'true');
    body.classList.toggle('hidden', isExpanded);
    chevron?.classList.toggle('rotate-180', !isExpanded);
  });
}

// ============================================================
// 9. HALAMAN PROFIL PENGGUNA & FAKE LOGIN
// ============================================================

function bindProfileEvents() {
  const container = document.getElementById('profile-container');
  if (!container) return;

  container.addEventListener('submit', async (e) => {
    e.preventDefault();

    // Edit Profil tersimpan ke localStorage
    if (e.target.id === 'profile-edit-form') {
      const name = document.getElementById('prof-name')?.value.trim() || '';
      const nim = document.getElementById('prof-nim')?.value.trim() || '';
      const className = document.getElementById('prof-class')?.value.trim() || '';
      const email = document.getElementById('prof-email')?.value.trim() || '';

      if (name.length < 3) {
        setFieldError('prof-error', 'Nama lengkap minimal 3 karakter.');
        return;
      }
      const nimCheck = validateNIM(nim);
      if (!nimCheck.valid) {
        setFieldError('prof-error', nimCheck.error);
        return;
      }
      if (!validateEmail(email)) {
        setFieldError('prof-error', 'Format email tidak valid.');
        return;
      }

      setFieldError('prof-error', '');
      saveUser({
        name,
        nim: nimCheck.value,
        className: className || '-',
        email,
        isLoggedIn: true,
      });
      refreshUserUI();
      showToast('Profil berhasil diperbarui & disimpan ke LocalStorage.', 'success');
      return;
    }

    // Fake Login simulasi
    if (e.target.id === 'fake-login-form') {
      const email = document.getElementById('login-email')?.value.trim() || '';
      const password = document.getElementById('login-password')?.value || '';

      if (!validateEmail(email)) {
        setFieldError('login-error', 'Masukkan alamat email yang valid.');
        return;
      }
      if (password.length < 6) {
        setFieldError('login-error', 'Password simulasi minimal 6 karakter.');
        return;
      }

      setFieldError('login-error', '');
      showLoading('Memverifikasi akun demo...');
      try {
        await simulateDelay(700);
        const current = getUser();
        const isDefault = email === DEFAULT_USER.email;
        const nextName = isDefault
          ? DEFAULT_USER.name
          : current.email === email
          ? current.name
          : email.split('@')[0];

        saveUser({
          name: nextName,
          email,
          isLoggedIn: true,
        });
        refreshUserUI();
        showToast('Login simulasi berhasil!', 'success');
      } finally {
        hideLoading();
      }
    }
  });

  container.addEventListener('click', (e) => {
    if (e.target.closest('#btn-logout-demo')) {
      logoutUser();
      refreshUserUI();
      showToast('Kamu keluar dari sesi demo.', 'info');
      return;
    }

    if (e.target.closest('#btn-quick-demo-login')) {
      saveUser({ ...DEFAULT_USER, isLoggedIn: true });
      refreshUserUI();
      showToast(`Masuk kembali sebagai ${DEFAULT_USER.name}.`, 'success');
    }
  });
}

// ============================================================
// 10. MODAL PEMBAYARAN (VA TERVALIDASI / QRIS / TELLER)
// ============================================================

function stopQrisTimer() {
  if (appState.qrisInterval) {
    clearInterval(appState.qrisInterval);
    appState.qrisInterval = null;
  }
}

function formatTimer(seconds) {
  const m = String(Math.floor(seconds / 60)).padStart(2, '0');
  const s = String(seconds % 60).padStart(2, '0');
  return `${m}:${s}`;
}

function startQrisTimer() {
  stopQrisTimer();
  appState.qrisSecondsLeft = QRIS_DURATION_SECONDS;
  appState.qrisExpired = false;

  const confirmBtn = document.getElementById('btn-confirm-pay');
  if (confirmBtn) {
    confirmBtn.disabled = false;
    confirmBtn.classList.remove('opacity-50');
  }

  const updateCountdownDOM = () => {
    const el = document.getElementById('qris-countdown');
    if (el) {
      el.textContent = appState.qrisExpired ? 'Kedaluwarsa' : formatTimer(appState.qrisSecondsLeft);
    }
  };
  updateCountdownDOM();

  appState.qrisInterval = setInterval(() => {
    appState.qrisSecondsLeft -= 1;
    if (appState.qrisSecondsLeft <= 0) {
      stopQrisTimer();
      appState.qrisSecondsLeft = 0;
      appState.qrisExpired = true;
      updateCountdownDOM();
      if (confirmBtn) {
        confirmBtn.disabled = true;
        confirmBtn.classList.add('opacity-50');
      }
      showToast('Waktu QRIS habis. Klik ulang QRIS untuk membuat kode baru.', 'warning');
      return;
    }
    updateCountdownDOM();
  }, 1000);
}

function openPaymentModal(pending) {
  appState.pendingPayment = pending;
  appState.selectedMethod = null;
  appState.selectedBankId = 'bca';
  appState.generatedVaByBank = {};
  appState.generatedTellerCode = generateTellerCode();
  appState.qrisPayload = generateQRISPayload(generateTrxId(), pending.total);
  appState.qrisExpired = false;
  stopQrisTimer();

  renderPaymentSummary(pending);
  renderPaymentMethodDetail(null);
  setFieldError('pm-method-error', '');

  document.querySelectorAll('.pay-method-btn').forEach((btn) => {
    btn.classList.remove('is-active');
    btn.setAttribute('aria-pressed', 'false');
  });

  const confirmBtn = document.getElementById('btn-confirm-pay');
  if (confirmBtn) {
    confirmBtn.disabled = false;
    confirmBtn.classList.remove('opacity-50');
  }

  document.getElementById('payment-modal')?.classList.remove('hidden');
}

function closePaymentModal() {
  stopQrisTimer();
  appState.pendingPayment = null;
  document.getElementById('payment-modal')?.classList.add('hidden');
}

function selectPaymentMethod(method) {
  appState.selectedMethod = method;
  appState.qrisExpired = false;
  setFieldError('pm-method-error', '');
  stopQrisTimer();

  document.querySelectorAll('.pay-method-btn').forEach((btn) => {
    const isActive = btn.dataset.method === method;
    btn.classList.toggle('is-active', isActive);
    btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
  });

  const confirmBtn = document.getElementById('btn-confirm-pay');
  if (confirmBtn) {
    confirmBtn.disabled = false;
    confirmBtn.classList.remove('opacity-50');
  }

  if (method === 'va') {
    const bank = bankOptions.find((b) => b.id === appState.selectedBankId) || bankOptions[0];
    if (!appState.generatedVaByBank[bank.id]) {
      appState.generatedVaByBank[bank.id] = generateVA(bank.prefix);
    }
    renderPaymentMethodDetail('va', {
      bankId: bank.id,
      vaNumber: appState.generatedVaByBank[bank.id],
    });
  } else if (method === 'qris') {
    appState.qrisPayload = generateQRISPayload(generateTrxId(), appState.pendingPayment?.total || 0);
    renderPaymentMethodDetail('qris', {
      qrisPayload: appState.qrisPayload,
      total: appState.pendingPayment?.total || 0,
    });
    startQrisTimer();
  } else if (method === 'teller') {
    renderPaymentMethodDetail('teller', {
      tellerCode: appState.generatedTellerCode,
    });
  }
}

function bindPaymentModalEvents() {
  const modal = document.getElementById('payment-modal');
  const closeBtn = document.getElementById('btn-close-payment');
  const detailWrap = document.getElementById('pm-method-detail');
  const confirmBtn = document.getElementById('btn-confirm-pay');

  closeBtn?.addEventListener('click', closePaymentModal);
  modal?.addEventListener('click', (e) => {
    if (e.target === modal) closePaymentModal();
  });

  document.querySelectorAll('.pay-method-btn').forEach((btn) => {
    btn.addEventListener('click', () => selectPaymentMethod(btn.dataset.method));
  });

  // Validasi real-time saat nomor VA diedit manual
  detailWrap?.addEventListener('input', (e) => {
    if (e.target.id !== 'va-number-input') return;
    const cleaned = e.target.value.replace(/\D/g, '').slice(0, 14);
    e.target.value = cleaned;
    appState.generatedVaByBank[appState.selectedBankId] = cleaned;

    const bank = bankOptions.find((b) => b.id === appState.selectedBankId) || bankOptions[0];
    const res = validateVA(cleaned, bank.prefix);
    setFieldError('va-error', res.valid ? '' : res.error);
  });

  // Ganti bank VA, acak nomor VA & tombol salin VA
  detailWrap?.addEventListener('click', (e) => {
    const bankBtn = e.target.closest('[data-bank-id]');
    if (bankBtn) {
      const bankId = bankBtn.dataset.bankId;
      appState.selectedBankId = bankId;
      const bank = bankOptions.find((b) => b.id === bankId);
      if (bank && !appState.generatedVaByBank[bankId]) {
        appState.generatedVaByBank[bankId] = generateVA(bank.prefix);
      }
      renderPaymentMethodDetail('va', {
        bankId,
        vaNumber: appState.generatedVaByBank[bankId],
      });
      return;
    }

    if (e.target.closest('[data-regen-va]')) {
      const bank = bankOptions.find((b) => b.id === appState.selectedBankId) || bankOptions[0];
      const nextVa = generateVA(bank.prefix);
      appState.generatedVaByBank[bank.id] = nextVa;
      const vaInput = document.getElementById('va-number-input');
      if (vaInput) vaInput.value = nextVa;
      setFieldError('va-error', '');
      showToast('Nomor VA baru berhasil dibuat.', 'info', 2000);
      return;
    }

    if (e.target.closest('[data-copy-va]')) {
      const vaVal = document.getElementById('va-number-input')?.value || '';
      copyToClipboard(vaVal, 'Nomor VA');
    }
  });

  // Konfirmasi Bayar Sekarang
  confirmBtn?.addEventListener('click', async () => {
    if (appState.isProcessingPayment) return;
    const pending = appState.pendingPayment;
    if (!pending) return;

    // Edge case: klik bayar tanpa memilih metode pembayaran
    if (!appState.selectedMethod) {
      const msg = 'Pilih salah satu metode pembayaran terlebih dahulu (VA, QRIS, atau Teller).';
      setFieldError('pm-method-error', msg);
      showToast(msg, 'error');
      return;
    }

    if (appState.selectedMethod === 'qris' && appState.qrisExpired) {
      showToast('Kode QRIS sudah kedaluwarsa. Klik ulang QRIS untuk membuat yang baru.', 'warning');
      return;
    }

    let methodLabel = '';
    let paymentCode = '';

    if (appState.selectedMethod === 'va') {
      const bank = bankOptions.find((b) => b.id === appState.selectedBankId) || bankOptions[0];
      const rawVa = document.getElementById('va-number-input')?.value || appState.generatedVaByBank[bank.id] || '';
      const vaCheck = validateVA(rawVa, bank.prefix);
      if (!vaCheck.valid) {
        setFieldError('va-error', vaCheck.error);
        showToast(vaCheck.error, 'error');
        document.getElementById('va-number-input')?.focus();
        return;
      }
      setFieldError('va-error', '');
      methodLabel = `Virtual Account ${bank.name}`;
      paymentCode = vaCheck.value;
    } else if (appState.selectedMethod === 'qris') {
      methodLabel = 'QRIS';
      paymentCode = 'QRIS-INSTANT';
    } else {
      methodLabel = 'Teller / Kasir';
      paymentCode = appState.generatedTellerCode || '';
    }

    // Edge case: saldo simulasi tidak cukup
    const currentBalance = getBalance();
    if (pending.total > currentBalance) {
      showToast('Saldo simulasi tidak mencukupi! Klik "Isi Saldo" di Beranda untuk mereset.', 'error', 4000);
      return;
    }

    appState.isProcessingPayment = true;
    confirmBtn.disabled = true;
    showLoading('Memproses pembayaran...');

    try {
      await simulateDelay(1200);

      const trx = {
        id: generateTrxId(),
        date: new Date().toISOString(),
        category: pending.category,
        title: pending.title,
        customerName: pending.customerName,
        targetNumber: pending.targetNumber,
        method: methodLabel,
        paymentCode,
        items: pending.items,
        total: pending.total,
      };

      // Potong saldo, simpan histori transaksi, & tandai tagihan sudah lunas
      setBalance(currentBalance - pending.total);
      saveTransaction(trx);
      (pending.refKeys || []).forEach((key) => savePaidRef(key));

      const callback = pending.onPaid;
      closePaymentModal();
      refreshBalanceUI();
      refreshTransactionsUI();
      if (typeof callback === 'function') callback();

      openReceiptModal(trx);
      showToast('Pembayaran berhasil! Struk sudah siap dicetak.', 'success');
    } finally {
      hideLoading();
      appState.isProcessingPayment = false;
      if (!appState.qrisExpired) {
        confirmBtn.disabled = false;
      }
    }
  });
}

// ============================================================
// 11. MODAL STRUK (CETAK & EXPORT PDF)
// ============================================================

function openReceiptModal(trx) {
  appState.activeReceipt = trx;
  renderReceipt(trx);
  document.getElementById('receipt-modal')?.classList.remove('hidden');
}

function closeReceiptModal() {
  document.getElementById('receipt-modal')?.classList.add('hidden');
}

function bindReceiptModalEvents() {
  const modal = document.getElementById('receipt-modal');
  document.getElementById('btn-close-receipt')?.addEventListener('click', closeReceiptModal);
  modal?.addEventListener('click', (e) => {
    if (e.target === modal) closeReceiptModal();
  });

  document.getElementById('btn-print-receipt')?.addEventListener('click', () => {
    window.print();
  });

  document.getElementById('btn-pdf-receipt')?.addEventListener('click', () => {
    downloadReceiptPDF(appState.activeReceipt);
  });
}

// ============================================================
// 12. EVENT GLOBAL (LIHAT STRUK, SALIN KODE & TOMBOL ESC)
// ============================================================

function bindGlobalEvents() {
  document.addEventListener('click', (e) => {
    const receiptBtn = e.target.closest('[data-view-receipt]');
    if (receiptBtn) {
      const trxId = receiptBtn.dataset.viewReceipt;
      const found = getTransactions().find((t) => t.id === trxId);
      if (found) openReceiptModal(found);
      return;
    }

    const copyBtn = e.target.closest('[data-copy-text]');
    if (copyBtn) {
      copyToClipboard(copyBtn.dataset.copyText, copyBtn.dataset.copyLabel || 'Kode');
    }
  });

  // Aksesibilitas keyboard: Escape menutup modal yang sedang terbuka
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const receipt = document.getElementById('receipt-modal');
    if (receipt && !receipt.classList.contains('hidden')) {
      closeReceiptModal();
      return;
    }
    const payment = document.getElementById('payment-modal');
    if (payment && !payment.classList.contains('hidden')) {
      closePaymentModal();
    }
  });
}

// ============================================================
// 13. PENGATURAN TEMA (DARK / LIGHT MODE)
// ============================================================

function initTheme() {
  updateThemeToggleUI(getTheme());

  document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextTheme = getTheme() === 'dark' ? 'light' : 'dark';
      setTheme(nextTheme);
      updateThemeToggleUI(nextTheme);

      // Update warna legenda & border Chart.js jika sedang membuka Riwayat
      if (appState.activeView === 'history') {
        renderSpendingChart(getTransactions());
      }

      showToast(nextTheme === 'dark' ? 'Mode gelap diaktifkan.' : 'Mode terang diaktifkan.', 'info', 1800);
    });
  });
}