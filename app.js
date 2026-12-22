const STORAGE_KEY = 'finprep_transactions_v1';
const THEME_KEY = 'finprep_theme';

const CATEGORIES = {
  income: ['Salário', 'Extra / Freelance', 'Investimentos', 'Reembolso', 'Outros'],
  expense: ['Alimentação', 'Moradia', 'Transporte / Moto', 'Saúde / Treino', 'Lazer', 'Educação', 'Assinaturas', 'Outros']
};

// Elementos
const form = document.getElementById('transactionForm');
const typeSelect = document.getElementById('type');
const categorySelect = document.getElementById('category');
const amountInput = document.getElementById('amount');
const dateInput = document.getElementById('date');
const descriptionInput = document.getElementById('description');
const filterSelect = document.getElementById('filterType');
const listEl = document.getElementById('transactionList');
const emptyState = document.getElementById('emptyState');

const balanceDisplay = document.getElementById('balanceDisplay');
const incomeDisplay = document.getElementById('incomeDisplay');
const expenseDisplay = document.getElementById('expenseDisplay');
const themeToggle = document.getElementById('themeToggle');
const exportBtn = document.getElementById('exportBtn');

let transactions = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];

// Utilitários
const formatCurrency = (value) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);

const formatDateBR = (isoDate) => {
  const [y, m, d] = isoDate.split('-');
  return `${d}/${m}/${y}`;
};

const getTodayISO = () => {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now - offset).toISOString().split('T')[0];
};

// Atualiza categorias conforme o tipo selecionado
function populateCategories() {
  const type = typeSelect.value;
  categorySelect.innerHTML = CATEGORIES[type]
    .map((cat) => `<option value="${cat}">${cat}</option>`)
    .join('');
}

// Salva e renderiza
function saveAndRender() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
  render();
}

function render() {
  const filter = filterSelect.value;

  // Totais gerais (sempre sobre todos os lançamentos)
  const totals = transactions.reduce(
    (acc, tx) => {
      if (tx.type === 'income') acc.income += tx.amount;
      else acc.expense += tx.amount;
      return acc;
    },
    { income: 0, expense: 0 }
  );

  const balance = totals.income - totals.expense;
  balanceDisplay.textContent = formatCurrency(balance);
  incomeDisplay.textContent = formatCurrency(totals.income);
  expenseDisplay.textContent = formatCurrency(totals.expense);

  // Lista filtrada e ordenada por data decrescente
  const filtered = transactions
    .filter((tx) => filter === 'all' || tx.type === filter)
    .sort((a, b) => new Date(b.date) - new Date(a.date) || b.id - a.id);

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
        <span class="tx-meta">${formatDateBR(tx.date)} • ${tx.category}</span>
      </div>
      <div class="tx-right">
        <span class="tx-amount ${amountClass}">${sign} ${formatCurrency(tx.amount)}</span>
        <button class="btn-delete" data-id="${tx.id}" title="Excluir">✕</button>
      </div>
    `;
    listEl.appendChild(li);
  });
}

function escapeHTML(str) {
  return str.replace(/[&<>"']/g, (m) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[m]));
}

// Eventos
typeSelect.addEventListener('change', populateCategories);
filterSelect.addEventListener('change', render);

form.addEventListener('submit', (e) => {
  e.preventDefault();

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
  dateInput.value = getTodayISO();
  amountInput.focus();
});

listEl.addEventListener('click', (e) => {
  if (e.target.classList.contains('btn-delete')) {
    const id = Number(e.target.dataset.id);
    transactions = transactions.filter((tx) => tx.id !== id);
    saveAndRender();
  }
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

// Registro do Service Worker
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch((err) => console.error('SW falhou:', err));
  });
}

// Inicialização
initTheme();
dateInput.value = getTodayISO();
populateCategories();
render();
