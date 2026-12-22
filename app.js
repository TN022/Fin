const STORAGE_KEY = 'finprep_transactions_v1';
const THEME_KEY = 'finprep_theme';

const CATEGORIES = {
  income: ['Salário', 'Extra / Freelance', 'Investimentos', 'Reembolso', 'Outros'],
  expense: ['Alimentação', 'Moradia', 'Transporte / Moto', 'Saúde / Treino', 'Lazer', 'Educação', 'Assinaturas', 'Outros']
};

// Elementos principais
const form = document.getElementById('transactionForm');
const typeSelect = document.getElementById('type');
const categorySelect = document.getElementById('category');
const amountInput = document.getElementById('amount');
const dateInput = document.getElementById('date');
const descriptionInput = document.getElementById('description');
const historyMonthInput = document.getElementById('historyMonth');
const filterSelect = document.getElementById('filterType');
const listEl = document.getElementById('transactionList');
const emptyState = document.getElementById('emptyState');

const balanceDisplay = document.getElementById('balanceDisplay');
const incomeDisplay = document.getElementById('incomeDisplay');
const expenseDisplay = document.getElementById('expenseDisplay');
const themeToggle = document.getElementById('themeToggle');
const exportBtn = document.getElementById('exportBtn');
const exportPdfBtn = document.getElementById('exportPdfBtn');

// Elementos do Extrato do Mês
const statementBtn = document.getElementById('statementBtn');
const statementModal = document.getElementById('statementModal');
const closeStatementBtn = document.getElementById('closeStatementBtn');
const statementMonthInput = document.getElementById('statementMonth');
const statementSubtitle = document.getElementById('statementSubtitle');
const modalPdfBtn = document.getElementById('modalPdfBtn');

const stmtExpenseBody = document.getElementById('stmtExpenseBody');
const stmtIncomeBody = document.getElementById('stmtIncomeBody');
const stmtExpenseCount = document.getElementById('stmtExpenseCount');
const stmtIncomeCount = document.getElementById('stmtIncomeCount');
const stmtTotalExpense = document.getElementById('stmtTotalExpense');
const stmtTotalIncome = document.getElementById('stmtTotalIncome');
const stmtTotalBalance = document.getElementById('stmtTotalBalance');
const printSheet = document.getElementById('printSheet');

let transactions = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];

// Utilitários de data nativa
const getNowLocalParts = () => {
  const now = new Date();
  const year = String(now.getFullYear());
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return { year, month, day };
};

const getTodayISO = () => {
  const { year, month, day } = getNowLocalParts();
  return `${year}-${month}-${day}`;
};

const getCurrentMonthYM = () => {
  const { year, month } = getNowLocalParts();
  return `${year}-${month}`;
};

const formatCurrency = (value) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);

const formatDateBR = (isoDate) => {
  const [y, m, d] = isoDate.split('-');
  return `${d}/${m}/${y}`;
};

const formatDay = (isoDate) => {
  const parts = isoDate.split('-');
  return parts[2] || isoDate;
};

const formatMonthLabelPT = (ym) => {
  if (!ym || !ym.includes('-')) return 'Mês Atual';
  const [y, m] = ym.split('-').map(Number);
  const date = new Date(y, m - 1, 1);
  return new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' }).format(date);
};

const escapeHTML = (str) =>
  String(str).replace(/[&<>"']/g, (m) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[m]));

function syncNativeDate() {
  dateInput.value = getTodayISO();
}

function populateCategories() {
  const type = typeSelect.value;
  categorySelect.innerHTML = CATEGORIES[type]
    .map((cat) => `<option value="${cat}">${cat}</option>`)
    .join('');
}

function getMonthTransactions(ym) {
  return transactions
    .filter((tx) => tx.date.startsWith(ym))
    .sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id);
}

function computeMonthSummary(ym) {
  const items = getMonthTransactions(ym);
  const expenses = items.filter((tx) => tx.type === 'expense');
  const incomes = items.filter((tx) => tx.type === 'income');

  const totalExpense = expenses.reduce((sum, tx) => sum + Number(tx.amount), 0);
  const totalIncome = incomes.reduce((sum, tx) => sum + Number(tx.amount), 0);
  const balance = totalIncome - totalExpense;

  return { items, expenses, incomes, totalExpense, totalIncome, balance };
}

function saveAndRender() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
  render();
  if (!statementModal.hidden) {
    renderStatement();
  }
}

