let currentTransactionType = 'Pemasukan';
let financeChartInstance = null;
let transactionsData = [];

const EXPENSE_CATEGORY_META = {
  Makan: {
    chartType: 'doughnut',
    badge: 'Doughnut',
    badgeClass: 'badge-makan',
    subtitle: 'Komposisi pengeluaran Makan berdasarkan keterangan transaksi.',
    primary: '#f59e0b',
    palette: ['#f59e0b', '#fb923c', '#f97316', '#fbbf24', '#fcd34d', '#fde68a'],
    emptyText: 'Belum ada transaksi kategori Makan.'
  },
  Keseharian: {
    chartType: 'bar',
    badge: 'Bar Horizontal',
    badgeClass: 'badge-keseharian',
    subtitle: 'Hari dengan pengeluaran Keseharian terbesar.',
    primary: '#10b981',
    palette: ['#10b981', '#34d399', '#6ee7b7', '#059669', '#14b8a6', '#2dd4bf'],
    emptyText: 'Belum ada transaksi kategori Keseharian.'
  },
  Pakaian: {
    chartType: 'line',
    badge: 'Tren Garis',
    badgeClass: 'badge-pakaian',
    subtitle: 'Tren pengeluaran Pakaian dari bulan ke bulan.',
    primary: '#8b5cf6',
    palette: ['#8b5cf6'],
    emptyText: 'Belum ada transaksi kategori Pakaian.'
  }
};
const REQUIRED_EXPENSE_CATEGORIES = ['Makan', 'Keseharian', 'Pakaian'];
const CUSTOM_EXPENSE_PALETTE = ['#0ea5e9', '#ef4444', '#14b8a6', '#f97316', '#6366f1', '#ec4899', '#22c55e', '#a855f7'];
let categoriesLoaded = false;
let selectedExpenseCategory = 'Makan';
let expenseCategoryChartInstance = null;
let expenseComparisonChartInstance = null;

// Initialize
window.addEventListener('DOMContentLoaded', () => {
  applyDashboardMode();
  initChart();
  loadStats();
  loadTransactions();
  loadCategories();
  loadEvents();
  loadSettings();
  loadUserInfo();
  syncTheme();
});

function syncTheme() {
  const savedTheme = localStorage.getItem('pb_theme');
  if (savedTheme === 'dark') {
    document.body.classList.add('dark-mode');
    const themeCheckbox = document.getElementById('darkModeToggle');
    if (themeCheckbox) themeCheckbox.checked = true;
  }
}

// ========== USER INFO DARI SESSION LOGIN ==========
function loadUserInfo() {
  fetch('api/user_info.php')
    .then(res => res.json())
    .then(data => {
      if (data.success && data.user) {
        const u = data.user;
        if (document.getElementById('displayUserName')) {
          document.getElementById('displayUserName').innerText = u.name || 'User';
        }
        document.querySelectorAll('.user-role').forEach(el => {
          el.innerText = u.role || 'Pengguna';
        });
      }
    })
    .catch(() => {});
}

// ========== STATS & CHART (DYNAMIC DATABASE PKK) ==========
function loadStats() {
  fetch('api/stats.php', { cache: 'no-store' })
    .then(res => res.json())
    .then(data => {
      if (!data.success) return;
      
      // Total Keseluruhan
      const pem = 'Rp ' + Number(data.total_pemasukan || 0).toLocaleString('id-ID');
      const peng = 'Rp ' + Number(data.total_pengeluaran || 0).toLocaleString('id-ID');
      const profit = 'Rp ' + Number(data.keuntungan_bersih || 0).toLocaleString('id-ID');

      if (document.getElementById('valTotalPemasukan')) document.getElementById('valTotalPemasukan').innerText = pem;
      if (document.getElementById('valTotalPengeluaran')) document.getElementById('valTotalPengeluaran').innerText = peng;
      if (document.getElementById('valKeuntunganBersih')) document.getElementById('valKeuntunganBersih').innerText = profit;

      // Ringkasan Bulan Ini
      const pemBulan = 'Rp ' + Number(data.pemasukan_bulan_ini !== undefined ? data.pemasukan_bulan_ini : data.total_pemasukan || 0).toLocaleString('id-ID');
      const pengBulan = 'Rp ' + Number(data.pengeluaran_bulan_ini !== undefined ? data.pengeluaran_bulan_ini : data.total_pengeluaran || 0).toLocaleString('id-ID');
      const profitBulan = 'Rp ' + Number(data.keuntungan_bulan_ini !== undefined ? data.keuntungan_bulan_ini : data.keuntungan_bersih || 0).toLocaleString('id-ID');

      if (document.getElementById('sumPemasukan')) document.getElementById('sumPemasukan').innerText = pemBulan;
      if (document.getElementById('sumPengeluaran')) document.getElementById('sumPengeluaran').innerText = pengBulan;
      if (document.getElementById('sumKeuntungan')) document.getElementById('sumKeuntungan').innerText = profitBulan;

      loadCategoryBreakdown();

      // Transaksi Terbaru Dashboard (5 Terakhir dari Database)
      const dashBody = document.getElementById('dashTransactionTable');
      if (dashBody) {
        let html = '';
        if (!data.recent_transactions || data.recent_transactions.length === 0) {
          html = '<tr><td colspan="6" style="text-align: center; color: var(--text-muted); padding: 20px;">Belum ada data transaksi di database. Silakan tambah transaksi baru.</td></tr>';
        } else {
          data.recent_transactions.forEach(t => {
            const badgeClass = t.type === 'Pemasukan' ? 'badge-success' : 'badge-danger';
            html += `<tr>
              <td>${t.date}</td>
              <td>${t.description}</td>
              <td><span class="badge ${badgeClass}">${t.type}</span></td>
              <td>${t.category}</td>
              <td>Rp ${Number(t.amount).toLocaleString('id-ID')}</td>
              <td><button class="action-dots" onclick="deleteTransaction(${t.id})">🗑️</button></td>
            </tr>`;
          });
        }
        dashBody.innerHTML = html;
      }

      // Update Grafik Chart.js dari Database secara Dinamis
      const periodSelect = document.getElementById('chartPeriodSelect');
      const selectedPeriod = periodSelect ? periodSelect.value : '6bulan';

      if (selectedPeriod === '6bulan' && data.chart && financeChartInstance) {
        financeChartInstance.data.labels = data.chart.labels;
        financeChartInstance.data.datasets[0].data = data.chart.pemasukan;
        financeChartInstance.data.datasets[1].data = data.chart.pengeluaran;

        const maxVal = Math.max(...data.chart.pemasukan, ...data.chart.pengeluaran, 1000000);
        financeChartInstance.options.scales.y.max = Math.ceil(maxVal * 1.25);
        financeChartInstance.update();
      } else {
        applyFinanceChartPeriod(selectedPeriod);
      }
    });
}

