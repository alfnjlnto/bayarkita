/**
 * ui.js — Seluruh fungsi rendering DOM dinamis untuk aplikasi BayarKita.
 * Fokus mobile-first: SPP & Riwayat tampil sebagai card di HP
 * dan otomatis berubah menjadi tabel rapi di tablet/desktop.
 * Sudah mendukung sinkronisasi UI Light / Dark Mode.
 */

// Metadata tampilan tiap kategori tagihan umum
const BILL_CATEGORY_META = {
  pln: {
    key: 'pln',
    name: 'Listrik PLN',
    shortName: 'PLN',
    label: 'Nomor ID Pelanggan PLN',
    hint: 'Masukkan 8–12 digit angka tanpa spasi.',
    placeholder: 'Contoh: 512345678901',
    icon: 'fa-solid fa-bolt',
    badgeClass: 'bg-amber-50 text-amber-600',
  },
  pdam: {
    key: 'pdam',
    name: 'Air PDAM',
    shortName: 'PDAM',
    label: 'Nomor Pelanggan PDAM',
    hint: 'Masukkan 8–12 digit angka sesuai tagihan air.',
    placeholder: 'Contoh: 80123456',
    icon: 'fa-solid fa-droplet',
    badgeClass: 'bg-sky-50 text-sky-600',
  },
  internet: {
    key: 'internet',
    name: 'Internet & TV Kabel',
    shortName: 'Internet',
    label: 'Nomor Pelanggan Internet',
    hint: 'Masukkan 8–12 digit angka (IndiHome / Biznet / MyRepublic).',
    placeholder: 'Contoh: 122334455661',
    icon: 'fa-solid fa-wifi',
    badgeClass: 'bg-indigo-50 text-indigo-600',
  },
  seminar: {
    key: 'seminar',
    name: 'Seminar / Event',
    shortName: 'Seminar',
    label: 'Kode Registrasi / Referensi Seminar',
    hint: 'Boleh huruf & angka (alfanumerik), 8–12 karakter.',
    placeholder: 'Contoh: SEM202601',
    icon: 'fa-solid fa-ticket',
    badgeClass: 'bg-rose-50 text-rose-600',
  },
};

// Instance global Chart.js agar bisa di-destroy sebelum render ulang
let spendingChartInstance = null;

function getCategoryStyle(category) {
  const map = {
    PLN: { icon: 'fa-solid fa-bolt', wrap: 'bg-amber-50 text-amber-600' },
    PDAM: { icon: 'fa-solid fa-droplet', wrap: 'bg-sky-50 text-sky-600' },
    Internet: { icon: 'fa-solid fa-wifi', wrap: 'bg-indigo-50 text-indigo-600' },
    Seminar: { icon: 'fa-solid fa-ticket', wrap: 'bg-rose-50 text-rose-600' },
    SPP: { icon: 'fa-solid fa-graduation-cap', wrap: 'bg-brand-50 text-brand-700' },
    Pulsa: { icon: 'fa-solid fa-mobile-screen-button', wrap: 'bg-emerald-50 text-emerald-600' },
  };
  return map[category] || { icon: 'fa-solid fa-receipt', wrap: 'bg-slate-100 text-slate-600' };
}

// ============================================================
// 1. HEADER USER, BERANDA: SALDO & TRANSAKSI TERBARU
// ============================================================

function renderUserUI(user) {
  const isLoggedIn = Boolean(user?.isLoggedIn);
  const initials = isLoggedIn ? getInitials(user.name) : 'TM';
  const fullName = isLoggedIn ? user.name : 'Tamu Demo';
  const shortName = isLoggedIn ? String(user.name).trim().split(/\s+/)[0] : 'Masuk';
  const label = isLoggedIn ? 'Halo, Selamat Datang' : 'Ketuk untuk Masuk';

  const hInit = document.getElementById('home-user-initials');
  const hLabel = document.getElementById('home-user-label');
  const hName = document.getElementById('home-user-name');
  const dInit = document.getElementById('desktop-user-initials');
  const dName = document.getElementById('desktop-user-name');

  if (hInit) hInit.textContent = initials;
  if (hLabel) hLabel.textContent = label;
  if (hName) {
    hName.innerHTML = `<span class="truncate">${escapeHtml(fullName)}</span><i class="fa-solid fa-chevron-right text-[10px] text-teal-200 shrink-0"></i>`;
  }
  if (dInit) dInit.textContent = initials;
  if (dName) dName.textContent = shortName;
}

function renderBalance(balance, isHidden = false) {
  const balanceEl = document.getElementById('home-balance');
  const toggleBtn = document.getElementById('btn-toggle-balance');

  if (balanceEl) {
    balanceEl.textContent = isHidden ? 'Rp •••••••' : formatRupiah(balance);
  }
  if (toggleBtn) {
    const icon = toggleBtn.querySelector('i');
    if (icon) {
      icon.className = isHidden ? 'fa-regular fa-eye-slash text-sm' : 'fa-regular fa-eye text-sm';
    }
    toggleBtn.setAttribute('aria-pressed', isHidden ? 'true' : 'false');
  }
}

function renderHomeRecent(transactions = []) {
  const container = document.getElementById('home-recent-list');
  if (!container) return;

  if (!transactions.length) {
    container.innerHTML = `
      <div class="text-center py-6 text-slate-400">
        <i class="fa-regular fa-folder-open text-2xl mb-1.5"></i>
        <p class="text-xs font-medium">Belum ada transaksi. Yuk coba cek tagihan atau isi pulsa!</p>
      </div>
    `;
    return;
  }

  container.innerHTML = transactions
    .slice(0, 4)
    .map((trx) => {
      const style = getCategoryStyle(trx.category);
      return `
        <button type="button" data-view-receipt="${escapeHtml(trx.id)}"
          class="w-full text-left flex items-center gap-3 p-3 rounded-xl border border-slate-100 hover:bg-slate-50 active:scale-[0.99] transition">
          <span class="w-10 h-10 rounded-xl ${style.wrap} flex items-center justify-center shrink-0">
            <i class="${style.icon} text-sm"></i>
          </span>
          <div class="min-w-0 flex-1">
            <p class="text-xs sm:text-sm font-bold text-slate-800 truncate">${escapeHtml(trx.title)}</p>
            <p class="text-[11px] text-slate-500 truncate">${escapeHtml(trx.targetNumber)} • ${escapeHtml(formatDateTimeID(trx.date))}</p>
          </div>
          <div class="text-right shrink-0">
            <p class="text-xs sm:text-sm font-extrabold text-slate-900">-${formatRupiah(trx.total)}</p>
            <span class="inline-block text-[10px] font-bold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded">Lunas</span>
          </div>
        </button>
      `;
    })
    .join('');
}

// ============================================================
// 2. TAGIHAN UMUM (PLN, PDAM, INTERNET, SEMINAR)
// ============================================================

function updateBillFormMeta(category) {
  const meta = BILL_CATEGORY_META[category] || BILL_CATEGORY_META.pln;
  const label = document.getElementById('bill-input-label');
  const hint = document.getElementById('bill-input-hint');
  const input = document.getElementById('bill-customer-id');
  const err = document.getElementById('bill-error');

  if (label) label.textContent = meta.label;
  if (hint) hint.textContent = meta.hint;
  if (input) {
    input.placeholder = meta.placeholder;
    input.value = '';
    input.setAttribute('inputmode', category === 'seminar' ? 'text' : 'numeric');
    input.setAttribute('maxlength', '12');
  }
  if (err) {
    err.textContent = '';
    err.classList.add('hidden');
  }

  document.querySelectorAll('.bill-cat-btn').forEach((btn) => {
    const isActive = btn.dataset.category === category;
    btn.classList.toggle('is-active', isActive);
    btn.setAttribute('aria-selected', isActive ? 'true' : 'false');
  });
}

