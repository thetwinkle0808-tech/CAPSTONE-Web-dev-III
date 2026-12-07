const token = localStorage.getItem('finpulse_token');
if (!token) window.location.href = '/index.html';

let transactions = [];
let userProfile = null;
let categoryChartInstance = null;
let cashflowChartInstance = null;

document.getElementById('tx-date').valueAsDate = new Date();

const authHeaders = {
  'Content-Type': 'application/json',
  'Authorization': `Bearer ${token}`
};

function logout() {
  localStorage.removeItem('finpulse_token');
  window.location.href = '/index.html';
}

async function initDashboard() {
  try {
    const [userRes, txRes] = await Promise.all([
      fetch('/api/auth/me', { headers: authHeaders }),
      fetch('/api/transactions', { headers: authHeaders })
    ]);

    if (!userRes.ok) return logout();

    userProfile = await userRes.json();
    transactions = await txRes.json();

    document.getElementById('user-name').textContent = userProfile.name;
    document.getElementById('user-avatar').src = userProfile.avatar;
    document.getElementById('budget-input').value = userProfile.monthlyBudget;

    refreshUI();
  } catch (err) {
    console.error('Initialization error:', err);
  }
}

function refreshUI() {
  updateKPIs();
  renderCharts();
  renderTransactions();
}

function updateKPIs() {
  const income = transactions
    .filter(t => t.type === 'income')
    .reduce((sum, t) => sum + t.amount, 0);

  const expense = transactions
    .filter(t => t.type === 'expense')
    .reduce((sum, t) => sum + t.amount, 0);

  const balance = income - expense;
  const budget = userProfile?.monthlyBudget || 50000;
  const pct = budget > 0 ? Math.min(Math.round((expense / budget) * 100), 100) : 0;

  document.getElementById('kpi-balance').textContent = `₹${balance.toLocaleString('en-IN')}`;
  document.getElementById('kpi-income').textContent = `₹${income.toLocaleString('en-IN')}`;
  document.getElementById('kpi-expense').textContent = `₹${expense.toLocaleString('en-IN')}`;
  document.getElementById('kpi-budget-pct').textContent = `${Math.round((expense / budget) * 100)}%`;

  const bar = document.getElementById('budget-bar');
  bar.style.width = `${pct}%`;
  bar.style.background = expense > budget
    ? 'linear-gradient(90deg, #ef4444, #ff2e7e)'
    : 'linear-gradient(90deg, #06b6d4, #ff2e7e)';
}

function renderCharts() {
  // 1. Category Doughnut Chart (Expenses)
  const expenseMap = {};
  transactions.filter(t => t.type === 'expense').forEach(t => {
    expenseMap[t.category] = (expenseMap[t.category] || 0) + t.amount;
  });

  const catLabels = Object.keys(expenseMap);
  const catValues = Object.values(expenseMap);

  if (categoryChartInstance) categoryChartInstance.destroy();
  categoryChartInstance = new Chart(document.getElementById('categoryChart'), {
    type: 'doughnut',
    data: {
      labels: catLabels.length ? catLabels : ['No Expenses Yet'],
      datasets: [{
        data: catValues.length ? catValues : [1],
        backgroundColor: catValues.length
          ? ['#ff2e7e', '#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#ec4899', '#6366f1']
          : ['rgba(255,255,255,0.08)'],
        borderWidth: 0
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { position: 'right', labels: { color: '#cbd5e1', font: { size: 12 } } }
      }
    }
  });

  // 2. Monthly Income vs Expense Bar Chart
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthlyIncome = new Array(12).fill(0);
  const monthlyExpense = new Array(12).fill(0);

  transactions.forEach(t => {
    const m = new Date(t.date).getMonth();
    if (t.type === 'income') monthlyIncome[m] += t.amount;
    else monthlyExpense[m] += t.amount;
  });

  if (cashflowChartInstance) cashflowChartInstance.destroy();
  cashflowChartInstance = new Chart(document.getElementById('cashflowChart'), {
    type: 'bar',
    data: {
      labels: months,
      datasets: [
        { label: 'Income', data: monthlyIncome, backgroundColor: '#10b981', borderRadius: 6 },
        { label: 'Expense', data: monthlyExpense, backgroundColor: '#ff2e7e', borderRadius: 6 }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        x: { ticks: { color: '#94a3b8' }, grid: { display: false } },
        y: { ticks: { color: '#94a3b8' }, grid: { color: 'rgba(255,255,255,0.05)' } }
      },
      plugins: {
        legend: { labels: { color: '#cbd5e1' } }
      }
    }
  });
}

function renderTransactions() {
  const search = document.getElementById('search-input').value.toLowerCase();
  const typeFilter = document.getElementById('filter-type').value;
  const catFilter = document.getElementById('filter-category').value;

  const filtered = transactions.filter(t => {
    const matchesSearch = t.title.toLowerCase().includes(search) || (t.notes && t.notes.toLowerCase().includes(search));
    const matchesType = typeFilter === 'all' || t.type === typeFilter;
    const matchesCat = catFilter === 'all' || t.category === catFilter;
    return matchesSearch && matchesType && matchesCat;
  });

  const tbody = document.getElementById('tx-table-body');
  if (!filtered.length) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; color:var(--text-muted); padding:28px;">No matching transactions found. Add one above!</td></tr>`;
    return;
  }

  tbody.innerHTML = filtered.map(t => `
    <tr>
      <td>${new Date(t.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</td>
      <td style="font-weight:600;">${t.title}</td>
      <td>${t.category}</td>
      <td><span class="pill ${t.type === 'income' ? 'pill-income' : 'pill-expense'}">${t.type.toUpperCase()}</span></td>
      <td style="font-weight:700; color:${t.type === 'income' ? '#34d399' : '#f87171'};">
        ${t.type === 'income' ? '+' : '-'}₹${t.amount.toLocaleString('en-IN')}
      </td>
      <td style="color:var(--text-muted); font-size:0.88rem;">${t.notes || '—'}</td>
      <td>
        <button class="action-btn" style="color:#38bdf8;" onclick="openEditModal('${t._id}')" title="Edit"><i class="fa-solid fa-pen-to-square"></i></button>
        <button class="action-btn" style="color:#f87171;" onclick="deleteTransaction('${t._id}')" title="Delete"><i class="fa-solid fa-trash"></i></button>
      </td>
    </tr>
  `).join('');
}