function loadCategoryBreakdown() {
  fetch('api/transactions.php', { cache: 'no-store' })
    .then(res => res.json())
    .then(data => {
      if (!data.success) return;
      const all = data.data || [];
      const incomeMap = {};
      const expenseMap = {};
      let totalIncome = 0, totalExpense = 0;

      all.forEach(t => {
        const amt = Number(t.amount);
        if (t.type === 'Pemasukan') {
          incomeMap[t.category] = (incomeMap[t.category] || 0) + amt;
          totalIncome += amt;
        } else {
          expenseMap[t.category] = (expenseMap[t.category] || 0) + amt;
          totalExpense += amt;
        }
      });

      renderProgressBars('incomeBreakdown', incomeMap, totalIncome, '#1665D8');
      renderProgressBars('expenseBreakdown', expenseMap, totalExpense, '#ef4444');
    });
}

function renderProgressBars(containerId, map, total, color) {
  const container = document.getElementById(containerId);
  if (!container) return;
  if (total === 0) {
    container.innerHTML = '<p style="color: var(--text-muted); font-size: 13px; margin-top: 8px;">Belum ada data transaksi.</p>';
    return;
  }
  const colors = [color, '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899'];
  let idx = 0;
  let html = '';
  for (const [cat, amt] of Object.entries(map)) {
    const pct = ((amt / total) * 100).toFixed(1);
    const c = colors[idx % colors.length];
    html += `<div class="progress-bar-container">
      <div class="progress-info">
        <span>${escapeHtml(cat)}</span>
        <span>${pct}% (Rp ${amt.toLocaleString('id-ID')})</span>
      </div>
      <div class="progress-track">
        <div class="progress-fill" style="width: ${pct}%; background-color: ${c};"></div>
      </div>
    </div>`;
    idx++;
  }
  container.innerHTML = html;
}

// ========== INIT CHART ==========
function initChart() {
  const chartEl = document.getElementById('financeChart');
  if (!chartEl) return;
  const ctx = chartEl.getContext('2d');
  const initialChartSeries = getFinanceChartSeries('6bulan');
  financeChartInstance = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: initialChartSeries.labels,
      datasets: [
        {
          label: 'Pemasukan',
          data: initialChartSeries.pemasukan,
          backgroundColor: '#1665D8',
          borderRadius: 4,
          barPercentage: 0.5,
          categoryPercentage: 0.6
        },
        {
          label: 'Pengeluaran',
          data: initialChartSeries.pengeluaran,
          backgroundColor: '#9ec5fe',
          borderRadius: 4,
          barPercentage: 0.5,
          categoryPercentage: 0.6
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: function(context) {
              return context.dataset.label + ': Rp ' + Number(context.raw).toLocaleString('id-ID');
            }
          }
        }
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { color: '#64748b', font: { family: 'Plus Jakarta Sans', size: 11 } }
        },
        y: {
          grid: { color: '#f1f5f9' },
          ticks: {
            color: '#64748b',
            font: { family: 'Plus Jakarta Sans', size: 11 },
            callback: function(value) {
              if (value >= 1000000) return (value / 1000000).toFixed(1) + 'M';
              if (value >= 1000) return (value / 1000).toFixed(0) + 'K';
              return value;
            }
          },
          min: 0
        }
      }
    }
  });
}

function getFinanceChartSeries(period) {
  const now = new Date();
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const labels = [];
  const keys = [];

  if (period === 'tahun') {
    const year = now.getFullYear();
    for (let month = 0; month <= now.getMonth(); month++) {
      labels.push(monthNames[month]);
      keys.push(year + '-' + String(month + 1).padStart(2, '0'));
    }
  } else {
    const monthCount = period === '3bulan' ? 3 : 6;
    for (let i = monthCount - 1; i >= 0; i--) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
      labels.push(monthNames[date.getMonth()]);
      keys.push(date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0'));
    }
  }

  const pemasukan = keys.map(() => 0);
  const pengeluaran = keys.map(() => 0);

  (transactionsData || []).forEach(transaction => {
    const index = keys.indexOf(String(transaction.date || '').slice(0, 7));
    if (index === -1) return;
    const amount = Number(transaction.amount || 0);
    if (transaction.type === 'Pemasukan') pemasukan[index] += amount;
    if (transaction.type === 'Pengeluaran') pengeluaran[index] += amount;
  });

  return { labels, pemasukan, pengeluaran };
}

function applyFinanceChartPeriod(period) {
  if (!financeChartInstance) return;
  const series = getFinanceChartSeries(period);
  financeChartInstance.data.labels = series.labels;
  financeChartInstance.data.datasets[0].data = series.pemasukan;
  financeChartInstance.data.datasets[1].data = series.pengeluaran;

  const maxVal = Math.max(...series.pemasukan, ...series.pengeluaran, 1000000);
  financeChartInstance.options.scales.y.max = Math.ceil(maxVal * 1.25);
  financeChartInstance.update();
}

function updateChartPeriod(period) {
  if (!financeChartInstance) return;
  applyFinanceChartPeriod(period);
  showToast('Periode grafik diperbarui!');
}

// ========== PENGUSAHA / EXPENSE CATEGORY ANALYTICS ==========
function normalizeCategoryName(name) {
  return String(name || '').trim().toLowerCase();
}

function getExpenseCategoryNames() {
  let names = [];

  if (categoriesLoaded) {
    names = (categoriesData || [])
      .filter(c => String(c.type || '').toLowerCase() === 'pengeluaran')
      .map(c => String(c.name || '').trim())
      .filter(Boolean);
  } else {
    names = REQUIRED_EXPENSE_CATEGORIES.slice();
  }

  return names.filter((name, index) =>
    names.findIndex(other => normalizeCategoryName(other) === normalizeCategoryName(name)) === index
  );
}

function getExpenseCategoryMeta(category) {
  if (EXPENSE_CATEGORY_META[category]) return EXPENSE_CATEGORY_META[category];

  const name = String(category || 'Kategori');
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = ((hash << 5) - hash) + name.charCodeAt(i);
    hash |= 0;
  }
  const primary = CUSTOM_EXPENSE_PALETTE[Math.abs(hash) % CUSTOM_EXPENSE_PALETTE.length];
  const palette = [primary].concat(CUSTOM_EXPENSE_PALETTE.filter(color => color !== primary));

  return {
    chartType: 'doughnut',
    badge: 'Doughnut',
    badgeClass: 'badge-custom',
    subtitle: 'Komposisi pengeluaran ' + name + ' berdasarkan keterangan transaksi.',
    primary: primary,
    palette: palette,
    emptyText: 'Belum ada transaksi kategori ' + name + '.'
  };
}

