'use client';
import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { formatCurrency, getCategoryById, getMonthName, currentYearMonth } from '../lib/utils';

export default function Dashboard({ members, currency }) {
  const [expenses, setExpenses] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [splits, setSplits] = useState([]);
  const [loading, setLoading] = useState(true);
  const now = currentYearMonth();
  const [year, setYear] = useState(now.year);
  const [month, setMonth] = useState(now.month);

  useEffect(() => {
    load();
    // Realtime subscription
    const ch = supabase.channel('dashboard')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'expenses' }, load)
      .subscribe();
    return () => supabase.removeChannel(ch);
  }, [year, month]);

  async function load() {
    setLoading(true);
    const start = `${year}-${String(month).padStart(2,'0')}-01`;
    const end = `${year}-${String(month).padStart(2,'0')}-31`;

    const [{ data: exp }, { data: bud }, { data: spl }] = await Promise.all([
      supabase.from('expenses').select('*').gte('date', start).lte('date', end).order('date', { ascending: false }),
      supabase.from('monthly_budgets').select('*').eq('year', year).eq('month', month),
      supabase.from('expense_splits').select('*'),
    ]);
    setExpenses(exp || []);
    setBudgets(bud || []);
    setSplits(spl || []);
    setLoading(false);
  }

  const totalSpent = expenses.reduce((s, e) => s + parseFloat(e.amount), 0);
  const totalBudget = budgets.find(b => b.category === null)?.amount;

  // Per-member: how much each person owes (from splits + personal)
  const memberSpend = {};
  members.forEach(m => memberSpend[m.id] = 0);

  expenses.forEach(exp => {
    if (exp.type === 'personal') {
      const mid = exp.personal_member || exp.paid_by;
      if (mid && memberSpend[mid] !== undefined) memberSpend[mid] += parseFloat(exp.amount);
    } else {
      // shared — use splits
      splits.filter(s => expenses.find(e => e.id === s.expense_id)).forEach(s => {
        if (memberSpend[s.member_id] !== undefined) memberSpend[s.member_id] += parseFloat(s.amount);
      });
    }
  });

  // Per-category
  const catSpend = {};
  expenses.forEach(e => {
    catSpend[e.category] = (catSpend[e.category] || 0) + parseFloat(e.amount);
  });
  const catEntries = Object.entries(catSpend).sort((a,b) => b[1]-a[1]);

  const budgetPct = totalBudget ? Math.min((totalSpent / totalBudget) * 100, 100) : null;
  const budgetColor = !budgetPct ? '#6366f1' : budgetPct > 90 ? '#ef4444' : budgetPct > 70 ? '#f59e0b' : '#22c55e';

  const prevMonth = () => { if (month === 1) { setMonth(12); setYear(y => y-1); } else setMonth(m => m-1); };
  const nextMonth = () => { if (month === 12) { setMonth(1); setYear(y => y+1); } else setMonth(m => m+1); };
  const isCurrentMonth = year === now.year && month === now.month;

  return (
    <div className="fade-in space-y-4">
      {/* Month selector */}
      <div className="flex items-center justify-between px-1">
        <button onClick={prevMonth} className="p-2 rounded-lg btn-ghost text-lg">‹</button>
        <div className="text-center">
          <div className="font-semibold text-slate-100">{getMonthName(month)} {year}</div>
          {isCurrentMonth && <div className="text-xs text-indigo-400">This month</div>}
        </div>
        <button onClick={nextMonth} className="p-2 rounded-lg btn-ghost text-lg" disabled={isCurrentMonth}>›</button>
      </div>

      {/* Total spend card */}
      <div className="card p-5">
        <div className="text-xs text-slate-500 uppercase tracking-widest mb-1">Total Spent</div>
        <div className="text-3xl font-bold text-slate-100 mb-3">{formatCurrency(totalSpent, currency)}</div>
        {totalBudget && (
          <>
            <div className="progress-bar mb-1">
              <div className="progress-fill" style={{ width: `${budgetPct}%`, background: budgetColor }} />
            </div>
            <div className="flex justify-between text-xs text-slate-500">
              <span>Budget: {formatCurrency(totalBudget, currency)}</span>
              <span style={{ color: budgetColor }}>{Math.round(budgetPct)}%</span>
            </div>
          </>
        )}
        {!totalBudget && (
          <p className="text-xs text-slate-600">No budget set — go to Budget tab to set one</p>
        )}
      </div>

      {/* Per-member spending */}
      {members.length > 0 && (
        <div>
          <div className="text-xs text-slate-500 uppercase tracking-widest px-1 mb-2">Per Member</div>
          <div className="grid grid-cols-2 gap-3">
            {members.map(m => (
              <div key={m.id} className="card p-4">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-xl">{m.emoji}</span>
                  <span className="text-sm font-medium text-slate-300 truncate">{m.name}</span>
                </div>
                <div className="text-lg font-bold" style={{ color: m.color }}>
                  {formatCurrency(memberSpend[m.id] || 0, currency)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Category breakdown */}
      {catEntries.length > 0 && (
        <div>
          <div className="text-xs text-slate-500 uppercase tracking-widest px-1 mb-2">By Category</div>
          <div className="card divide-y divide-[#1c1f2e]">
            {catEntries.map(([catId, amount]) => {
              const cat = getCategoryById(catId);
              const pct = totalSpent > 0 ? (amount / totalSpent) * 100 : 0;
              return (
                <div key={catId} className="flex items-center gap-3 p-3">
                  <span className="text-xl">{cat.icon}</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between mb-1">
                      <span className="text-sm text-slate-300">{cat.label}</span>
                      <span className="text-sm font-medium text-slate-200">{formatCurrency(amount, currency)}</span>
                    </div>
                    <div className="progress-bar">
                      <div className="progress-fill" style={{ width: `${pct}%`, background: cat.color }} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Recent expenses */}
      {expenses.length > 0 && (
        <div>
          <div className="text-xs text-slate-500 uppercase tracking-widest px-1 mb-2">Recent Expenses</div>
          <div className="card divide-y divide-[#1c1f2e]">
            {expenses.slice(0, 10).map(exp => {
              const cat = getCategoryById(exp.category);
              const payer = members.find(m => m.id === exp.paid_by);
              return (
                <div key={exp.id} className="flex items-center gap-3 p-3">
                  <span className="text-lg">{cat.icon}</span>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm text-slate-200 truncate">{exp.description}</div>
                    <div className="text-xs text-slate-500">
                      {payer?.name} · {exp.type === 'shared' ? '👥 shared' : '👤 personal'} · {exp.date}
                    </div>
                  </div>
                  <div className="text-sm font-semibold text-slate-100 whitespace-nowrap">
                    {formatCurrency(exp.amount, currency)}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {expenses.length === 0 && !loading && (
        <div className="card p-8 text-center text-slate-600">
          <div className="text-3xl mb-2">💸</div>
          <div>No expenses this month</div>
          <div className="text-sm mt-1">Tap ➕ to add your first one</div>
        </div>
      )}
    </div>
  );
}