function renderBillSampleChips(category) {
  const wrap = document.getElementById('bill-sample-chips');
  if (!wrap) return;

  const list = billData[category] || {};
  wrap.innerHTML = Object.entries(list)
    .map(([id, info]) => {
      const isPaid = info.status === 'paid' || isRefPaid(`${category}:${id}`);
      return `
        <button type="button" data-sample-bill="${escapeHtml(id)}"
          class="px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold transition ${
            isPaid
              ? 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100'
              : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-brand-500 hover:text-brand-700'
          }">
          ${escapeHtml(id)}${isPaid ? ' ✓' : ''}
        </button>
      `;
    })
    .join('');
}

function renderBillEmptyState() {
  const container = document.getElementById('bill-result');
  if (!container) return;
  container.className = 'bg-white rounded-2xl border border-dashed border-slate-300 p-6 text-center text-slate-400';
  container.innerHTML = `
    <i class="fa-solid fa-file-invoice text-3xl mb-2 text-slate-300"></i>
    <p class="text-sm font-semibold text-slate-500">Hasil cek tagihan muncul di sini</p>
    <p class="text-xs mt-1">Pilih kategori dan masukkan nomor pelanggan untuk melihat rincian.</p>
  `;
}

function renderBillNotFound(category, customerId) {
  const meta = BILL_CATEGORY_META[category] || BILL_CATEGORY_META.pln;
  const container = document.getElementById('bill-result');
  if (!container) return;
  container.className = 'bg-white rounded-2xl border border-rose-200 p-6 text-center';
  container.innerHTML = `
    <div class="w-12 h-12 rounded-2xl bg-rose-50 text-rose-500 flex items-center justify-center mx-auto mb-3 text-xl">
      <i class="fa-solid fa-circle-exclamation"></i>
    </div>
    <p class="text-sm font-bold text-slate-900">Tagihan Tidak Ditemukan</p>
    <p class="text-xs text-slate-500 mt-1">
      Nomor <span class="font-bold text-slate-700">${escapeHtml(customerId)}</span> belum terdaftar di layanan ${escapeHtml(meta.name)}. Coba ketuk salah satu ID Demo di samping.
    </p>
  `;
}

function renderBillResult(category, customerId, bill, alreadyPaid) {
  const meta = BILL_CATEGORY_META[category] || BILL_CATEGORY_META.pln;
  const container = document.getElementById('bill-result');
  if (!container) return;

  const total = (bill.baseAmount || 0) + (bill.penalty || 0);

  // Baris detail tambahan sesuai kategori
  let extraRow = '';
  if (category === 'pln' && bill.tariff) {
    extraRow = `<div class="flex justify-between gap-3"><span class="text-slate-500">Tarif / Daya</span><span class="font-semibold text-slate-800 text-right">${escapeHtml(bill.tariff)}</span></div>`;
  } else if (category === 'pdam' && bill.usage) {
    extraRow = `<div class="flex justify-between gap-3"><span class="text-slate-500">Pemakaian Air</span><span class="font-semibold text-slate-800 text-right">${escapeHtml(bill.usage)} (${escapeHtml(bill.area || '')})</span></div>`;
  } else if (category === 'internet' && bill.provider) {
    extraRow = `<div class="flex justify-between gap-3"><span class="text-slate-500">Paket</span><span class="font-semibold text-slate-800 text-right">${escapeHtml(bill.provider)} • ${escapeHtml(bill.package || '')}</span></div>`;
  } else if (category === 'seminar' && bill.provider) {
    extraRow = `<div class="flex justify-between gap-3"><span class="text-slate-500">Penyelenggara</span><span class="font-semibold text-slate-800 text-right">${escapeHtml(bill.provider)}</span></div>`;
  }

  container.className = 'bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden';
  container.innerHTML = `
    <div class="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
      <div class="flex items-center gap-3 min-w-0">
        <span class="w-10 h-10 rounded-xl ${meta.badgeClass} flex items-center justify-center shrink-0">
          <i class="${meta.icon}"></i>
        </span>
        <div class="min-w-0">
          <h3 class="text-sm font-extrabold text-slate-900 truncate">${escapeHtml(meta.name)}</h3>
          <p class="text-[11px] font-medium text-slate-500">ID: ${escapeHtml(customerId)}</p>
        </div>
      </div>
      <span class="shrink-0 px-2.5 py-1 rounded-full text-[11px] font-bold ${
        alreadyPaid ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
      }">
        ${alreadyPaid ? '<i class="fa-solid fa-circle-check mr-1"></i>Lunas' : '<i class="fa-solid fa-clock mr-1"></i>Belum Lunas'}
      </span>
    </div>

    <div class="p-5 space-y-2.5 text-xs sm:text-sm">
      <div class="flex justify-between gap-3">
        <span class="text-slate-500">Nama Pelanggan</span>
        <span class="font-bold text-slate-900 text-right">${escapeHtml(bill.name)}</span>
      </div>
      <div class="flex justify-between gap-3">
        <span class="text-slate-500">${category === 'seminar' ? 'Nama Event' : 'Alamat'}</span>
        <span class="font-medium text-slate-700 text-right max-w-[60%]">${escapeHtml(bill.address)}</span>
      </div>
      ${extraRow}
      <div class="flex justify-between gap-3">
        <span class="text-slate-500">Periode / Jadwal</span>
        <span class="font-semibold text-slate-800 text-right">${escapeHtml(bill.period)}</span>
      </div>
      <div class="flex justify-between gap-3">
        <span class="text-slate-500">Jatuh Tempo</span>
        <span class="font-semibold text-slate-800 text-right">${escapeHtml(formatDateID(bill.dueDate))}</span>
      </div>

      <div class="my-3 pt-3 border-t border-dashed border-slate-200 space-y-2">
        <div class="flex justify-between gap-3">
          <span class="text-slate-500">Tagihan Pokok</span>
          <span class="font-semibold text-slate-800">${formatRupiah(bill.baseAmount)}</span>
        </div>
        <div class="flex justify-between gap-3">
          <span class="text-slate-500">Denda Keterlambatan</span>
          <span class="font-semibold ${bill.penalty > 0 ? 'text-rose-600' : 'text-slate-800'}">${formatRupiah(bill.penalty || 0)}</span>
        </div>
      </div>

      <div class="bg-brand-50 border border-brand-100 rounded-xl px-4 py-3 flex items-center justify-between">
        <span class="text-xs sm:text-sm font-bold text-slate-700">Total Tagihan</span>
        <span class="text-lg sm:text-xl font-extrabold text-brand-700">${formatRupiah(total)}</span>
      </div>

      ${
        alreadyPaid
          ? `
        <div class="pt-2">
          <button type="button" disabled class="w-full py-3 rounded-xl bg-slate-100 text-slate-400 text-sm font-bold">
            <i class="fa-solid fa-check-double mr-1.5"></i>Tagihan Sudah Lunas
          </button>
          <p class="text-[11px] text-center text-slate-400 mt-2">Tagihan ini tidak perlu dibayar ulang.</p>
        </div>`
          : `
        <div class="pt-2">
          <button type="button" id="btn-pay-bill" class="w-full hero-gradient text-white text-sm font-bold py-3.5 rounded-xl shadow-sm hover:opacity-95 active:scale-[0.99] transition min-h-[46px]">
            Pilih Metode Pembayaran <i class="fa-solid fa-arrow-right ml-1"></i>
          </button>
        </div>`
      }
    </div>
  `;
}

