export const CATEGORIES = [
  { id: 'food',          label: 'Food & Groceries',     icon: '🥦', color: '#4ade80' },
  { id: 'chemicals',     label: 'Cleaning & Chemicals',  icon: '🧴', color: '#60a5fa' },
  { id: 'clothing',      label: 'Clothing',              icon: '👕', color: '#f472b6' },
  { id: 'transport',     label: 'Transport',             icon: '🚗', color: '#f59e0b' },
  { id: 'health',        label: 'Health',                icon: '💊', color: '#34d399' },
  { id: 'entertainment', label: 'Entertainment',         icon: '🎬', color: '#a78bfa' },
  { id: 'utilities',     label: 'Utilities',             icon: '⚡', color: '#fb923c' },
  { id: 'other',         label: 'Other',                 icon: '📦', color: '#94a3b8' },
];

export const MEMBER_COLORS = [
  '#6366f1', '#f472b6', '#4ade80', '#f59e0b',
  '#60a5fa', '#a78bfa', '#fb923c', '#34d399',
];

export const MEMBER_EMOJIS = ['👤','👩','👨','🧑','👧','👦','🧔','👩‍🦱'];

export function formatCurrency(amount, currency = 'RSD') {
  const n = parseFloat(amount) || 0;
  return new Intl.NumberFormat('sr-RS', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n) + ' ' + currency;
}

export function getCategoryById(id) {
  return CATEGORIES.find(c => c.id === id) || CATEGORIES[CATEGORIES.length - 1];
}

export function getMonthName(month) {
  return new Date(2024, month - 1).toLocaleString('default', { month: 'long' });
}

export function currentYearMonth() {
  const d = new Date();
  return { year: d.getFullYear(), month: d.getMonth() + 1 };
}
