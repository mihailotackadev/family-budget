'use client';
import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import BottomNav from '../components/BottomNav';
import Dashboard from '../components/Dashboard';
import AddExpense from '../components/AddExpense';
import GroceryList from '../components/GroceryList';
import BudgetView from '../components/BudgetView';
import MembersSettings from '../components/MembersSettings';

export default function App() {
  const [tab, setTab] = useState('dashboard');
  const [members, setMembers] = useState([]);
  const [currency, setCurrency] = useState('RSD');
  const [loading, setLoading] = useState(true);
  const [onboarding, setOnboarding] = useState(false);
  const [names, setNames] = useState(['', '', '', '']);

  useEffect(() => { loadApp(); }, []);

  async function loadApp() {
    const [{ data: mem }, { data: settings }] = await Promise.all([
      supabase.from('members').select('*').order('created_at'),
      supabase.from('app_settings').select('*'),
    ]);
    setMembers(mem || []);
    const cur = settings?.find(s => s.key === 'currency')?.value;
    if (cur) setCurrency(cur);
    if (!mem || mem.length === 0) setOnboarding(true);
    setLoading(false);
  }

  async function finishOnboarding() {
    const valid = names.filter(n => n.trim());
    if (valid.length === 0) return;
    const COLORS = ['#6366f1','#f472b6','#4ade80','#f59e0b'];
    const EMOJIS = ['👤','👩','👨','🧑'];
    await supabase.from('members').insert(
      valid.map((name, i) => ({ name: name.trim(), color: COLORS[i % COLORS.length], emoji: EMOJIS[i % EMOJIS.length] }))
    );
    setOnboarding(false);
    loadApp();
  }

  if (loading) {
    return (
      <div className="min-h-dvh flex items-center justify-center">
        <div className="text-center text-slate-600">
          <div className="text-4xl mb-3">💰</div>
          <div className="text-sm">Loading...</div>
        </div>
      </div>
    );
  }

  if (onboarding) {
    return (
      <div className="min-h-dvh flex items-center justify-center p-6">
        <div className="w-full max-w-sm slide-up space-y-6">
          <div className="text-center">
            <div className="text-5xl mb-3">👨‍👩‍👧‍👦</div>
            <h1 className="text-2xl font-bold text-slate-100">Welcome!</h1>
            <p className="text-slate-500 text-sm mt-1">Enter your family members' names to get started.</p>
          </div>
          <div className="space-y-3">
            {names.map((n, i) => (
              <div key={i} className="flex items-center gap-3">
                <span className="text-slate-600 text-sm w-16">Member {i+1}</span>
                <input
                  className="input flex-1"
                  placeholder={i < 2 ? 'Required' : 'Optional'}
                  value={n}
                  onChange={e => setNames(prev => prev.map((v, idx) => idx === i ? e.target.value : v))}
                  onKeyDown={e => e.key === 'Enter' && finishOnboarding()}
                />
              </div>
            ))}
          </div>
          <button
            className="btn-primary"
            onClick={finishOnboarding}
            disabled={!names[0]?.trim()}
          >
            Get Started →
          </button>
        </div>
      </div>
    );
  }

  const VIEW_TITLES = {
    dashboard: '📊 Overview',
    add: '➕ Add Expense',
    grocery: '🛒 Grocery List',
    budget: '📈 Budget',
    settings: '⚙️ Members & Settings',
  };

  return (
    <div className="min-h-dvh flex flex-col max-w-md mx-auto">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-[#08090d]/90 backdrop-blur-sm border-b border-[#1c1f2e] px-4 py-3">
        <h1 className="text-base font-semibold text-slate-100">{VIEW_TITLES[tab]}</h1>
      </header>

      {/* Main content */}
      <main className="flex-1 overflow-y-auto px-4 pt-4 pb-28">
        {tab === 'dashboard' && <Dashboard members={members} currency={currency} />}
        {tab === 'add' && <AddExpense members={members} currency={currency} onAdded={() => setTab('dashboard')} />}
        {tab === 'grocery' && <GroceryList members={members} />}
        {tab === 'budget' && <BudgetView currency={currency} />}
        {tab === 'settings' && <MembersSettings members={members} currency={currency} onUpdate={loadApp} />}
      </main>

      <BottomNav active={tab} onChange={setTab} />
    </div>
  );
}