// ============================================================
// 3. BIAYA KULIAH / SPP (VIA NIM & KODE TAGIHAN)
// ============================================================

function renderSppSampleChips() {
  const nimWrap = document.getElementById('spp-sample-nims');
  const codeWrap = document.getElementById('spp-sample-codes');

  if (nimWrap) {
    nimWrap.innerHTML = Object.entries(sppStudents)
      .map(
        ([nim, student]) => `
        <button type="button" data-sample-nim="${escapeHtml(nim)}"
          class="px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 hover:border-brand-500 hover:text-brand-700 text-[11px] font-semibold text-slate-700 transition">
          ${escapeHtml(nim)} <span class="text-slate-400 font-normal">(${escapeHtml(student.name.split(' ')[0])})</span>
        </button>
      `
      )
      .join('');
  }

  if (codeWrap) {
    codeWrap.innerHTML = Object.entries(sppBillCodes)
      .map(([code, item]) => {
        const isPaid = item.status === 'paid' || isRefPaid(`sppcode:${code}`);
        return `
          <button type="button" data-sample-code="${escapeHtml(code)}"
            class="px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold transition ${
              isPaid
                ? 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100'
                : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-brand-500 hover:text-brand-700'
            }">
            ${escapeHtml(code)}${isPaid ? ' ✓' : ''}
          </button>
        `;
      })
      .join('');
  }
}

function renderSppStudentCard(nim, student, paidCount, unpaidCount) {
  const card = document.getElementById('spp-student-card');
  if (!card) return;

  card.classList.remove('hidden');
  card.innerHTML = `
    <div class="bg-white rounded-2xl border border-brand-100 shadow-sm p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div class="flex items-center gap-3 min-w-0">
        <div class="w-12 h-12 rounded-2xl hero-gradient text-white flex items-center justify-center font-extrabold text-base shrink-0">
          ${escapeHtml(getInitials(student.name))}
        </div>
        <div class="min-w-0">
          <h3 class="text-sm sm:text-base font-extrabold text-slate-900 truncate">${escapeHtml(student.name)}</h3>
          <p class="text-xs text-slate-500 truncate">${escapeHtml(nim)} • ${escapeHtml(student.major)} (${escapeHtml(student.className)})</p>
          <p class="text-[11px] font-semibold text-brand-700 mt-0.5">Semester ${escapeHtml(student.semesterLabel)}</p>
        </div>
      </div>
      <div class="flex items-center gap-2 text-xs shrink-0">
        <span class="px-2.5 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 font-bold">
          <i class="fa-solid fa-check mr-1"></i>${paidCount} Lunas
        </span>
        <span class="px-2.5 py-1.5 rounded-xl bg-amber-50 text-amber-700 font-bold">
          <i class="fa-solid fa-clock mr-1"></i>${unpaidCount} Belum Lunas
        </span>
      </div>
    </div>
  `;
}

function renderSppBillsList(nim, student, selectedIds = new Set()) {
  const container = document.getElementById('spp-bills-container');
  if (!container) return;

  const bills = student.bills || [];
  let paidCount = 0;
  let unpaidCount = 0;

  bills.forEach((b) => {
    const isPaid = b.status === 'paid' || isRefPaid(`spp:${nim}:${b.id}`);
    if (isPaid) paidCount++;
    else unpaidCount++;
  });

  renderSppStudentCard(nim, student, paidCount, unpaidCount);

  // Tampilan Mobile: Card List nyaman disentuh
  const mobileCards = bills
    .map((bill, idx) => {
      const isPaid = bill.status === 'paid' || isRefPaid(`spp:${nim}:${bill.id}`);
      const isChecked = !isPaid && selectedIds.has(bill.id);
      return `
        <label class="block rounded-2xl border p-4 transition ${
          isPaid
            ? 'bg-slate-50 border-slate-200 opacity-80 cursor-not-allowed'
            : isChecked
            ? 'bg-brand-50 border-brand-500 ring-1 ring-brand-500/30 cursor-pointer'
            : 'bg-white border-slate-200 hover:border-brand-300 cursor-pointer'
        }">
          <div class="flex items-start gap-3">
            <input type="checkbox"
              aria-label="Pilih ${escapeHtml(bill.desc)}"
              data-spp-check="${escapeHtml(bill.id)}"
              ${isPaid ? 'disabled' : ''}
              ${isChecked ? 'checked' : ''}
              class="mt-1 w-5 h-5 rounded border-slate-300 accent-teal-600 shrink-0" />
            <div class="flex-1 min-w-0">
              <div class="flex items-start justify-between gap-2">
                <p class="text-xs font-bold text-slate-900 leading-snug">
                  <span class="text-slate-400 mr-1">#${idx + 1}</span>${escapeHtml(bill.desc)}
                </p>
                <span class="shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  isPaid ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                }">${isPaid ? 'Lunas' : 'Belum Lunas'}</span>
              </div>
              <div class="flex items-center justify-between mt-2.5">
                <span class="text-[11px] text-slate-500">Jatuh tempo: ${escapeHtml(formatDateID(bill.dueDate))}</span>
                <span class="text-sm font-extrabold ${isPaid ? 'text-slate-400 line-through' : 'text-brand-700'}">${formatRupiah(bill.amount)}</span>
              </div>
            </div>
          </div>
        </label>
      `;
    })
    .join('');

  // Tampilan Tablet/Desktop: Tabel Lengkap
  const desktopRows = bills
    .map((bill, idx) => {
      const isPaid = bill.status === 'paid' || isRefPaid(`spp:${nim}:${bill.id}`);
      const isChecked = !isPaid && selectedIds.has(bill.id);
      return `
        <tr class="border-t border-slate-100 transition ${
          isPaid ? 'bg-slate-50/70 text-slate-400' : isChecked ? 'bg-brand-50/60' : 'hover:bg-slate-50'
        }">
          <td class="px-4 py-3.5 text-xs font-semibold text-slate-500">${idx + 1}</td>
          <td class="px-4 py-3.5 text-sm font-semibold ${isPaid ? 'text-slate-500' : 'text-slate-800'}">
            ${escapeHtml(bill.desc)}
            <span class="block text-[11px] font-normal text-slate-400">Jatuh tempo: ${escapeHtml(formatDateID(bill.dueDate))}</span>
          </td>
          <td class="px-4 py-3.5 text-sm font-bold text-right ${isPaid ? 'text-slate-400 line-through' : 'text-slate-900'}">${formatRupiah(bill.amount)}</td>
          <td class="px-4 py-3.5 text-center">
            <span class="inline-block px-2.5 py-1 rounded-full text-[11px] font-bold ${
              isPaid ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
            }">${isPaid ? 'Lunas' : 'Belum Lunas'}</span>
          </td>
          <td class="px-4 py-3.5 text-center">
            <input type="checkbox"
              aria-label="Pilih ${escapeHtml(bill.desc)}"
              data-spp-check="${escapeHtml(bill.id)}"
              ${isPaid ? 'disabled' : ''}
              ${isChecked ? 'checked' : ''}
              class="w-4 h-4 rounded border-slate-300 accent-teal-600 cursor-pointer disabled:cursor-not-allowed" />
          </td>
        </tr>
      `;
    })
    .join('');

  container.innerHTML = `
    <div class="md:hidden space-y-2.5 pb-4">${mobileCards}</div>
    <div class="hidden md:block bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500 font-bold">
              <th class="px-4 py-3 w-12">No</th>
              <th class="px-4 py-3">Deskripsi Tagihan</th>
              <th class="px-4 py-3 text-right">Jumlah</th>
              <th class="px-4 py-3 text-center">Status</th>
              <th class="px-4 py-3 text-center w-20">Pilih</th>
            </tr>
          </thead>
          <tbody>${desktopRows}</tbody>
        </table>
      </div>
    </div>
  `;
}