function render() {
  const selectedMonth = historyMonthInput.value || getCurrentMonthYM();
  const filter = filterSelect.value;

  // Totais gerais acumulados no topo
  const totals = transactions.reduce(
    (acc, tx) => {
      if (tx.type === 'income') acc.income += Number(tx.amount);
      else acc.expense += Number(tx.amount);
      return acc;
    },
    { income: 0, expense: 0 }
  );

  balanceDisplay.textContent = formatCurrency(totals.income - totals.expense);
  incomeDisplay.textContent = formatCurrency(totals.income);
  expenseDisplay.textContent = formatCurrency(totals.expense);

  // Lista filtrada por mês e tipo
  const filtered = transactions
    .filter((tx) => (!selectedMonth || tx.date.startsWith(selectedMonth)))
    .filter((tx) => filter === 'all' || tx.type === filter)
    .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);

  listEl.innerHTML = '';
  emptyState.style.display = filtered.length === 0 ? 'block' : 'none';

  filtered.forEach((tx) => {
    const li = document.createElement('li');
    li.className = `tx-item ${tx.type}`;

    const sign = tx.type === 'income' ? '+' : '-';
    const amountClass = tx.type === 'income' ? 'positive' : 'negative';

    li.innerHTML = `
      <div class="tx-info">
        <span class="tx-desc">${escapeHTML(tx.description)}</span>
        <span class="tx-meta">${formatDateBR(tx.date)} • ${escapeHTML(tx.category)}</span>
      </div>
      <div class="tx-right">
        <span class="tx-amount ${amountClass}">${sign} ${formatCurrency(tx.amount)}</span>
        <button class="btn-delete" data-id="${tx.id}" type="button" title="Excluir">✕</button>
      </div>
    `;
    listEl.appendChild(li);
  });
}

function renderStatement() {
  const ym = statementMonthInput.value || getCurrentMonthYM();
  const { expenses, incomes, totalExpense, totalIncome, balance } = computeMonthSummary(ym);

  statementSubtitle.textContent = `Referência: ${formatMonthLabelPT(ym)}`;
  stmtExpenseCount.textContent = String(expenses.length);
  stmtIncomeCount.textContent = String(incomes.length);

  stmtExpenseBody.innerHTML = expenses.length
    ? expenses.map((tx) => `
        <tr>
          <td>${formatDay(tx.date)}</td>
          <td><strong>${escapeHTML(tx.category)}</strong><br /><span>${escapeHTML(tx.description)}</span></td>
          <td class="num negative">${formatCurrency(tx.amount)}</td>
        </tr>
      `).join('')
    : '<tr><td colspan="3" class="stmt-empty">Sem gastos no mês.</td></tr>';

  stmtIncomeBody.innerHTML = incomes.length
    ? incomes.map((tx) => `
        <tr>
          <td>${formatDay(tx.date)}</td>
          <td><strong>${escapeHTML(tx.category)}</strong><br /><span>${escapeHTML(tx.description)}</span></td>
          <td class="num positive">${formatCurrency(tx.amount)}</td>
        </tr>
      `).join('')
    : '<tr><td colspan="3" class="stmt-empty">Sem entradas no mês.</td></tr>';

  stmtTotalExpense.textContent = formatCurrency(totalExpense);
  stmtTotalIncome.textContent = formatCurrency(totalIncome);
  stmtTotalBalance.textContent = formatCurrency(balance);
  stmtTotalBalance.className = balance >= 0 ? 'positive' : 'negative';
}