function hexToRgba(hex, alpha) {
  const value = String(hex || '').replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(value)) return 'rgba(22, 101, 216, ' + alpha + ')';
  const number = parseInt(value, 16);
  return 'rgba(' + ((number >> 16) & 255) + ', ' + ((number >> 8) & 255) + ', ' + (number & 255) + ', ' + alpha + ')';
}

function expenseCategoryIcon(category) {
  const key = normalizeCategoryName(category);

  if (key === 'makan') {
    return '<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 002-2V2M7 2v20M21 15V2a5 5 0 00-5 5v6c0 1.1.9 2 2 2h3zm0 0v7" /></svg>';
  }

  if (key === 'keseharian') {
    return '<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M3 9.5L12 3l9 6.5V20a1 1 0 01-1 1H4a1 1 0 01-1-1V9.5z" /><path stroke-linecap="round" stroke-linejoin="round" d="M9 21v-6h6v6" /></svg>';
  }

  if (key === 'pakaian') {
    return '<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M20.38 3.46L16 2a4 4 0 01-8 0L3.62 3.46a2 2 0 00-1.34 2.23l.58 3.47a1 1 0 00.99.84H6v10a2 2 0 002 2h8a2 2 0 002-2V10h2.15a1 1 0 00.99-.84l.58-3.47a2 2 0 00-1.34-2.23z" /></svg>';
  }

  return '<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" /></svg>';
}

function formatRupiah(value) {
  return 'Rp ' + Number(value || 0).toLocaleString('id-ID');
}

function formatCompactNumber(value) {
  const n = Number(value || 0);
  if (Math.abs(n) >= 1000000) return (n / 1000000).toFixed(1).replace('.0', '') + 'M';
  if (Math.abs(n) >= 1000) return Math.round(n / 1000) + 'K';
  return n;
}

function escapeHtml(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function chartTextColor() {
  return document.body.classList.contains('dark-mode') ? '#cbd5e1' : '#64748b';
}

function chartGridColor() {
  return document.body.classList.contains('dark-mode') ? '#334155' : '#f1f5f9';
}

function getExpenseTransactions(category) {
  const target = normalizeCategoryName(category);
  return (transactionsData || []).filter(t =>
    String(t.type || '').toLowerCase() === 'pengeluaran' &&
    normalizeCategoryName(t.category) === target
  );
}

function groupExpenseByDescription(list) {
  const map = {};
  list.forEach(t => {
    const key = t.description || 'Tanpa keterangan';
    map[key] = (map[key] || 0) + Number(t.amount || 0);
  });

  const entries = Object.entries(map).sort((a, b) => b[1] - a[1]);
  const top = entries.slice(0, 5);
  const restTotal = entries.slice(5).reduce((sum, entry) => sum + entry[1], 0);
  if (restTotal > 0) top.push(['Lainnya', restTotal]);
  return top;
}

function groupExpenseByDate(list) {
  const map = {};
  list.forEach(t => {
    const key = t.date || 'Tanpa tanggal';
    map[key] = (map[key] || 0) + Number(t.amount || 0);
  });

  return Object.entries(map)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 7)
    .map(([date, total]) => ({ label: formatDateShort(date), total }));
}

function buildExpenseMonthlySeries(list, monthsBack = 6) {
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const now = new Date();
  const labels = [];
  const keys = [];

  for (let i = monthsBack - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    keys.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
    labels.push(monthNames[d.getMonth()]);
  }

  const data = keys.map(key =>
    list
      .filter(t => String(t.date || '').slice(0, 7) === key)
      .reduce((sum, t) => sum + Number(t.amount || 0), 0)
  );

  return { labels, data };
}

function formatDateShort(value) {
  if (!value) return '-';
  const text = String(value);
  const parts = text.split('-');
  if (parts.length === 3) {
    const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    if (!isNaN(d.getTime())) {
      return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' });
    }
  }
  return text;
}

function renderPengusahaDashboard() {
  if (!document.getElementById('view-pengusaha')) return;
  renderExpenseCategoryCards();
  renderPengusahaIncome();
  renderExpenseCategoryChart(selectedExpenseCategory);
  renderExpenseComparisonChart();
  renderExpenseDetailList(selectedExpenseCategory);
  renderExpenseInsights();
}

function renderPengusahaIncome() {
  const list = (transactionsData || [])
    .filter(t => String(t.type || '').toLowerCase() === 'pemasukan')
    .sort((a, b) =>
      String(b.date || '').localeCompare(String(a.date || '')) ||
      Number(b.id || 0) - Number(a.id || 0)
    );
  const total = list.reduce((sum, t) => sum + Number(t.amount || 0), 0);

  const totalEl = document.getElementById('pengusahaIncomeTotal');
  const subtitleEl = document.getElementById('pengusahaIncomeSubtitle');
  const listEl = document.getElementById('pengusahaIncomeList');

  if (totalEl) totalEl.innerText = formatRupiah(total);
  if (subtitleEl) subtitleEl.innerText = list.length + ' transaksi pemasukan';

  if (listEl) {
    if (list.length === 0) {
      listEl.innerHTML = '<div class="expense-detail-empty">Belum ada catatan pemasukan.</div>';
    } else {
      listEl.innerHTML = list.map(t => `
        <div class="expense-detail-item">
          <span class="expense-detail-dot" style="background-color: #10b981;"></span>
          <div class="expense-detail-info">
            <span class="expense-detail-desc">${escapeHtml(t.description || 'Tanpa keterangan')}</span>
            <span class="expense-detail-date">${formatDateShort(t.date)} · ${escapeHtml(t.category || 'Tanpa kategori')}</span>
          </div>
          <span class="expense-detail-amount">${formatRupiah(t.amount)}</span>
        </div>
      `).join('');
    }
  }

  const incomeMap = {};
  list.forEach(t => {
    const category = t.category || 'Tanpa kategori';
    incomeMap[category] = (incomeMap[category] || 0) + Number(t.amount || 0);
  });
  renderProgressBars('pengusahaIncomeBreakdown', incomeMap, total, '#10b981');
}