function renderSppEmptyOrError(title, message, isError = false) {
  const card = document.getElementById('spp-student-card');
  const container = document.getElementById('spp-bills-container');
  const summary = document.getElementById('spp-summary-bar');

  if (card) card.classList.add('hidden');
  if (summary) summary.classList.add('hidden');
  if (!container) return;

  container.innerHTML = `
    <div class="bg-white rounded-2xl border ${isError ? 'border-rose-200' : 'border-dashed border-slate-300'} p-6 text-center">
      <div class="w-12 h-12 rounded-2xl ${isError ? 'bg-rose-50 text-rose-500' : 'bg-slate-100 text-slate-400'} flex items-center justify-center mx-auto mb-3 text-xl">
        <i class="fa-solid ${isError ? 'fa-user-xmark' : 'fa-graduation-cap'}"></i>
      </div>
      <p class="text-sm font-bold text-slate-800">${escapeHtml(title)}</p>
      <p class="text-xs text-slate-500 mt-1">${escapeHtml(message)}</p>
    </div>
  `;
}

function updateSppSummaryBar(count, total, allUnpaidSelected, hasUnpaid) {
  const bar = document.getElementById('spp-summary-bar');
  const countEl = document.getElementById('spp-selected-count');
  const totalEl = document.getElementById('spp-selected-total');
  const selectAllBtn = document.getElementById('spp-select-all');
  const payBtn = document.getElementById('btn-pay-spp');

  if (!bar) return;
  if (!hasUnpaid) {
    bar.classList.add('hidden');
    return;
  }

  bar.classList.remove('hidden');
  if (countEl) countEl.textContent = String(count);
  if (totalEl) totalEl.textContent = formatRupiah(total);
  if (selectAllBtn) selectAllBtn.textContent = allUnpaidSelected ? 'Batal Pilih' : 'Pilih Semua';
  if (payBtn) {
    payBtn.disabled = count === 0;
    payBtn.classList.toggle('opacity-50', count === 0);
  }
}