// Add Transaction
document.getElementById('tx-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const payload = {
    title: document.getElementById('tx-title').value,
    amount: document.getElementById('tx-amount').value,
    type: document.getElementById('tx-type').value,
    category: document.getElementById('tx-category').value,
    date: document.getElementById('tx-date').value,
    notes: document.getElementById('tx-notes').value
  };

  const res = await fetch('/api/transactions', {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify(payload)
  });

  if (res.ok) {
    const created = await res.json();
    transactions.unshift(created);
    e.target.reset();
    document.getElementById('tx-date').valueAsDate = new Date();
    refreshUI();
  }
});

// Delete Transaction
async function deleteTransaction(id) {
  if (!confirm('Delete this transaction?')) return;
  const res = await fetch(`/api/transactions/${id}`, {
    method: 'DELETE',
    headers: authHeaders
  });
  if (res.ok) {
    transactions = transactions.filter(t => t._id !== id);
    refreshUI();
  }
}

// Edit Modal Logic
function openEditModal(id) {
  const tx = transactions.find(t => t._id === id);
  if (!tx) return;

  document.getElementById('edit-id').value = tx._id;
  document.getElementById('edit-title').value = tx.title;
  document.getElementById('edit-amount').value = tx.amount;
  document.getElementById('edit-type').value = tx.type;
  document.getElementById('edit-category').value = tx.category;
  document.getElementById('edit-date').value = new Date(tx.date).toISOString().split('T')[0];
  document.getElementById('edit-notes').value = tx.notes || '';

  document.getElementById('edit-modal').classList.add('active');
}

function closeEditModal() {
  document.getElementById('edit-modal').classList.remove('active');
}

document.getElementById('edit-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = document.getElementById('edit-id').value;
  const payload = {
    title: document.getElementById('edit-title').value,
    amount: document.getElementById('edit-amount').value,
    type: document.getElementById('edit-type').value,
    category: document.getElementById('edit-category').value,
    date: document.getElementById('edit-date').value,
    notes: document.getElementById('edit-notes').value
  };

  const res = await fetch(`/api/transactions/${id}`, {
    method: 'PUT',
    headers: authHeaders,
    body: JSON.stringify(payload)
  });

  if (res.ok) {
    const updated = await res.json();
    transactions = transactions.map(t => (t._id === id ? updated : t));
    closeEditModal();
    refreshUI();
  }
});

// Update Monthly Budget
async function updateBudget() {
  const monthlyBudget = document.getElementById('budget-input').value;
  const res = await fetch('/api/auth/budget', {
    method: 'PUT',
    headers: authHeaders,
    body: JSON.stringify({ monthlyBudget })
  });
  if (res.ok) {
    userProfile = await res.json();
    updateKPIs();
    alert('Monthly budget updated!');
  }
}

// Export CSV Report
function exportCSV() {
  if (!transactions.length) return alert('No transactions to export!');
  const headers = ['Date', 'Title', 'Category', 'Type', 'Amount (INR)', 'Notes'];
  const rows = transactions.map(t => [
    new Date(t.date).toISOString().split('T')[0],
    `"${t.title.replace(/"/g, '""')}"`,
    `"${t.category}"`,
    t.type,
    t.amount,
    `"${(t.notes || '').replace(/"/g, '""')}"`
  ]);

  const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
  const link = document.createElement('a');
  link.setAttribute('href', encodeURI(csvContent));
  link.setAttribute('download', `FinPulse_Report_${new Date().toISOString().split('T')[0]}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

initDashboard();