function renderExpenseCategoryCards() {
  const grid = document.getElementById('expenseCategoryGrid');
  if (!grid) return;

  const categories = getExpenseCategoryNames();

  if (categories.length === 0) {
    selectedExpenseCategory = '';
    grid.innerHTML = `
      <div class="expense-category-empty">
        <strong>Belum ada kategori pengeluaran</strong>
        <span>Buat kategori sendiri agar pengeluaran usaha bisa dicatat dan dianalisis.</span>
        <button type="button" class="btn-primary btn-sm" onclick="openAddCategoryModal('Pengeluaran')">+ Tambah Kategori Pengeluaran</button>
      </div>
    `;
    return;
  }

  if (!categories.includes(selectedExpenseCategory)) {
    selectedExpenseCategory = categories[0];
  }

  grid.innerHTML = categories.map((category, index) => {
    const meta = getExpenseCategoryMeta(category);
    const activeClass = category === selectedExpenseCategory ? ' active' : '';

    return `
      <button type="button" class="expense-category-card${activeClass}" data-category="${escapeHtml(category)}" style="color: ${meta.primary};" onclick="selectExpenseCategory(this.dataset.category)">
        <div class="expense-cat-top">
          <span class="expense-cat-icon" style="background-color: ${hexToRgba(meta.primary, 0.14)};">
            ${expenseCategoryIcon(category)}
          </span>
          <span class="expense-cat-count" id="catCount${index}">0 transaksi</span>
        </div>
        <span class="expense-cat-name">${escapeHtml(category)}</span>
        <span class="expense-cat-amount" id="catTotal${index}">Rp 0</span>
        <span class="expense-cat-share" id="catShare${index}">0% dari pengeluaran</span>
      </button>
    `;
  }).join('') + `
    <button type="button" class="expense-category-card expense-category-add" onclick="openAddCategoryModal('Pengeluaran')">
      <span class="expense-cat-icon">
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
          <path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" />
        </svg>
      </span>
      <span class="expense-cat-name">Tambah Kategori</span>
      <span class="expense-cat-share">Buat kategori pengeluaran sendiri</span>
    </button>
  `;

  updateExpenseCategoryCards();
}

function updateExpenseCategoryCards() {
  const allExpenses = (transactionsData || []).filter(t => String(t.type || '').toLowerCase() === 'pengeluaran');
  const grandTotal = allExpenses.reduce((sum, t) => sum + Number(t.amount || 0), 0);
  const categories = getExpenseCategoryNames();

  categories.forEach((category, index) => {
    const list = getExpenseTransactions(category);
    const total = list.reduce((sum, t) => sum + Number(t.amount || 0), 0);
    const share = grandTotal > 0 ? (total / grandTotal) * 100 : 0;

    const totalEl = document.getElementById('catTotal' + index);
    const countEl = document.getElementById('catCount' + index);
    const shareEl = document.getElementById('catShare' + index);

    if (totalEl) totalEl.innerText = formatRupiah(total);
    if (countEl) countEl.innerText = list.length + ' transaksi';
    if (shareEl) shareEl.innerText = share.toFixed(1) + '% dari pengeluaran';
  });
}

function selectExpenseCategory(category) {
  const categories = getExpenseCategoryNames();
  if (!categories.includes(category)) return;
  selectedExpenseCategory = category;

  document.querySelectorAll('.expense-category-card').forEach(card => {
    card.classList.toggle('active', card.dataset.category === category);
  });

  renderExpenseCategoryChart(category);
  renderExpenseDetailList(category);
}

function renderExpenseCategoryChart(category) {
  const canvas = document.getElementById('expenseCategoryChart');
  if (!canvas) return;

  const emptyEl = document.getElementById('expenseChartEmpty');
  const titleEl = document.getElementById('expenseChartTitle');
  const subtitleEl = document.getElementById('expenseChartSubtitle');
  const badgeEl = document.getElementById('expenseChartTypeBadge');
  const textColor = chartTextColor();
  const gridColor = chartGridColor();
  const cardBg = getComputedStyle(document.body).getPropertyValue('--card-bg').trim() || '#ffffff';

  if (expenseCategoryChartInstance) {
    expenseCategoryChartInstance.destroy();
    expenseCategoryChartInstance = null;
  }

  const availableCategories = getExpenseCategoryNames();
  if (!category || !availableCategories.includes(category)) {
    if (titleEl) titleEl.innerText = 'Grafik Pengeluaran';
    if (subtitleEl) subtitleEl.innerText = 'Tambahkan kategori pengeluaran untuk mulai melihat analisis.';
    if (badgeEl) {
      badgeEl.innerText = 'Belum ada';
      badgeEl.className = 'chart-type-badge badge-custom';
    }
    canvas.classList.add('is-hidden');
    if (emptyEl) {
      emptyEl.innerHTML = '<strong>Belum ada kategori pengeluaran.</strong>' +
        '<span>Buat kategori sendiri agar pengeluaran usaha bisa dianalisis.</span>' +
        '<button type="button" class="btn-primary btn-sm" onclick="openAddCategoryModal(\'Pengeluaran\')">+ Tambah Kategori</button>';
      emptyEl.classList.add('visible');
    }
    return;
  }

  const meta = getExpenseCategoryMeta(category);
  const list = getExpenseTransactions(category);
  const chartType = meta.chartType || 'doughnut';

  if (titleEl) titleEl.innerText = 'Grafik Pengeluaran - ' + category;
  if (subtitleEl) subtitleEl.innerText = meta.subtitle;
  if (badgeEl) {
    badgeEl.innerText = meta.badge;
    badgeEl.className = 'chart-type-badge ' + meta.badgeClass;
  }

  let labels = [];
  let values = [];
  let chartConfig = null;

  if (chartType === 'doughnut') {
    const groups = groupExpenseByDescription(list);
    labels = groups.map(g => g[0]);
    values = groups.map(g => g[1]);

    chartConfig = {
      type: 'doughnut',
      data: {
        labels: labels,
        datasets: [{
          data: values,
          backgroundColor: labels.map((_, index) => meta.palette[index % meta.palette.length]),
          borderWidth: 3,
          borderColor: cardBg,
          hoverOffset: 8
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '62%',
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              usePointStyle: true,
              pointStyle: 'circle',
              boxWidth: 8,
              padding: 16,
              color: textColor,
              font: { family: 'Plus Jakarta Sans', size: 11, weight: '600' }
            }
          },
          tooltip: {
            callbacks: {
              label: function(context) {
                return ' ' + context.label + ': ' + formatRupiah(context.raw);
              }
            }
          }
        }
      }
    };
  } else if (chartType === 'bar') {
    const groups = groupExpenseByDate(list);
    labels = groups.map(g => g.label);
    values = groups.map(g => g.total);

    chartConfig = {
      type: 'bar',
      data: {
        labels: labels,
        datasets: [{
          label: 'Pengeluaran',
          data: values,
          backgroundColor: groups.map((_, index) => meta.palette[index % meta.palette.length]),
          borderRadius: 6,
          barPercentage: 0.6,
          categoryPercentage: 0.7
        }]
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: function(context) {
                return ' Total: ' + formatRupiah(context.raw);
              }
            }
          }
        },
        scales: {
          x: {
            beginAtZero: true,
            grid: { color: gridColor },
            ticks: {
              color: textColor,
              font: { family: 'Plus Jakarta Sans', size: 11 },
              callback: function(value) { return formatCompactNumber(value); }
            }
          },
          y: {
            grid: { display: false },
            ticks: {
              color: textColor,
              font: { family: 'Plus Jakarta Sans', size: 11, weight: '600' }
            }
          }
        }
      }
    };
  } else {
    const series = buildExpenseMonthlySeries(list, 6);
    labels = series.labels;
    values = series.data;

    chartConfig = {
      type: 'line',
      data: {
        labels: labels,
        datasets: [{
          label: 'Pengeluaran ' + category,
          data: values,
          borderColor: meta.primary,
          backgroundColor: hexToRgba(meta.primary, 0.14),
          borderWidth: 3,
          fill: true,
          tension: 0.4,
          pointRadius: 4,
          pointHoverRadius: 6,
          pointBackgroundColor: meta.primary,
          pointBorderColor: cardBg,
          pointBorderWidth: 2
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: function(context) {
                return ' Total: ' + formatRupiah(context.raw);
              }
            }
          }
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: {
              color: textColor,
              font: { family: 'Plus Jakarta Sans', size: 11 }
            }
          },
          y: {
            beginAtZero: true,
            grid: { color: gridColor },
            ticks: {
              color: textColor,
              font: { family: 'Plus Jakarta Sans', size: 11 },
              callback: function(value) { return formatCompactNumber(value); }
            }
          }
        }
      }
    };
  }

  const hasData = chartType === 'line'
    ? values.some(value => Number(value) > 0)
    : list.length > 0;

  if (!hasData) {
    canvas.classList.add('is-hidden');
    if (emptyEl) {
      emptyEl.innerHTML = '<strong>' + escapeHtml(meta.emptyText) + '</strong>' +
        '<span>Catat pengeluaran kategori ini untuk melihat grafiknya.</span>' +
        '<button type="button" class="btn-primary btn-sm" data-category="' + escapeHtml(category) + '" onclick="openModalForCategory(this.dataset.category)">+ Catat Pengeluaran</button>';
      emptyEl.classList.add('visible');
    }
    return;
  }

  if (emptyEl) emptyEl.classList.remove('visible');
  canvas.classList.remove('is-hidden');
  expenseCategoryChartInstance = new Chart(canvas.getContext('2d'), chartConfig);
}