function renderSppCodeResult(record, alreadyPaid) {
  const container = document.getElementById('spp-code-result');
  if (!container) return;

  if (!record) {
    container.innerHTML = `
      <div class="bg-white rounded-2xl border border-rose-200 p-6 text-center">
        <div class="w-12 h-12 rounded-2xl bg-rose-50 text-rose-500 flex items-center justify-center mx-auto mb-3 text-xl">
          <i class="fa-solid fa-circle-exclamation"></i>
        </div>
        <p class="text-sm font-bold text-slate-900">Kode Tagihan Tidak Ditemukan</p>
        <p class="text-xs text-slate-500 mt-1">Periksa kembali kode tagihan kamu atau ketuk salah satu Kode Demo di atas.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = `
    <div class="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
      <div class="px-5 py-3.5 bg-slate-50 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
        <p class="text-xs font-extrabold text-slate-800 break-all">
          ${escapeHtml(record.code)} <span class="text-slate-300 mx-1">|</span>
          ${escapeHtml(record.desc)} <span class="text-slate-300 mx-1">|</span>
          Semester ${escapeHtml(record.semester)}
        </p>
        <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold shrink-0 ${
          alreadyPaid ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
        }">${alreadyPaid ? 'Lunas' : 'Belum Lunas'}</span>
      </div>
      <div class="p-5 space-y-2.5 text-xs sm:text-sm">
        <div class="flex justify-between gap-2">
          <span class="text-slate-500">Nama Mahasiswa</span>
          <span class="font-bold text-slate-900 text-right">${escapeHtml(record.studentName)}</span>
        </div>
        <div class="flex justify-between gap-2">
          <span class="text-slate-500">NIM</span>
          <span class="font-semibold text-slate-800">${escapeHtml(record.nim)}</span>
        </div>
        <div class="flex justify-between gap-2">
          <span class="text-slate-500">Jatuh Tempo</span>
          <span class="font-semibold text-slate-800">${escapeHtml(formatDateID(record.dueDate))}</span>
        </div>
        <div class="bg-brand-50 border border-brand-100 rounded-xl px-4 py-3 flex items-center justify-between mt-2">
          <span class="font-bold text-slate-700">Nominal Tagihan</span>
          <span class="text-lg font-extrabold text-brand-700">${formatRupiah(record.amount)}</span>
        </div>
        ${
          alreadyPaid
            ? `<button type="button" disabled class="w-full mt-2 py-3 rounded-xl bg-slate-100 text-slate-400 text-sm font-bold">Tagihan Sudah Lunas</button>`
            : `<button type="button" id="btn-pay-spp-code" class="w-full mt-2 hero-gradient text-white text-sm font-bold py-3.5 rounded-xl hover:opacity-95 active:scale-[0.99] transition min-h-[46px]">Bayar Kode Tagihan <i class="fa-solid fa-arrow-right ml-1"></i></button>`
        }
      </div>
    </div>
  `;
}

// ============================================================
// 4. PULSA & PAKET DATA (LOGO SVG INLINE 6 PROVIDER)
// ============================================================

function getProviderLogoSVG(prov) {
  const shapes = {
    telkomsel: `<circle cx="20" cy="20" r="19" fill="#dc2626"/><path d="M12 13h16v4h-6v11h-4V17h-6z" fill="#fff"/>`,
    xl: `<circle cx="20" cy="20" r="19" fill="#1d4ed8"/><text x="20" y="25" text-anchor="middle" fill="#fff" font-size="14" font-weight="800" font-family="sans-serif">XL</text>`,
    indosat: `<circle cx="20" cy="20" r="19" fill="#eab308"/><text x="20" y="24.5" text-anchor="middle" fill="#1e293b" font-size="11" font-weight="800" font-family="sans-serif">IM3</text>`,
    tri: `<circle cx="20" cy="20" r="19" fill="#7e22ce"/><text x="20" y="26" text-anchor="middle" fill="#fff" font-size="18" font-weight="800" font-family="sans-serif">3</text>`,
    smartfren: `<circle cx="20" cy="20" r="19" fill="#be123c"/><text x="20" y="24.5" text-anchor="middle" fill="#fff" font-size="12" font-weight="800" font-family="sans-serif">sf</text>`,
    axis: `<circle cx="20" cy="20" r="19" fill="#9333ea"/><text x="20" y="24" text-anchor="middle" fill="#fff" font-size="9.5" font-weight="800" font-family="sans-serif">AXIS</text>`,
  };
  return `<svg viewBox="0 0 40 40" class="w-9 h-9 shrink-0" aria-hidden="true">${
    shapes[prov.id] || `<circle cx="20" cy="20" r="19" fill="${escapeHtml(prov.color)}"/>`
  }</svg>`;
}

function renderTopupProviders(selectedProviderId = null) {
  const grid = document.getElementById('topup-provider-grid');
  if (!grid) return;

  grid.innerHTML = providers
    .map((prov) => {
      const active = prov.id === selectedProviderId;
      return `
        <button type="button" data-provider-id="${escapeHtml(prov.id)}" aria-pressed="${active ? 'true' : 'false'}"
          class="provider-card ${active ? 'is-active' : ''} flex flex-col items-center justify-center gap-1 p-2.5 rounded-xl border border-slate-200 bg-white hover:border-brand-400 transition min-h-[72px]">
          ${getProviderLogoSVG(prov)}
          <span class="text-[10px] font-semibold text-slate-700 text-center leading-tight">${escapeHtml(prov.name.split(' ')[0])}</span>
        </button>
      `;
    })
    .join('');
}

function updateTopupDetectedBadge(provider) {
  const badge = document.getElementById('topup-detected-provider');
  if (!badge) return;
  if (!provider) {
    badge.classList.add('hidden');
    badge.textContent = '';
    return;
  }
  badge.classList.remove('hidden');
  badge.textContent = provider.name.split(' ')[0];
  badge.style.backgroundColor = provider.bgSoft;
  badge.style.color = provider.color;
}

function renderTopupNominals(selectedAmount = null) {
  const grid = document.getElementById('topup-nominal-grid');
  if (!grid) return;

  grid.innerHTML = pulsaNominals
    .map((item) => {
      const active = item.amount === selectedAmount;
      return `
        <button type="button" data-nominal="${item.amount}" data-price="${item.price}" aria-pressed="${active ? 'true' : 'false'}"
          class="nominal-card ${active ? 'is-active' : ''} text-left p-3.5 rounded-xl border border-slate-200 bg-white hover:border-brand-400 transition min-h-[68px]">
          <p class="text-sm font-extrabold text-slate-900">${formatRupiah(item.amount)}</p>
          <p class="text-[11px] font-medium text-brand-700 mt-0.5">Harga: ${formatRupiah(item.price)}</p>
        </button>
      `;
    })
    .join('');
}

function renderTopupPackages(selectedPackageId = null) {
  const grid = document.getElementById('topup-package-grid');
  if (!grid) return;

  grid.innerHTML = dataPackages
    .map((pkg) => {
      const active = pkg.id === selectedPackageId;
      return `
        <button type="button" data-package-id="${escapeHtml(pkg.id)}" aria-pressed="${active ? 'true' : 'false'}"
          class="package-card ${active ? 'is-active' : ''} text-left p-3.5 rounded-xl border border-slate-200 bg-white hover:border-brand-400 transition">
          <div class="flex items-start justify-between gap-2">
            <p class="text-xs sm:text-sm font-extrabold text-slate-900">${escapeHtml(pkg.name)}</p>
            <i class="fa-solid fa-wifi text-brand-600 text-xs mt-0.5 shrink-0"></i>
          </div>
          <p class="text-[11px] text-slate-500 mt-0.5">${escapeHtml(pkg.detail)}</p>
          <p class="text-sm font-extrabold text-brand-700 mt-2">${formatRupiah(pkg.price)}</p>
        </button>
      `;
    })
    .join('');
}

function updateTopupPreview({ phone, provider, productLabel, price }) {
  const pPhone = document.getElementById('prev-phone');
  const pProv = document.getElementById('prev-provider');
  const pProd = document.getElementById('prev-product');
  const pPrice = document.getElementById('prev-price');

  if (pPhone) pPhone.textContent = phone || '-';
  if (pProv) pProv.textContent = provider ? provider.name : '-';
  if (pProd) pProd.textContent = productLabel || '-';
  if (pPrice) pPrice.textContent = formatRupiah(price || 0);
}

// ============================================================
// 5. RIWAYAT TRANSAKSI & STATISTIK CHART.JS
// ============================================================

function renderHistory(filteredTransactions = [], totalCountAll = 0, totalSpentAll = 0) {
  const countEl = document.getElementById('history-total-count');
  const spentEl = document.getElementById('history-total-spent');
  const container = document.getElementById('history-container');

  if (countEl) countEl.textContent = String(totalCountAll);
  if (spentEl) spentEl.textContent = formatRupiah(totalSpentAll);
  if (!container) return;

  if (!filteredTransactions.length) {
    container.innerHTML = `
      <div class="bg-white rounded-2xl border border-dashed border-slate-300 p-8 text-center text-slate-400">
        <i class="fa-solid fa-clock-rotate-left text-3xl mb-2 text-slate-300"></i>
        <p class="text-sm font-bold text-slate-600">${totalCountAll ? 'Transaksi tidak cocok dengan filter' : 'Belum ada riwayat transaksi'}</p>
        <p class="text-xs mt-1">${totalCountAll ? 'Ubah kata kunci pencarian atau pilih "Semua Kategori".' : 'Transaksi yang berhasil dibayar bakal tersimpan otomatis di sini.'}</p>
      </div>
    `;
    return;
  }

  // Mobile Card List
  const mobileCards = filteredTransactions
    .map((trx) => {
      const style = getCategoryStyle(trx.category);
      return `
        <div class="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 space-y-2.5">
          <div class="flex items-start gap-3">
            <span class="w-10 h-10 rounded-xl ${style.wrap} flex items-center justify-center shrink-0">
              <i class="${style.icon} text-sm"></i>
            </span>
            <div class="min-w-0 flex-1">
              <div class="flex items-start justify-between gap-2">
                <p class="text-xs font-extrabold text-slate-900 leading-snug">${escapeHtml(trx.title)}</p>
                <span class="shrink-0 text-[10px] font-bold bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded-full">Lunas</span>
              </div>
              <p class="text-[11px] text-slate-500 mt-0.5">${escapeHtml(trx.id)} • ${escapeHtml(formatDateTimeID(trx.date))}</p>
              <p class="text-[11px] text-slate-600 mt-0.5 truncate">${escapeHtml(trx.customerName)} (${escapeHtml(trx.targetNumber)})</p>
            </div>
          </div>
          <div class="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
            <div>
              <p class="text-[10px] text-slate-400 font-semibold">${escapeHtml(trx.method)}</p>
              <p class="text-sm font-extrabold text-brand-700">${formatRupiah(trx.total)}</p>
            </div>
            <button type="button" data-view-receipt="${escapeHtml(trx.id)}"
              class="px-3.5 py-2 rounded-xl bg-brand-50 hover:bg-brand-100 text-brand-700 text-xs font-bold transition min-h-[38px]">
              <i class="fa-solid fa-receipt mr-1"></i>Struk
            </button>
          </div>
        </div>
      `;
    })
    .join('');

  // Desktop Table
  const desktopRows = filteredTransactions
    .map((trx) => {
      const style = getCategoryStyle(trx.category);
      return `
        <tr class="border-t border-slate-100 hover:bg-slate-50 transition">
          <td class="px-4 py-3 text-xs">
            <span class="font-bold text-slate-800 block">${escapeHtml(trx.id)}</span>
            <span class="text-slate-400">${escapeHtml(formatDateTimeID(trx.date))}</span>
          </td>
          <td class="px-4 py-3">
            <span class="inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-lg ${style.wrap}">
              <i class="${style.icon} text-[11px]"></i>${escapeHtml(trx.category)}
            </span>
          </td>
          <td class="px-4 py-3 text-xs">
            <span class="font-bold text-slate-800 block">${escapeHtml(trx.title)}</span>
            <span class="text-slate-500">${escapeHtml(trx.customerName)} • ${escapeHtml(trx.targetNumber)}</span>
          </td>
          <td class="px-4 py-3 text-xs font-medium text-slate-600">${escapeHtml(trx.method)}</td>
          <td class="px-4 py-3 text-sm font-extrabold text-right text-slate-900">${formatRupiah(trx.total)}</td>
          <td class="px-4 py-3 text-center">
            <button type="button" data-view-receipt="${escapeHtml(trx.id)}"
              class="px-3 py-1.5 rounded-lg bg-brand-50 hover:bg-brand-100 text-brand-700 text-xs font-bold transition">
              <i class="fa-solid fa-receipt mr-1"></i>Struk
            </button>
          </td>
        </tr>
      `;
    })
    .join('');

  container.innerHTML = `
    <div class="md:hidden space-y-2.5">${mobileCards}</div>
    <div class="hidden md:block bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500 font-bold">
              <th class="px-4 py-3">ID &amp; Waktu</th>
              <th class="px-4 py-3">Kategori</th>
              <th class="px-4 py-3">Layanan &amp; Tujuan</th>
              <th class="px-4 py-3">Metode</th>
              <th class="px-4 py-3 text-right">Total</th>
              <th class="px-4 py-3 text-center">Aksi</th>
            </tr>
          </thead>
          <tbody>${desktopRows}</tbody>
        </table>
      </div>
    </div>
  `;
}

function renderSpendingChart(transactions = []) {
  const wrapper = document.getElementById('chart-wrapper');
  const emptyMsg = document.getElementById('chart-empty-msg');
  const canvas = document.getElementById('spending-chart');
  if (!wrapper || !emptyMsg || !canvas) return;

  if (spendingChartInstance) {
    spendingChartInstance.destroy();
    spendingChartInstance = null;
  }

  if (!transactions.length) {
    wrapper.classList.add('hidden');
    emptyMsg.textContent = 'Belum ada data transaksi untuk ditampilkan di grafik.';
    emptyMsg.classList.remove('hidden');
    return;
  }

  if (typeof Chart !== 'function') {
    wrapper.classList.add('hidden');
    emptyMsg.textContent = 'Grafik tidak dapat dimuat (pastikan koneksi internet aktif).';
    emptyMsg.classList.remove('hidden');
    return;
  }

  const isDark = document.documentElement.classList.contains('dark');
  const totalsMap = {};
  transactions.forEach((trx) => {
    const key = trx.category || 'Lainnya';
    totalsMap[key] = (totalsMap[key] || 0) + (Number(trx.total) || 0);
  });

  const colorMap = {
    PLN: '#f59e0b',
    PDAM: '#0ea5e9',
    Internet: '#6366f1',
    Seminar: '#f43f5e',
    SPP: '#0d9488',
    Pulsa: '#10b981',
  };

  const labels = Object.keys(totalsMap);
  const values = Object.values(totalsMap);
  const bgColors = labels.map((lbl) => colorMap[lbl] || '#64748b');

  wrapper.classList.remove('hidden');
  emptyMsg.classList.add('hidden');

  spendingChartInstance = new Chart(canvas, {
    type: 'doughnut',
    data: {
      labels,
      datasets: [
        {
          data: values,
          backgroundColor: bgColors,
          borderWidth: 2,
          borderColor: isDark ? '#1e293b' : '#ffffff',
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '58%',
      plugins: {
        legend: {
          position: 'bottom',
          labels: {
            color: isDark ? '#cbd5e1' : '#334155',
            usePointStyle: true,
            boxWidth: 8,
            padding: 12,
            font: { family: '"Plus Jakarta Sans", sans-serif', size: 11, weight: '600' },
          },
        },
        tooltip: {
          callbacks: {
            label(ctx) {
              return ` ${ctx.label}: ${formatRupiah(ctx.raw)}`;
            },
          },
        },
      },
    },
  });
}

// ============================================================
// 6. MODAL PEMBAYARAN (VA TERVALIDASI / QRIS / TELLER) & STRUK
// ============================================================

function renderPaymentSummary(pending) {
  const titleEl = document.getElementById('pm-title');
  const subEl = document.getElementById('pm-subtitle');
  const itemsEl = document.getElementById('pm-summary-items');
  const amountEl = document.getElementById('pm-amount');

  if (titleEl) titleEl.textContent = `Bayar ${pending.title}`;
  if (subEl) subEl.textContent = `${pending.customerName} • ${pending.targetNumber}`;
  if (amountEl) amountEl.textContent = formatRupiah(pending.total);

  if (itemsEl) {
    itemsEl.innerHTML = (pending.items || [])
      .map(
        (item) => `
        <div class="flex justify-between gap-2">
          <span class="text-slate-600">${escapeHtml(item.label)}</span>
          <span class="font-bold text-slate-800 shrink-0">${formatRupiah(item.amount)}</span>
        </div>
      `
      )
      .join('');
  }
}

function renderPaymentMethodDetail(method, state = {}) {
  const container = document.getElementById('pm-method-detail');
  if (!container) return;

  if (!method) {
    container.classList.add('hidden');
    container.innerHTML = '';
    return;
  }

  container.classList.remove('hidden');

  // 1. Virtual Account (4 bank + input 14 digit tervalidasi + tombol Acak & Salin)
  if (method === 'va') {
    const selectedBank = bankOptions.find((b) => b.id === state.bankId) || bankOptions[0];
    const vaNumber = state.vaNumber || generateVA(selectedBank.prefix);

    container.innerHTML = `
      <div class="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
        <div>
          <p class="text-[11px] font-bold text-slate-500 mb-2">Pilih Bank Virtual Account:</p>
          <div class="grid grid-cols-4 gap-2">
            ${bankOptions
              .map(
                (bank) => `
                <button type="button" data-bank-id="${escapeHtml(bank.id)}" aria-pressed="${bank.id === selectedBank.id ? 'true' : 'false'}"
                  class="bank-chip ${bank.id === selectedBank.id ? 'is-active' : ''} py-2 px-2 rounded-xl border border-slate-200 bg-white text-xs font-extrabold text-slate-700 hover:border-brand-500 transition min-h-[40px]">
                  ${escapeHtml(bank.name)}
                </button>
              `
              )
              .join('')}
          </div>
        </div>

        <div class="bg-white rounded-xl border border-slate-200 p-3 space-y-2">
          <div class="flex items-center justify-between gap-2">
            <label for="va-number-input" class="text-[10px] font-semibold text-slate-500">
              Nomor ${escapeHtml(selectedBank.name)} VA (14 digit, awalan ${escapeHtml(selectedBank.prefix)})
            </label>
            <button type="button" data-regen-va class="text-[10px] font-bold text-brand-700 hover:underline shrink-0">
              <i class="fa-solid fa-shuffle mr-1"></i>Acak
            </button>
          </div>
          <div class="flex items-center gap-2">
            <input type="text" id="va-number-input" inputmode="numeric" maxlength="14" value="${escapeHtml(vaNumber)}" aria-describedby="va-error"
              class="flex-1 min-w-0 px-3 py-2 rounded-lg border border-slate-200 text-sm font-extrabold text-slate-900 tracking-wider focus:border-brand-600 focus:ring-2 focus:ring-brand-100 outline-none" />
            <button type="button" data-copy-va
              class="shrink-0 px-3 py-2 rounded-lg bg-brand-50 hover:bg-brand-100 text-brand-700 text-xs font-bold transition min-h-[38px]">
              <i class="fa-regular fa-copy mr-1"></i>Salin
            </button>
          </div>
          <p id="va-error" class="hidden text-[11px] font-medium text-rose-600" role="alert"></p>
          <p class="text-[10px] text-slate-400">Otomatis dibuat — dapat diubah manual untuk menguji validasi format VA.</p>
        </div>

        <div>
          <p class="text-[11px] font-bold text-slate-700 mb-1.5">Cara Pembayaran ${escapeHtml(selectedBank.name)}:</p>
          <ol class="list-decimal list-inside space-y-1 text-[11px] text-slate-600">
            ${selectedBank.steps.map((step) => `<li>${escapeHtml(step)}</li>`).join('')}
          </ol>
        </div>
      </div>
    `;
    return;
  }

  // 2. QRIS (qrcode.js + countdown 5 menit)
  if (method === 'qris') {
    const qrisText = state.qrisPayload || generateQRISPayload('DEMO', state.total || 0);
    container.innerHTML = `
      <div class="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-center space-y-3">
        <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-bold">
          <i class="fa-regular fa-clock"></i>
          <span>Selesaikan dalam <span id="qris-countdown" class="font-extrabold">05:00</span></span>
        </div>
        <div class="bg-white rounded-2xl border border-slate-200 p-4 inline-block mx-auto">
          <div id="qris-canvas" class="flex items-center justify-center w-[168px] h-[168px]"></div>
          <p class="text-[10px] font-bold text-slate-500 mt-2 tracking-wider uppercase">QRIS Demo • BayarKita</p>
        </div>
        <p class="text-[11px] text-slate-600">
          Scan QR menggunakan aplikasi e-wallet/m-banking (simulasi), lalu tekan tombol <strong>Bayar Sekarang</strong> di bawah.
        </p>
      </div>
    `;

    const qrWrap = document.getElementById('qris-canvas');
    if (qrWrap) {
      qrWrap.innerHTML = '';
      if (typeof QRCode === 'function') {
        new QRCode(qrWrap, {
          text: qrisText,
          width: 168,
          height: 168,
          colorDark: '#0f172a',
          colorLight: '#ffffff',
          correctLevel: QRCode.CorrectLevel.M,
        });
      } else {
        qrWrap.innerHTML = `
          <div class="w-full h-full rounded-xl bg-slate-100 flex flex-col items-center justify-center text-slate-400 p-2">
            <i class="fa-solid fa-qrcode text-5xl mb-1"></i>
            <span class="text-[10px] text-center">QR gagal dimuat (cek internet)</span>
          </div>
        `;
      }
    }
    return;
  }

  // 3. Teller / Kasir (kode pembayaran + daftar lokasi simulasi)
  if (method === 'teller') {
    const tellerCode = state.tellerCode || generateTellerCode();
    container.innerHTML = `
      <div class="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3">
        <div class="bg-white rounded-xl border border-slate-200 p-3 flex items-center justify-between gap-2">
          <div>
            <p class="text-[10px] font-semibold text-slate-400">Kode Pembayaran Kasir / Teller</p>
            <p class="text-base font-extrabold text-slate-900 tracking-wider">${escapeHtml(tellerCode)}</p>
          </div>
          <button type="button" data-copy-text="${escapeHtml(tellerCode)}" data-copy-label="Kode Teller"
            class="shrink-0 px-3 py-2 rounded-lg bg-brand-50 hover:bg-brand-100 text-brand-700 text-xs font-bold transition min-h-[38px]">
            <i class="fa-regular fa-copy mr-1"></i>Salin
          </button>
        </div>

        <div>
          <p class="text-[11px] font-bold text-slate-700 mb-2">Lokasi Pembayaran Terdekat (Simulasi):</p>
          <div class="space-y-2">
            ${tellerLocations
              .map(
                (loc) => `
                <div class="bg-white rounded-xl border border-slate-100 p-2.5 flex items-start gap-2.5">
                  <i class="fa-solid fa-location-dot text-brand-600 text-xs mt-1 shrink-0"></i>
                  <div class="text-[11px]">
                    <p class="font-bold text-slate-800">${escapeHtml(loc.name)}</p>
                    <p class="text-slate-500">${escapeHtml(loc.address)}</p>
                    <p class="text-emerald-700 font-semibold mt-0.5"><i class="fa-regular fa-clock mr-1"></i>${escapeHtml(loc.hours)}</p>
                  </div>
                </div>
              `
              )
              .join('')}
          </div>
        </div>
      </div>
    `;
  }
}

function renderReceipt(trx) {
  const area = document.getElementById('receipt-print-area');
  if (!area || !trx) return;

  const itemsHtml = (trx.items || [])
    .map(
      (item) => `
      <div class="flex justify-between gap-3 text-xs">
        <span class="text-slate-600">${escapeHtml(item.label)}</span>
        <span class="font-semibold text-slate-900 shrink-0">${formatRupiah(item.amount)}</span>
      </div>
    `
    )
    .join('');

  area.innerHTML = `
    <div class="text-center pb-4 border-b border-dashed border-slate-300">
      <div class="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-2.5 text-2xl">
        <i class="fa-solid fa-circle-check"></i>
      </div>
      <p class="text-[11px] font-bold uppercase tracking-wider text-emerald-600">Transaksi Berhasil</p>
      <p class="text-2xl font-extrabold text-slate-900 mt-1">${formatRupiah(trx.total)}</p>
      <p class="text-[11px] text-slate-500 mt-1">${escapeHtml(formatDateTimeID(trx.date))}</p>
    </div>

    <div class="py-4 space-y-2 text-xs border-b border-dashed border-slate-300">
      <div class="flex justify-between gap-2">
        <span class="text-slate-500">ID Transaksi</span>
        <span class="font-bold text-slate-900">${escapeHtml(trx.id)}</span>
      </div>
      <div class="flex justify-between gap-2">
        <span class="text-slate-500">Kategori</span>
        <span class="font-semibold text-slate-800">${escapeHtml(trx.category)}</span>
      </div>
      <div class="flex justify-between gap-2">
        <span class="text-slate-500">Layanan</span>
        <span class="font-semibold text-slate-800 text-right">${escapeHtml(trx.title)}</span>
      </div>
      <div class="flex justify-between gap-2">
        <span class="text-slate-500">Nama / Akun</span>
        <span class="font-semibold text-slate-800 text-right">${escapeHtml(trx.customerName)}</span>
      </div>
      <div class="flex justify-between gap-2">
        <span class="text-slate-500">No. Tujuan / ID</span>
        <span class="font-semibold text-slate-800 text-right break-all">${escapeHtml(trx.targetNumber)}</span>
      </div>
      <div class="flex justify-between gap-2">
        <span class="text-slate-500">Metode Bayar</span>
        <span class="font-semibold text-slate-800 text-right">${escapeHtml(trx.method)}</span>
      </div>
      ${
        trx.paymentCode
          ? `
      <div class="flex justify-between gap-2">
        <span class="text-slate-500">Kode / Ref</span>
        <span class="font-bold text-slate-900 text-right break-all">${escapeHtml(trx.paymentCode)}</span>
      </div>`
          : ''
      }
    </div>

    <div class="py-4 space-y-2 border-b border-dashed border-slate-300">
      <p class="text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">Rincian Item</p>
      ${itemsHtml}
    </div>

    <div class="pt-4 flex items-center justify-between">
      <span class="text-xs font-extrabold text-slate-700">TOTAL BAYAR</span>
      <span class="text-base font-extrabold text-brand-700">${formatRupiah(trx.total)}</span>
    </div>

    <p class="text-[10px] text-center text-slate-400 mt-5 leading-relaxed">
      Bukti transaksi resmi simulasi <strong>BayarKita</strong>.<br/>
      Simpan struk ini sebagai referensi (bukan transaksi uang sungguhan).
    </p>
  `;
}

// ============================================================
// 7. HALAMAN BANTUAN & FAQ (DATA DARI data.js)
// ============================================================

function renderFaqSection() {
  const container = document.getElementById('faq-container');
  if (!container) return;

  const faqList = typeof FAQ_ITEMS !== 'undefined' ? FAQ_ITEMS : [];
  const demoCodes = typeof DEMO_COPY_CODES !== 'undefined' ? DEMO_COPY_CODES : [];

  container.innerHTML = `
    <div class="bg-white rounded-2xl border border-slate-100 shadow-sm divide-y divide-slate-100 overflow-hidden">
      ${faqList
        .map(
          (item, i) => `
          <div class="faq-item">
            <button type="button" data-faq-toggle="${i}" aria-expanded="${i === 0 ? 'true' : 'false'}"
              class="w-full px-4 sm:px-5 py-4 flex items-center justify-between gap-3 text-left hover:bg-slate-50 transition">
              <span class="text-xs sm:text-sm font-bold text-slate-900">${escapeHtml(item.q)}</span>
              <i class="fa-solid fa-chevron-down text-xs text-slate-400 transition-transform shrink-0 ${i === 0 ? 'rotate-180' : ''}"></i>
            </button>
            <div class="faq-body px-4 sm:px-5 pb-4 pt-1 text-xs sm:text-sm text-slate-600 leading-relaxed ${i === 0 ? '' : 'hidden'}">
              ${escapeHtml(item.a)}
            </div>
          </div>
        `
        )
        .join('')}
    </div>

    <div class="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 sm:p-5">
      <h2 class="text-sm font-extrabold text-slate-900 mb-1">Data Demo Siap Salin</h2>
      <p class="text-xs text-slate-500 mb-3">Ketuk Salin untuk mencoba fitur atau saat merekam video demo aplikasi.</p>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
        ${demoCodes
          .map(
            (row) => `
            <div class="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200">
              <div class="min-w-0">
                <p class="text-[10px] font-semibold text-slate-500">${escapeHtml(row.label)}</p>
                <p class="text-xs font-extrabold text-slate-900 truncate">${escapeHtml(row.code)}</p>
              </div>
              <button type="button" data-copy-text="${escapeHtml(row.code)}" data-copy-label="${escapeHtml(row.label)}"
                class="shrink-0 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-brand-500 text-brand-700 text-[11px] font-bold transition min-h-[34px]">
                Salin
              </button>
            </div>
          `
          )
          .join('')}
      </div>
    </div>
  `;
}

// ============================================================
// 8. HALAMAN PROFIL PENGGUNA & FAKE LOGIN
// ============================================================

function renderProfileSection(user) {
  const container = document.getElementById('profile-container');
  if (!container) return;

  if (!user || !user.isLoggedIn) {
    const defaultEmail = user?.email || (typeof DEFAULT_USER !== 'undefined' ? DEFAULT_USER.email : '');
    container.innerHTML = `
      <div class="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 space-y-4">
        <div class="text-center pb-2">
          <div class="w-14 h-14 rounded-2xl hero-gradient text-white flex items-center justify-center mx-auto mb-3 text-xl shadow-sm">
            <i class="fa-solid fa-user-lock"></i>
          </div>
          <h2 class="text-base font-extrabold text-slate-900">Masuk Akun Simulasi</h2>
          <p class="text-xs text-slate-500 mt-1">Login demo ini hanya di sisi klien (bebas masukkan password minimal 6 karakter).</p>
        </div>

        <form id="fake-login-form" novalidate class="space-y-3">
          <div>
            <label for="login-email" class="block text-xs font-bold text-slate-700 mb-1">Email</label>
            <input type="email" id="login-email" value="${escapeHtml(defaultEmail)}"
              class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:border-brand-600 focus:ring-2 focus:ring-brand-100 outline-none" />
          </div>
          <div>
            <label for="login-password" class="block text-xs font-bold text-slate-700 mb-1">Password</label>
            <input type="password" id="login-password" placeholder="Minimal 6 karakter"
              class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:border-brand-600 focus:ring-2 focus:ring-brand-100 outline-none" />
          </div>
          <p id="login-error" class="hidden text-xs font-medium text-rose-600" role="alert"></p>
          <button type="submit" class="w-full hero-gradient text-white font-bold text-sm py-3 rounded-xl hover:opacity-95 active:scale-[0.99] transition min-h-[46px]">
            Masuk ke BayarKita
          </button>
        </form>

        <button type="button" id="btn-quick-demo-login" class="w-full py-2.5 rounded-xl border border-brand-200 bg-brand-50 text-brand-700 text-xs font-bold hover:bg-brand-100 transition min-h-[42px]">
          <i class="fa-solid fa-bolt mr-1"></i>Masuk Cepat sebagai Alfian Julianto
        </button>
      </div>
    `;
    return;
  }

  container.innerHTML = `
    <div class="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
      <div class="hero-gradient text-white p-5 flex items-center gap-3.5">
        <div class="w-14 h-14 rounded-2xl bg-white/20 border border-white/30 flex items-center justify-center font-extrabold text-lg shrink-0">
          ${escapeHtml(getInitials(user.name))}
        </div>
        <div class="min-w-0">
          <h2 class="text-base font-extrabold truncate">${escapeHtml(user.name)}</h2>
          <p class="text-xs text-teal-100 truncate">${escapeHtml(user.nim)} • ${escapeHtml(user.className)}</p>
          <span class="inline-block mt-1 text-[10px] font-bold bg-white/20 px-2 py-0.5 rounded-full">Sesi Demo Aktif</span>
        </div>
      </div>

      <form id="profile-edit-form" novalidate class="p-5 space-y-3">
        <div>
          <label for="prof-name" class="block text-xs font-bold text-slate-700 mb-1">Nama Lengkap</label>
          <input type="text" id="prof-name" value="${escapeHtml(user.name)}"
            class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold focus:border-brand-600 focus:ring-2 focus:ring-brand-100 outline-none" />
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label for="prof-nim" class="block text-xs font-bold text-slate-700 mb-1">NIM (12 digit)</label>
            <input type="text" id="prof-nim" inputmode="numeric" maxlength="12" value="${escapeHtml(user.nim)}"
              class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold focus:border-brand-600 focus:ring-2 focus:ring-brand-100 outline-none" />
          </div>
          <div>
            <label for="prof-class" class="block text-xs font-bold text-slate-700 mb-1">Kelas</label>
            <input type="text" id="prof-class" value="${escapeHtml(user.className)}"
              class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold focus:border-brand-600 focus:ring-2 focus:ring-brand-100 outline-none" />
          </div>
        </div>
        <div>
          <label for="prof-email" class="block text-xs font-bold text-slate-700 mb-1">Email</label>
          <input type="email" id="prof-email" value="${escapeHtml(user.email)}"
            class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold focus:border-brand-600 focus:ring-2 focus:ring-brand-100 outline-none" />
        </div>
        <p id="prof-error" class="hidden text-xs font-medium text-rose-600" role="alert"></p>
        <div class="pt-2 flex flex-col sm:flex-row gap-2.5">
          <button type="submit" class="flex-1 hero-gradient text-white font-bold text-sm py-3 rounded-xl hover:opacity-95 active:scale-[0.99] transition min-h-[44px]">
            <i class="fa-regular fa-floppy-disk mr-1.5"></i>Simpan Perubahan
          </button>
          <button type="button" id="btn-logout-demo" class="px-4 py-3 rounded-xl border border-rose-200 bg-rose-50 text-rose-600 text-sm font-bold hover:bg-rose-100 active:scale-[0.99] transition min-h-[44px]">
            <i class="fa-solid fa-right-from-bracket mr-1.5"></i>Keluar
          </button>
        </div>
      </form>
    </div>
  `;
}

// ============================================================
// 9. SINKRON UI TEMA (LIGHT / DARK MODE)
// ============================================================

function updateThemeToggleUI(theme) {
  const isDark = theme === 'dark';
  document.documentElement.classList.toggle('dark', isDark);

  document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
    btn.setAttribute('aria-pressed', isDark ? 'true' : 'false');
    btn.setAttribute('aria-label', isDark ? 'Aktifkan mode terang' : 'Aktifkan mode gelap');
    const icon = btn.querySelector('i');
    if (icon) {
      const sizeClass = btn.classList.contains('md:hidden') ? 'text-xs' : 'text-sm';
      icon.className = isDark
        ? `fa-solid fa-sun ${sizeClass} text-amber-300`
        : `fa-solid fa-moon ${sizeClass}`;
    }
  });
}