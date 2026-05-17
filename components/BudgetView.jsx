'use client';
import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { formatCurrency, getCategoryById, CATEGORIES, getMonthName, currentYearMonth } from '../lib/utils';

export default function BudgetView({ currency }) {
  const now = currentYearMonth();
  const [year, setYear] = useState(now.year);
  const [month, setMonth] = useState(now.month);
  const [budgets, setBudgets] = useState({});
  const [expenses, setExpenses] = useState([]);
  const [editing, setEditing] = useState(null);
  const [editVal, setEditVal] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => { load(); }, [year, month]);

  async function load() {
    const start = `${year}-${String(month).padStart(2,'0')}-01`;
    const end = `${year}-${String(month).padStart(2,'0')}-31`;
    const [{ data: bud }, { data: exp }] = await Promise.all([
      supabase.from('monthly_budgets').select('*').eq('year', year).eq('month', month),
      supabase.from('expenses').select('*').gte('date', start).lte('date', end),
    ]);
    const budMap = {};
    (bud || []).forEach(b => { budMap[b.category ?? 'total'] = b.amount; });
    setBudgets(budMap);
    setExpenses(exp || []);
  }

  async function saveBudget(category, amount) {
    setSaving(true);
    const catKey = category === 'total' ? null : category;
    await supabase.from('monthly_budgets').upsert(
      { year, month, category: catKey, amount: parseFloat(amount) },
      { onConflict: 'year,month,category' }
    );
    setBudgets(prev => ({ ...prev, [category]: parseFloat(amount) }));
    setEditing(null);
    setSaving(false);
  }

  async function removeBudget(category) {
    const catKey = category === 'total' ? null : category;
    await supabase.from('monthly_budgets').delete()
      .eq('year', year).eq('month', month)
      .is('category', catKey);
    setBudgets(prev => { const n = { ...prev }; delete n[category]; return n; });
  }

  const catSpend = {};
  expenses.forEach(e => {
    catSpend[e.category] = (catSpend[e.category] || 0) + parseFloat(e.amount);
  });
  const totalSpent = expenses.reduce((s,e) => s + parseFloat(e.amount), 0);

  function BudgetRow({ label, icon, catKey, spent }) {
    const budget = budgets[catKey];
    const pct = budget ? Math.min((spent / budget) * 100, 100) : 0;
    const color = !budget ? '#6366f1' : pct > 90 ? '#ef4444' : pct > 70 ? '#f59e0b' : '#22c55e';
    const isEditing = editing === catKey;

    return (
      <div className="p-4 space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xl">{icon}</span>
            <span className="text-sm font-medium text-slate-200">{label}</span>
          </div>
          <div className="flex items-center gap-2">
            {budget ? (
              <>
                <span className="text-xs text-slate-500">{formatCurrency(spent, currency)} / {formatCurrency(budget, currency)}</span>
                <button onClick={() => { setEditing(catKey); setEditVal(String(budget)); }} className="text-indigo-400 text-xs">Edit</button>
                <button onClick={() => removeBudget(catKey)} className="text-slate-600 text-xs">✕</button>
              </>
            ) : (
              <>
                <span className="text-xs text-slate-600">{formatCurrency(spent, currency)} spent</span>
                <button onClick={() => { setEditing(catKey); setEditVal(''); }} className="text-indigo-400 text-xs">+ Set budget</button>
              </>
            )}
          </div>
        </div>

        {isEditing && (
          <div className="flex gap-2 slide-up">
            <input
              autoFocus
              type="number"
              className="input flex-1 py-1.5 text-sm"
              placeholder={`Budget in ${currency}`}
              value={editVal}
              onChange={e => setEditVal(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') saveBudget(catKey, editVal); if (e.key === 'Escape') setEditing(null); }}
            />
            <button className="btn-primary w-20 text-sm py-1.5" disabled={!editVal || saving} onClick={() => saveBudget(catKey, editVal)}>
              Save
            </button>
            <button className="btn-ghost py-1.5 text-sm" onClick={() => setEditing(null)}>Cancel</button>
          </div>
        )}

        {budget && (
          <div className="space-y-1">
            <div className="progress-bar">
              <div className="progress-fill" style={{ width: `${pct}%`, background: color }} />
            </div>
            <div className="flex justify-between text-xs">
              <span style={{ color }}>{Math.round(pct)}% used</span>
              <span className="text-slate-600">
                {budget > spent ? `${formatCurrency(budget - spent, currency)} left` : `${formatCurrency(spent - budget, currency)} over!`}
              </span>
            </div>
          </div>
        )}
      </div>
    );
  }

  const prevMonth = () => { if (month===1){setMonth(12);setYear(y=>y-1);}else setMonth(m=>m-1); };
  const nextMonth = () => { if (month===12){setMonth(1);setYear(y=>y+1);}else setMonth(m=>m+1); };

  return (
    <div className="fade-in space-y-4">
      {/* Month selector */}
      <div className="flex items-center justify-between px-1">
        <button onClick={prevMonth} className="p-2 btn-ghost rounded-lg text-lg">‹</button>
        <div className="text-center font-semibold text-slate-100">{getMonthName(month)} {year}</div>
        <button onClick={nextMonth} className="p-2 btn-ghost rounded-lg text-lg">›</button>
      </div>

      {/* Total budget */}
      <div>
        <div className="text-xs text-slate-500 uppercase tracking-widest px-1 mb-2">Total Monthly Budget</div>
        <div className="card">
          <BudgetRow label="All Categories" icon="💰" catKey="total" spent={totalSpent} />
        </div>
      </div>

      {/* Per-category budgets */}
      <div>
        <div className="text-xs text-slate-500 uppercase tracking-widest px-1 mb-2">By Category</div>
        <div className="card divide-y divide-[#1c1f2e]">
          {CATEGORIES.map(cat => (
            <BudgetRow
              key={cat.id}
              label={cat.label}
              icon={cat.icon}
              catKey={cat.id}
              spent={catSpend[cat.id] || 0}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