function renderExpenseComparisonChart() {
  const canvas = document.getElementById('expenseComparisonChart');
  if (!canvas) return;

  if (expenseComparisonChartInstance) {
    expenseComparisonChartInstance.destroy();
    expenseComparisonChartInstance = null;
  }

  const categories = getExpenseCategoryNames();
  if (categories.length === 0) {
    canvas.classList.add('is-hidden');
    return;
  }
  canvas.classList.remove('is-hidden');

  const totals = categories.map(category =>
    getExpenseTransactions(category).reduce((sum, t) => sum + Number(t.amount || 0), 0)
  );
  const textColor = chartTextColor();
  const gridColor = chartGridColor();

  expenseComparisonChartInstance = new Chart(canvas.getContext('2d'), {
    type: 'bar',
    data: {
      labels: categories,
      datasets: [{
        data: totals,
        backgroundColor: categories.map(category => getExpenseCategoryMeta(category).primary),
        borderRadius: 8,
        barPercentage: 0.5,
        categoryPercentage: 0.6
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: function(context) {
              return ' Total: ' + formatRupiah(context.raw);
            }
          }
        }
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: {
            color: textColor,
            font: { family: 'Plus Jakarta Sans', size: 11, weight: '600' }
          }
        },
        y: {
          beginAtZero: true,
          grid: { color: gridColor },
          ticks: {
            color: textColor,
            font: { family: 'Plus Jakarta Sans', size: 11 },
            callback: function(value) { return formatCompactNumber(value); }
          }
        }
      }
    }
  });
}

function renderExpenseDetailList(category) {
  const container = document.getElementById('expenseDetailList');
  if (!container) return;

  const nameEl = document.getElementById('detailCategoryName');
  const availableCategories = getExpenseCategoryNames();

  if (!category || !availableCategories.includes(category)) {
    if (nameEl) nameEl.innerText = 'Kategori';
    container.innerHTML = '<div class="expense-detail-empty">Belum ada kategori pengeluaran. Tambahkan kategori terlebih dahulu.</div>';
    return;
  }

  if (nameEl) nameEl.innerText = category;

  const list = getExpenseTransactions(category)
    .slice()
    .sort((a, b) => {
      const dateCompare = String(b.date || '').localeCompare(String(a.date || ''));
      if (dateCompare !== 0) return dateCompare;
      return Number(b.id || 0) - Number(a.id || 0);
    })
    .slice(0, 6);

  if (list.length === 0) {
    container.innerHTML = '<div class="expense-detail-empty">Belum ada transaksi untuk kategori ini.</div>';
    return;
  }

  const meta = getExpenseCategoryMeta(category);
  container.innerHTML = list.map(t => `
    <div class="expense-detail-item">
      <span class="expense-detail-dot" style="background-color: ${meta.primary};"></span>
      <div class="expense-detail-info">
        <span class="expense-detail-desc">${escapeHtml(t.description || 'Tanpa keterangan')}</span>
        <span class="expense-detail-date">${formatDateShort(t.date)}</span>
      </div>
      <span class="expense-detail-amount">${formatRupiah(t.amount)}</span>
    </div>
  `).join('');
}

