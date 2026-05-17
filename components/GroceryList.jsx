'use client';
import { useState, useEffect, useRef } from 'react';
import { supabase } from '../lib/supabase';

export default function GroceryList({ members }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newName, setNewName] = useState('');
  const [newQty, setNewQty] = useState('');
  const [addedBy, setAddedBy] = useState(members[0]?.name || '');
  const [adding, setAdding] = useState(false);
  const inputRef = useRef();

  useEffect(() => {
    loadItems();

    // Realtime subscription — live sync across all devices
    const channel = supabase.channel('grocery_realtime')
      .on('postgres_changes', {
        event: 'INSERT', schema: 'public', table: 'grocery_items'
      }, payload => {
        setItems(prev => {
          if (prev.find(i => i.id === payload.new.id)) return prev;
          return [...prev, payload.new].sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
        });
      })
      .on('postgres_changes', {
        event: 'UPDATE', schema: 'public', table: 'grocery_items'
      }, payload => {
        setItems(prev => prev.map(i => i.id === payload.new.id ? payload.new : i));
      })
      .on('postgres_changes', {
        event: 'DELETE', schema: 'public', table: 'grocery_items'
      }, payload => {
        setItems(prev => prev.filter(i => i.id !== payload.old.id));
      })
      .subscribe();

    return () => supabase.removeChannel(channel);
  }, []);

  async function loadItems() {
    const { data } = await supabase
      .from('grocery_items')
      .select('*')
      .order('created_at', { ascending: true });
    setItems(data || []);
    setLoading(false);
  }

  async function addItem() {
    if (!newName.trim()) return;
    setAdding(true);
    await supabase.from('grocery_items').insert({
      name: newName.trim(),
      quantity: newQty.trim() || null,
      added_by: addedBy || null,
    });
    setNewName('');
    setNewQty('');
    setAdding(false);
    inputRef.current?.focus();
  }

  async function toggleItem(item) {
    const checked = !item.is_checked;
    await supabase.from('grocery_items').update({
      is_checked: checked,
      checked_by: checked ? (addedBy || null) : null,
      checked_at: checked ? new Date().toISOString() : null,
    }).eq('id', item.id);
  }

  async function deleteItem(id) {
    await supabase.from('grocery_items').delete().eq('id', id);
  }

  async function clearChecked() {
    await supabase.from('grocery_items').delete().eq('is_checked', true);
  }

  const unchecked = items.filter(i => !i.is_checked);
  const checked = items.filter(i => i.is_checked);

  return (
    <div className="fade-in space-y-4">
      {/* Add item form */}
      <div className="card p-4 space-y-3">
        <div className="flex gap-2">
          <input
            ref={inputRef}
            className="input flex-1"
            placeholder="Add item..."
            value={newName}
            onChange={e => setNewName(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && addItem()}
          />
          <input
            className="input w-20"
            placeholder="Qty"
            value={newQty}
            onChange={e => setNewQty(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && addItem()}
          />
        </div>
        <div className="flex gap-2 items-center">
          <span className="text-xs text-slate-500 whitespace-nowrap">Added by:</span>
          <div className="flex gap-1.5 flex-wrap">
            {members.map(m => (
              <button
                key={m.id}
                onClick={() => setAddedBy(m.name)}
                className="px-2.5 py-1 rounded-lg text-xs border transition-all"
                style={{
                  borderColor: addedBy === m.name ? m.color : '#1c1f2e',
                  background: addedBy === m.name ? m.color + '20' : 'transparent',
                  color: addedBy === m.name ? m.color : '#64748b',
                }}
              >
                {m.emoji} {m.name}
              </button>
            ))}
          </div>
        </div>
        <button className="btn-primary" onClick={addItem} disabled={!newName.trim() || adding}>
          {adding ? 'Adding...' : '+ Add to List'}
        </button>
      </div>

      {/* Live indicator */}
      <div className="flex items-center gap-2 px-1">
        <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
        <span className="text-xs text-slate-500">Live sync — changes appear on all devices instantly</span>
      </div>

      {/* Unchecked items */}
      {unchecked.length > 0 && (
        <div className="card divide-y divide-[#1c1f2e]">
          {unchecked.map(item => (
            <GroceryItem key={item.id} item={item} onToggle={toggleItem} onDelete={deleteItem} />
          ))}
        </div>
      )}

      {/* Empty state */}
      {unchecked.length === 0 && !loading && checked.length === 0 && (
        <div className="card p-8 text-center text-slate-600">
          <div className="text-3xl mb-2">🛒</div>
          <div>List is empty</div>
          <div className="text-sm mt-1">Add items above</div>
        </div>
      )}

      {unchecked.length === 0 && checked.length === 0 && !loading && null}

      {unchecked.length === 0 && checked.length > 0 && (
        <div className="card p-6 text-center">
          <div className="text-2xl mb-1">✅</div>
          <div className="text-slate-400 text-sm">All done! Great shopping.</div>
        </div>
      )}

      {/* Checked items */}
      {checked.length > 0 && (
        <div>
          <div className="flex items-center justify-between px-1 mb-2">
            <div className="text-xs text-slate-500 uppercase tracking-widest">
              Bought ({checked.length})
            </div>
            <button onClick={clearChecked} className="text-xs text-red-400 hover:text-red-300">
              Clear all
            </button>
          </div>
          <div className="card divide-y divide-[#1c1f2e] opacity-60">
            {checked.map(item => (
              <GroceryItem key={item.id} item={item} onToggle={toggleItem} onDelete={deleteItem} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function GroceryItem({ item, onToggle, onDelete }) {
  return (
    <div className="flex items-center gap-3 p-3">
      <button
        onClick={() => onToggle(item)}
        className="w-6 h-6 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-all"
        style={{
          borderColor: item.is_checked ? '#22c55e' : '#3f4560',
          background: item.is_checked ? '#22c55e20' : 'transparent',
        }}
      >
        {item.is_checked && <span className="text-green-400 text-xs">✓</span>}
      </button>
      <div className="flex-1 min-w-0">
        <span
          className="text-sm text-slate-200"
          style={{ textDecoration: item.is_checked ? 'line-through' : 'none', color: item.is_checked ? '#475569' : '#e2e8f0' }}
        >
          {item.name}
          {item.quantity && <span className="text-slate-500 ml-1.5 text-xs">× {item.quantity}</span>}
        </span>
        {(item.added_by || item.checked_by) && (
          <div className="text-xs text-slate-600 mt-0.5">
            {item.checked_by ? `✓ ${item.checked_by}` : `+ ${item.added_by}`}
          </div>
        )}
      </div>
      <button
        onClick={() => onDelete(item.id)}
        className="text-slate-700 hover:text-red-400 px-1 text-sm transition-colors"
      >
        ✕
      </button>
    </div>
  );
}
