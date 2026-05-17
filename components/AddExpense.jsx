'use client';
import { useState } from 'react';
import { supabase } from '../lib/supabase';
import { CATEGORIES } from '../lib/utils';
import ReceiptScanner from './ReceiptScanner';

export default function AddExpense({ members, currency, onAdded }) {
  const [scanning, setScanning] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    description: '',
    amount: '',
    paid_by: members[0]?.id || '',
    category: 'food',
    type: 'shared',
    personal_member: members[0]?.id || '',
    date: new Date().toISOString().split('T')[0],
    notes: '',
  });
  const [success, setSuccess] = useState(false);

  function set(key, val) { setForm(f => ({ ...f, [key]: val })); }

  async function saveExpense(desc, amount, category) {
    const payload = {
      description: desc,
      amount: parseFloat(amount),
      paid_by: form.paid_by,
      category,
      type: form.type,
      personal_member: form.type === 'personal' ? form.personal_member : null,
      date: form.date,
      notes: form.notes || null,
    };
    const { data: exp, error } = await supabase.from('expenses').insert(payload).select().single();
    if (error) throw error;

    // Create equal splits for shared expenses
    if (form.type === 'shared' && members.length > 0) {
      const splitAmount = parseFloat(amount) / members.length;
      await supabase.from('expense_splits').insert(
        members.map(m => ({ expense_id: exp.id, member_id: m.id, amount: splitAmount }))
      );
    }
    return exp;
  }

  async function handleSubmit() {
    if (!form.description.trim() || !form.amount) return;
    setSaving(true);
    try {
      await saveExpense(form.description, form.amount, form.category);
      setForm(f => ({ ...f, description: '', amount: '', notes: '' }));
      setSuccess(true);
      setTimeout(() => setSuccess(false), 2000);
      onAdded?.();
    } catch (e) {
      console.error(e);
    } finally {
      setSaving(false);
    }
  }

  async function handleScannedItems(items) {
    setSaving(true);
    setScanning(false);
    try {
      for (const item of items) {
        await saveExpense(item.description, item.amount, item.category);
      }
      setSuccess(true);
      setTimeout(() => setSuccess(false), 2500);
      onAdded?.();
    } catch (e) {
      console.error(e);
    } finally {
      setSaving(false);
    }
  }

  if (scanning) {
    return (
      <div className="card p-4 fade-in">
        <ReceiptScanner onItemsScanned={handleScannedItems} onClose={() => setScanning(false)} />
      </div>
    );
  }

  return (
    <div className="fade-in space-y-4">
      {success && (
        <div className="card p-3 bg-green-900/30 border-green-700/40 text-center text-green-400 text-sm font-medium slide-up">
          ✅ Expense added!
        </div>
      )}

      {/* Receipt scanner CTA */}
      <button
        className="w-full card p-4 flex items-center gap-3 hover:border-indigo-500 transition-colors"
        onClick={() => setScanning(true)}
      >
        <span className="text-2xl">📷</span>
        <div className="text-left">
          <div className="text-sm font-medium text-slate-200">Scan Receipt</div>
          <div className="text-xs text-slate-500">AI reads items automatically — up to 3 photos</div>
        </div>
        <span className="ml-auto text-slate-500">›</span>
      </button>

      <div className="flex items-center gap-3">
        <div className="flex-1 h-px bg-[#1c1f2e]" />
        <span className="text-xs text-slate-600">or add manually</span>
        <div className="flex-1 h-px bg-[#1c1f2e]" />
      </div>

      {/* Manual form */}
      <div className="space-y-3">
        <input
          className="input"
          placeholder="Description (e.g. Groceries at Maxi)"
          value={form.description}
          onChange={e => set('description', e.target.value)}
        />

        <div className="flex gap-2">
          <input
            type="number"
            className="input"
            placeholder={`Amount (${currency})`}
            value={form.amount}
            onChange={e => set('amount', e.target.value)}
          />
          <input
            type="date"
            className="input"
            value={form.date}
            onChange={e => set('date', e.target.value)}
          />
        </div>

        {/* Category */}
        <div>
          <div className="text-xs text-slate-500 mb-2">Category</div>
          <div className="grid grid-cols-4 gap-2">
            {CATEGORIES.map(cat => (
              <button
                key={cat.id}
                onClick={() => set('category', cat.id)}
                className="flex flex-col items-center gap-1 p-2 rounded-xl border transition-all"
                style={{
                  borderColor: form.category === cat.id ? cat.color : '#1c1f2e',
                  background: form.category === cat.id ? cat.color + '20' : 'transparent',
                }}
              >
                <span className="text-lg">{cat.icon}</span>
                <span className="text-[9px] text-slate-400 text-center leading-tight">
                  {cat.label.split(' ')[0]}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* Who paid */}
        <div>
          <div className="text-xs text-slate-500 mb-2">Paid by</div>
          <div className="flex gap-2 flex-wrap">
            {members.map(m => (
              <button
                key={m.id}
                onClick={() => set('paid_by', m.id)}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl border text-sm transition-all"
                style={{
                  borderColor: form.paid_by === m.id ? m.color : '#1c1f2e',
                  background: form.paid_by === m.id ? m.color + '20' : 'transparent',
                  color: form.paid_by === m.id ? m.color : '#94a3b8',
                }}
              >
                <span>{m.emoji}</span>
                <span>{m.name}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Shared vs Personal */}
        <div>
          <div className="text-xs text-slate-500 mb-2">Type</div>
          <div className="flex gap-2">
            <button
              onClick={() => set('type', 'shared')}
              className="flex-1 py-2.5 rounded-xl border text-sm font-medium transition-all"
              style={{
                borderColor: form.type === 'shared' ? '#6366f1' : '#1c1f2e',
                background: form.type === 'shared' ? '#6366f120' : 'transparent',
                color: form.type === 'shared' ? '#818cf8' : '#94a3b8',
              }}
            >
              👥 Shared
            </button>
            <button
              onClick={() => set('type', 'personal')}
              className="flex-1 py-2.5 rounded-xl border text-sm font-medium transition-all"
              style={{
                borderColor: form.type === 'personal' ? '#6366f1' : '#1c1f2e',
                background: form.type === 'personal' ? '#6366f120' : 'transparent',
                color: form.type === 'personal' ? '#818cf8' : '#94a3b8',
              }}
            >
              👤 Personal
            </button>
          </div>
          {form.type === 'personal' && (
            <div className="mt-2">
              <div className="text-xs text-slate-500 mb-1.5">For whom?</div>
              <div className="flex gap-2 flex-wrap">
                {members.map(m => (
                  <button
                    key={m.id}
                    onClick={() => set('personal_member', m.id)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-sm transition-all"
                    style={{
                      borderColor: form.personal_member === m.id ? m.color : '#1c1f2e',
                      background: form.personal_member === m.id ? m.color + '20' : 'transparent',
                      color: form.personal_member === m.id ? m.color : '#94a3b8',
                    }}
                  >
                    {m.emoji} {m.name}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <textarea
          className="input resize-none"
          placeholder="Notes (optional)"
          rows={2}
          value={form.notes}
          onChange={e => set('notes', e.target.value)}
        />

        <button
          className="btn-primary"
          onClick={handleSubmit}
          disabled={!form.description.trim() || !form.amount || saving}
        >
          {saving ? 'Saving...' : 'Add Expense'}
        </button>
      </div>
    </div>
  );
}