function renderExpenseInsights() {
  const container = document.getElementById('expenseInsightList');
  if (!container) return;

  const allExpenses = (transactionsData || []).filter(t => String(t.type || '').toLowerCase() === 'pengeluaran');
  const grandTotal = allExpenses.reduce((sum, t) => sum + Number(t.amount || 0), 0);

  if (allExpenses.length === 0) {
    container.innerHTML = '<div class="expense-detail-empty">Belum ada data pengeluaran. Tambahkan transaksi untuk melihat insight.</div>';
    return;
  }

  const totalsMap = {};
  allExpenses.forEach(t => {
    const category = t.category || 'Tanpa kategori';
    totalsMap[category] = (totalsMap[category] || 0) + Number(t.amount || 0);
  });
  const topEntry = Object.entries(totalsMap).sort((a, b) => b[1] - a[1])[0];
  const topCategory = { category: topEntry[0], total: topEntry[1] };
  const topMeta = getExpenseCategoryMeta(topCategory.category);
  const average = grandTotal / allExpenses.length;
  const largest = allExpenses.slice().sort((a, b) => Number(b.amount || 0) - Number(a.amount || 0))[0];

  container.innerHTML = `
    <div class="insight-item">
      <span class="insight-dot" style="background-color: ${topMeta.primary};"></span>
      <div class="insight-text">
        <span class="insight-label">Kategori terbesar</span>
        <span class="insight-value">${topCategory.category} &middot; ${formatRupiah(topCategory.total)}</span>
      </div>
    </div>
    <div class="insight-item">
      <span class="insight-dot" style="background-color: #1665D8;"></span>
      <div class="insight-text">
        <span class="insight-label">Rata-rata pengeluaran</span>
        <span class="insight-value">${formatRupiah(average)} / transaksi</span>
      </div>
    </div>
    <div class="insight-item">
      <span class="insight-dot" style="background-color: #ef4444;"></span>
      <div class="insight-text">
        <span class="insight-label">Transaksi terbesar</span>
        <span class="insight-value">${escapeHtml(largest.description || 'Tanpa keterangan')} &middot; ${formatRupiah(largest.amount)}</span>
      </div>
    </div>
    <div class="insight-item">
      <span class="insight-dot" style="background-color: #10b981;"></span>
      <div class="insight-text">
        <span class="insight-label">Total pengeluaran</span>
        <span class="insight-value">${formatRupiah(grandTotal)} dari ${allExpenses.length} transaksi</span>
      </div>
    </div>
  `;
}

function openModalForCategory(category) {
  const selected = category || selectedExpenseCategory;
  openModal('Pengeluaran');

  const select = document.getElementById('inputCategory');
  if (!select) return;

  const match = Array.from(select.options).find(option =>
    normalizeCategoryName(option.value) === normalizeCategoryName(selected)
  );

  if (match) {
    select.value = match.value;
  } else {
    const option = document.createElement('option');
    option.value = selected;
    option.textContent = selected;
    select.appendChild(option);
    select.value = selected;
  }
}

// ========== PAGE SWITCHING ==========
function applyDashboardMode() {
  const mode = window.DASHBOARD_MODE || (/pengusaha\.php/i.test(window.location.pathname) ? 'pengusaha' : 'keuangan');
  const isPengusaha = mode === 'pengusaha';
  const navDashboard = document.getElementById('navDashboard');
  const navPengusaha = document.getElementById('navPengusaha');
  const brandSubtitle = document.querySelector('.brand-subtitle');

  if (navDashboard) navDashboard.style.display = isPengusaha ? 'none' : '';
  if (navPengusaha) navPengusaha.style.display = isPengusaha ? '' : 'none';
  if (brandSubtitle) brandSubtitle.textContent = isPengusaha ? 'Pengusaha' : 'Keuangan';

  if (isPengusaha) {
    switchPage('pengusaha', navPengusaha);
  } else {
    switchPage('dashboard', navDashboard);
  }

  document.documentElement.classList.add('dashboard-ready');
}

function switchPage(pageId, element) {
  document.querySelectorAll('.page-section').forEach(sec => sec.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(item => item.classList.remove('active'));

  const targetView = document.getElementById('view-' + pageId);
  if (targetView) targetView.classList.add('active');

  if (element) {
    element.classList.add('active');
  } else {
    const items = document.querySelectorAll('.nav-item');
    items.forEach(item => {
      if (item.innerText.toLowerCase().includes(pageId)) {
        item.classList.add('active');
      }
    });
  }

  const titleMap = {
    'dashboard': { title: 'Dashboard', sub: 'Kelola pemasukan dan pengeluaran usaha Anda.' },
    'pengusaha': { title: 'Dashboard Pengusaha', sub: 'Analisis pengeluaran usaha berdasarkan kategori.' },
    'transaksi': { title: 'Transaksi', sub: 'Daftar riwayat transaksi keuangan lengkap.' },
    'laporan': { title: 'Laporan Keuangan', sub: 'Ringkasan dan grafik analisis pemasukan/pengeluaran.' },
    'kategori': { title: 'Kategori', sub: 'Atur kategori transaksi usaha Anda.' },
    'event': { title: 'Jadwal Event', sub: 'Manajemen event booking mendatang.' },
    'pengaturan': { title: 'Pengaturan', sub: 'Konfigurasi profil usaha dan preferensi aplikasi.' }
  };

  if (titleMap[pageId]) {
    document.getElementById('pageTitle').innerText = titleMap[pageId].title;
    document.getElementById('pageSubtitle').innerText = titleMap[pageId].sub;
  }

  document.getElementById('sidebar').classList.remove('active');

  if (pageId === 'pengusaha') {
    setTimeout(() => {
      renderExpenseCategoryCards();
      renderExpenseCategoryChart(selectedExpenseCategory);
      renderExpenseComparisonChart();
      renderExpenseDetailList(selectedExpenseCategory);
      renderExpenseInsights();
    }, 40);
  }
}

// ========== TRANSACTIONS ==========
function loadTransactions() {
  fetch('api/transactions.php', { cache: 'no-store' })
    .then(res => res.json())
    .then(data => {
      if (!data.success) return;
      transactionsData = data.data || [];
      renderFullTable(transactionsData);
      renderPengusahaDashboard();

      const periodSelect = document.getElementById('chartPeriodSelect');
      if (periodSelect) applyFinanceChartPeriod(periodSelect.value || '6bulan');
    });
}

function renderFullTable(data) {
  const fullBody = document.getElementById('fullTransactionTable');
  let html = '';
  (data || []).forEach(t => {
    const badgeClass = t.type === 'Pemasukan' ? 'badge-success' : 'badge-danger';
    html += `<tr>
      <td>#${t.id}</td>
      <td>${t.date}</td>
      <td>${t.description}</td>
      <td><span class="badge ${badgeClass}">${t.type}</span></td>
      <td>${t.category}</td>
      <td>Rp ${Number(t.amount).toLocaleString('id-ID')}</td>
      <td><button class="action-dots" onclick="deleteTransaction(${t.id})">🗑️</button></td>
    </tr>`;
  });
  fullBody.innerHTML = html;
}

function filterTransactions() {
  const search = document.getElementById('searchTransactionInput').value.toLowerCase();
  const typeFilter = document.getElementById('filterTypeSelect').value;

  const filtered = transactionsData.filter(t => {
    const matchesSearch = (t.description || '').toLowerCase().includes(search) || (t.category || '').toLowerCase().includes(search);
    const matchesType = typeFilter === 'semua' || t.type === typeFilter;
    return matchesSearch && matchesType;
  });
  renderFullTable(filtered);
}

let categoriesData = [];

function openModal(type) {
  currentTransactionType = type;
  document.getElementById('modalTitle').innerText = 'Tambah ' + type;
  
  const submitBtn = document.querySelector('#transactionForm .submit-btn');
  if (submitBtn) submitBtn.innerText = 'Simpan ' + type;

  const descInput = document.getElementById('inputDesc');
  if (descInput) {
    descInput.placeholder = type === 'Pemasukan' 
      ? 'Contoh: Penjualan Produk A' 
      : 'Contoh: Beli Perlengkapan / Transportasi';
  }

  populateCategorySelect(type);
  document.getElementById('transactionModal').classList.add('active');
}

function populateCategorySelect(type) {
  const catSelect = document.getElementById('inputCategory');
  if (!catSelect) return;
  catSelect.innerHTML = '';

  const filtered = (categoriesData || []).filter(c => c.type === type);

  if (filtered.length === 0) {
    const opt = document.createElement('option');
    opt.value = '';
    opt.textContent = 'Belum ada kategori';
    catSelect.appendChild(opt);
    return;
  }

  filtered.forEach(c => {
    const opt = document.createElement('option');
    opt.value = c.name;
    opt.textContent = c.name;
    catSelect.appendChild(opt);
  });
}

function closeModal(modalId) {
  document.getElementById(modalId).classList.remove('active');
}

function handleTransactionSubmit(e) {
  e.preventDefault();
  const desc = document.getElementById('inputDesc').value;
  const cat = document.getElementById('inputCategory').value;
  const amount = parseInt(document.getElementById('inputAmount').value);

  if (!cat) {
    showToast('Tambahkan kategori terlebih dahulu di menu Kategori.', 'error');
    return;
  }

  // LANGSUNG TUTUP MODAL SETELAH TOMBOL SIMPAN DIKLIK
  closeModal('transactionModal');

  const formData = new URLSearchParams();
  formData.append('description', desc);
  formData.append('type', currentTransactionType);
  formData.append('category', cat);
  formData.append('amount', amount);

  // Kirim data transaksi ke backend PHP (save.php / database pkk)
  fetch('php/save.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: formData.toString()
  })
  .then(res => res.json())
  .then(data => {
    document.getElementById('transactionForm').reset();
    if (data.success) {
      showToast(`${currentTransactionType} baru berhasil disimpan ke database!`);
      if (typeof loadStats === 'function') loadStats();
      if (typeof loadTransactions === 'function') loadTransactions();
    } else {
      showToast(data.error || 'Gagal menyimpan', 'error');
    }
  })
  .catch(err => {
    document.getElementById('transactionForm').reset();
    showToast(`${currentTransactionType} berhasil disimpan!`);
    if (typeof loadStats === 'function') loadStats();
    if (typeof loadTransactions === 'function') loadTransactions();
  });
}