function exportMonthPDF(ym) {
  const targetYM = ym || statementMonthInput.value || historyMonthInput.value || getCurrentMonthYM();
  const { expenses, incomes, totalExpense, totalIncome, balance } = computeMonthSummary(targetYM);
  const label = formatMonthLabelPT(targetYM);

  const expenseRows = expenses.length
    ? expenses.map((tx) => `
        <tr>
          <td>${formatDay(tx.date)}</td>
          <td>${escapeHTML(tx.category)} — ${escapeHTML(tx.description)}</td>
          <td class="num">${formatCurrency(tx.amount)}</td>
        </tr>
      `).join('')
    : '<tr><td colspan="3">Sem gastos registrados.</td></tr>';

  const incomeRows = incomes.length
    ? incomes.map((tx) => `
        <tr>
          <td>${formatDay(tx.date)}</td>
          <td>${escapeHTML(tx.category)} — ${escapeHTML(tx.description)}</td>
          <td class="num">${formatCurrency(tx.amount)}</td>
        </tr>
      `).join('')
    : '<tr><td colspan="3">Sem entradas registradas.</td></tr>';

  printSheet.innerHTML = `
    <div class="print-header">
      <div>
        <h1>FinPrep — Extrato Mensal</h1>
        <div class="print-meta">Competência: ${escapeHTML(label)}</div>
      </div>
      <div class="print-meta">Gerado em ${formatDateBR(getTodayISO())}</div>
    </div>

    <div class="print-cols">
      <div class="print-box">
        <h2>Gastos (Saídas)</h2>
        <table class="print-table">
          <thead>
            <tr><th>Dia</th><th>Descrição</th><th class="num">Valor</th></tr>
          </thead>
          <tbody>${expenseRows}</tbody>
        </table>
      </div>

      <div class="print-box">
        <h2>Entradas (Receitas)</h2>
        <table class="print-table">
          <thead>
            <tr><th>Dia</th><th>Descrição</th><th class="num">Valor</th></tr>
          </thead>
          <tbody>${incomeRows}</tbody>
        </table>
      </div>
    </div>

    <div class="print-summary">
      <div><span>Total de Gastos</span><strong>${formatCurrency(totalExpense)}</strong></div>
      <div><span>Total de Entradas</span><strong>${formatCurrency(totalIncome)}</strong></div>
      <div><span>Balanço (Entradas − Gastos)</span><strong>${formatCurrency(balance)}</strong></div>
    </div>
  `;

  window.print();
}

// Eventos
typeSelect.addEventListener('change', populateCategories);
filterSelect.addEventListener('change', render);
historyMonthInput.addEventListener('change', render);

form.addEventListener('submit', (e) => {
  e.preventDefault();
  syncNativeDate();

  const newTx = {
    id: Date.now(),
    type: typeSelect.value,
    amount: parseFloat(amountInput.value),
    category: categorySelect.value,
    date: dateInput.value || getTodayISO(),
    description: descriptionInput.value.trim()
  };

  transactions.push(newTx);
  saveAndRender();

  amountInput.value = '';
  descriptionInput.value = '';
  syncNativeDate();
  amountInput.focus();
});

listEl.addEventListener('click', (e) => {
  if (e.target.classList.contains('btn-delete')) {
    const id = Number(e.target.dataset.id);
    transactions = transactions.filter((tx) => tx.id !== id);
    saveAndRender();
  }
});

// Extrato Modal
statementBtn.addEventListener('click', () => {
  if (!statementMonthInput.value) {
    statementMonthInput.value = historyMonthInput.value || getCurrentMonthYM();
  }
  renderStatement();
  statementModal.hidden = false;
});

closeStatementBtn.addEventListener('click', () => {
  statementModal.hidden = true;
});

statementModal.addEventListener('click', (e) => {
  if (e.target === statementModal) {
    statementModal.hidden = true;
  }
});

statementMonthInput.addEventListener('change', renderStatement);

// Exportar PDF
exportPdfBtn.addEventListener('click', () => {
  exportMonthPDF(historyMonthInput.value || getCurrentMonthYM());
});

modalPdfBtn.addEventListener('click', () => {
  exportMonthPDF(statementMonthInput.value || getCurrentMonthYM());
});

// Tema
function initTheme() {
  const saved = localStorage.getItem(THEME_KEY) || 'dark';
  document.documentElement.setAttribute('data-theme', saved);
}

themeToggle.addEventListener('click', () => {
  const current = document.documentElement.getAttribute('data-theme');
  const next = current === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem(THEME_KEY, next);
});

// Exportar Backup JSON
exportBtn.addEventListener('click', () => {
  const blob = new Blob([JSON.stringify(transactions, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `finprep-backup-${getTodayISO()}.json`;
  a.click();
  URL.revokeObjectURL(url);
});

// Atualiza data nativa ao voltar para o app
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    syncNativeDate();
  }
});

// Registro do Service Worker
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch((err) => console.error('SW falhou:', err));
  });
}

// Inicialização
initTheme();
syncNativeDate();
const currentYM = getCurrentMonthYM();
historyMonthInput.value = currentYM;
statementMonthInput.value = currentYM;
populateCategories();
render();