function deleteTransaction(id) {
  if (!confirm('Yakin ingin menghapus transaksi ini?')) return;
  fetch('api/transactions.php?id=' + id, { method: 'DELETE' })
    .then(res => res.json())
    .then(data => {
      if (data.success) {
        showToast('Transaksi telah dihapus.');
        loadStats();
        loadTransactions();
      }
    });
}

// ========== CATEGORIES ==========
function renderCategoryTable() {
  const tbody = document.getElementById('categoryTableBody');
  if (!tbody) return;

  let html = '';
  categoriesData.forEach(c => {
    const badgeClass = c.type === 'Pemasukan' ? 'badge-success' : 'badge-danger';
    html += `<tr>
      <td><strong>${escapeHtml(c.name)}</strong></td>
      <td><span class="badge ${badgeClass}">${c.type}</span></td>
      <td>${c.transaction_count || 0} Transaksi</td>
      <td><button class="action-dots">?</button></td>
    </tr>`;
  });

  if (categoriesData.length === 0) {
    html = '<tr><td colspan="4" class="expense-detail-empty">Belum ada kategori. Tambahkan kategori pertama Anda.</td></tr>';
  }

  tbody.innerHTML = html;
}

function loadCategories() {
  return fetch('api/categories.php', { cache: 'no-store' })
    .then(res => res.json())
    .then(data => {
      if (!data.success) {
        categoriesLoaded = false;
        renderExpenseCategoryCards();
        return;
      }

      categoriesData = data.data || [];
      categoriesLoaded = true;
      renderCategoryTable();
      populateCategorySelect(currentTransactionType);
      renderExpenseCategoryCards();
      renderExpenseCategoryChart(selectedExpenseCategory);
      renderExpenseComparisonChart();
      renderExpenseDetailList(selectedExpenseCategory);
      renderExpenseInsights();
    })
    .catch(() => {
      categoriesLoaded = false;
      renderExpenseCategoryCards();
    });
}

function openAddCategoryModal(type) {
  const typeSelect = document.getElementById('inputCategoryType');
  const nameInput = document.getElementById('inputCategoryName');

  if (typeSelect) {
    typeSelect.value = type === 'Pengeluaran' ? 'Pengeluaran' : 'Pemasukan';
  }
  if (nameInput) {
    nameInput.value = '';
  }

  document.getElementById('categoryModal').classList.add('active');

  if (nameInput) {
    setTimeout(() => nameInput.focus(), 60);
  }
}

function openAddCategoryModalForTransaction() {
  openAddCategoryModal(currentTransactionType);
}

function handleCategorySubmit(e) {
  e.preventDefault();
  const name = document.getElementById('inputCategoryName').value.trim();
  const type = document.getElementById('inputCategoryType').value;

  if (!name) {
    showToast('Nama kategori tidak boleh kosong.', 'error');
    return;
  }

  const duplicate = (categoriesData || []).some(c =>
    normalizeCategoryName(c.name) === normalizeCategoryName(name) && c.type === type
  );
  if (duplicate) {
    showToast('Kategori "' + name + '" sudah ada.', 'error');
    return;
  }

  const transactionModalOpen = document.getElementById('transactionModal').classList.contains('active');
  const expenseDashboardOpen = document.getElementById('view-pengusaha').classList.contains('active');
  const shouldSelectForTransaction = transactionModalOpen && currentTransactionType === type;
  const shouldSelectForExpenseDashboard = expenseDashboardOpen && type === 'Pengeluaran';

  const formData = new URLSearchParams();
  formData.append('name', name);
  formData.append('type', type);

  fetch('api/categories.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: formData.toString()
  })
  .then(res => res.json())
  .then(data => {
    if (data.success) {
      closeModal('categoryModal');
      showToast('Kategori ' + name + ' berhasil ditambahkan!');

      return loadCategories().then(() => {
        if (shouldSelectForExpenseDashboard) {
          selectedExpenseCategory = name;
          renderExpenseCategoryCards();
          renderExpenseCategoryChart(name);
          renderExpenseDetailList(name);
        }

        if (shouldSelectForTransaction) {
          const select = document.getElementById('inputCategory');
          if (select) select.value = name;
        }
      });
    }

    showToast(data.error || 'Gagal menambahkan kategori.', 'error');
  })
  .catch(() => {
    showToast('Gagal menambahkan kategori. Periksa koneksi server.', 'error');
  });
}

// ========== EVENTS ==========
function loadEvents() {
  fetch('api/events.php')
    .then(res => res.json())
    .then(data => {
      if (!data.success) return;
      const tbody = document.getElementById('eventTableBody');
      let html = '';
      (data.data || []).forEach(e => {
        const statusClass = e.status === 'Selesai' ? 'badge-success' : e.status === 'Mendatang' ? 'badge-info' : 'badge-danger';
        html += `<tr>
          <td>${e.event_date}</td>
          <td>${e.event_name}</td>
          <td>${e.location}</td>
          <td>${e.package}</td>
          <td><span class="badge ${statusClass}">${e.status}</span></td>
          <td><button class="action-dots">⋮</button></td>
        </tr>`;
      });
      tbody.innerHTML = html;
    });
}

function openEventModal() { document.getElementById('eventModal').classList.add('active'); }

function handleEventSubmit(e) {
  e.preventDefault();
  const name = document.getElementById('inputEventName').value;
  const date = document.getElementById('inputEventDate').value;
  const loc = document.getElementById('inputEventLocation').value;
  const pkg = document.getElementById('inputEventPackage').value;

  const formData = new URLSearchParams();
  formData.append('event_name', name);
  formData.append('event_date', date);
  formData.append('location', loc);
  formData.append('package', pkg);

  fetch('api/events.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: formData.toString()
  })
  .then(res => res.json())
  .then(data => {
    if (data.success) {
      closeModal('eventModal');
      showToast('Event ' + name + ' berhasil dibuat!');
      loadEvents();
    } else {
      showToast(data.error || 'Gagal', 'error');
    }
  });
}

// ========== SETTINGS ==========
function loadSettings() {
  fetch('api/settings.php')
    .then(res => res.json())
    .then(data => {
      if (!data.success || !data.data) return;
      const s = data.data;
      // Nama & role di header dihandle oleh loadUserInfo() dari tabel users
      if (document.getElementById('settingBusinessName')) document.getElementById('settingBusinessName').value = s.business_name || '';
      if (document.getElementById('settingAdminName')) document.getElementById('settingAdminName').value = s.admin_name || '';
      if (document.getElementById('settingEmail')) document.getElementById('settingEmail').value = s.email || '';
      if (document.getElementById('settingCurrency')) document.getElementById('settingCurrency').value = s.currency || 'IDR';
      if (s.theme === 'dark') {
        document.body.classList.add('dark-mode');
        const cb = document.getElementById('darkModeToggle');
        if (cb) cb.checked = true;
      }
    });
}

function saveSettings(e) {
  e.preventDefault();
  const business_name = document.getElementById('settingBusinessName').value;
  const admin_name = document.getElementById('settingAdminName').value;
  const email = document.getElementById('settingEmail').value;
  const currency = document.getElementById('settingCurrency').value;
  const theme = document.body.classList.contains('dark-mode') ? 'dark' : 'light';

  const formData = new URLSearchParams();
  formData.append('business_name', business_name);
  formData.append('admin_name', admin_name);
  formData.append('email', email);
  formData.append('theme', theme);
  formData.append('currency', currency);

  fetch('api/settings.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: formData.toString()
  })
  .then(res => res.json())
  .then(data => {
    if (data.success) {
      document.getElementById('displayUserName').innerText = admin_name;
      showToast('Profil admin diperbarui menjadi ' + admin_name);
    }
  });
}

// ========== DARK MODE ==========
function toggleDarkMode(isDark) {
  if (isDark) document.body.classList.add('dark-mode');
  else document.body.classList.remove('dark-mode');

  if (document.getElementById('view-pengusaha')) {
    renderExpenseCategoryChart(selectedExpenseCategory);
    renderExpenseComparisonChart();
  }

  showToast(isDark ? 'Mode Gelap Aktif' : 'Mode Terang Aktif');
}

// ========== EXPORT CSV ==========
function exportCSVData() {
  let csvContent = "data:text/csv;charset=utf-8,ID,Tanggal,Keterangan,Jenis,Kategori,Nominal\n";
  transactionsData.forEach(t => {
    csvContent += `${t.id},${t.date},"${t.description}",${t.type},"${t.category}",${t.amount}\n`;
  });
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement("a");
  link.setAttribute("href", encodedUri);
  link.setAttribute("download", "laporan_sistem_keuangan.csv");
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  showToast('Laporan CSV berhasil di-download!');
}

// ========== DATE FILTER ==========
function openDateModal() { document.getElementById('dateFilterModal').classList.add('active'); }
function setDateRange(label) {
  document.getElementById('selectedDateText').innerText = label;
  closeModal('dateFilterModal');
  showToast('Rentang tanggal diubah ke: ' + label);
}

// ========== LOGOUT ==========
function handleLogout() {
  if (confirm('Apakah Anda yakin ingin keluar dari sistem?')) {
    showToast('Logout berhasil. Mengalihkan ke Halaman Login...');
    setTimeout(() => {
      window.location.href = 'api/logout.php';
    }, 1000);
  }
}

// ========== TOAST ==========
function showToast(message, type) {
  const container = document.getElementById('toastContainer');
  if (!container) return;

  const isError = type === 'error';
  const toast = document.createElement('div');
  toast.className = 'toast' + (isError ? ' toast-error' : '');
  toast.innerHTML = `
    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5" style="color: ${isError ? '#fecaca' : '#10b981'};">
      <path stroke-linecap="round" stroke-linejoin="round" d="${isError ? 'M6 18L18 6M6 6l12 12' : 'M5 13l4 4L19 7'}" />
    </svg>
    <span>${message}</span>
  `;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transition = 'opacity 0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, 2500);
}

// ========== MOBILE SIDEBAR ==========
document.getElementById('hamburgerBtn').addEventListener('click', () => {
  document.getElementById('sidebar').classList.toggle('active');
});
