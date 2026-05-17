'use client';
import { useState } from 'react';
import { supabase } from '../lib/supabase';
import { MEMBER_COLORS, MEMBER_EMOJIS } from '../lib/utils';

export default function MembersSettings({ members, currency, onUpdate }) {
  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState(MEMBER_COLORS[0]);
  const [newEmoji, setNewEmoji] = useState(MEMBER_EMOJIS[0]);
  const [editId, setEditId] = useState(null);
  const [editName, setEditName] = useState('');
  const [currencyVal, setCurrencyVal] = useState(currency);
  const [saving, setSaving] = useState(false);

  async function addMember() {
    if (!newName.trim() || members.length >= 6) return;
    setSaving(true);
    await supabase.from('members').insert({ name: newName.trim(), color: newColor, emoji: newEmoji });
    setNewName('');
    onUpdate?.();
    setSaving(false);
  }

  async function updateMember(id, name) {
    await supabase.from('members').update({ name }).eq('id', id);
    setEditId(null);
    onUpdate?.();
  }

  async function deleteMember(id) {
    if (!confirm('Remove this member? Their expenses stay but won\'t be assigned to anyone.')) return;
    await supabase.from('members').delete().eq('id', id);
    onUpdate?.();
  }

  async function saveCurrency() {
    await supabase.from('app_settings').upsert({ key: 'currency', value: currencyVal });
    onUpdate?.();
  }

  return (
    <div className="fade-in space-y-6">
      {/* Current members */}
      <div>
        <div className="text-xs text-slate-500 uppercase tracking-widest px-1 mb-2">Family Members</div>
        <div className="card divide-y divide-[#1c1f2e]">
          {members.map(m => (
            <div key={m.id} className="flex items-center gap-3 p-3">
              <div className="w-10 h-10 rounded-full flex items-center justify-center text-xl flex-shrink-0"
                style={{ background: m.color + '25', border: `2px solid ${m.color}40` }}>
                {m.emoji}
              </div>
              {editId === m.id ? (
                <div className="flex-1 flex gap-2">
                  <input
                    autoFocus
                    className="input flex-1 py-1.5 text-sm"
                    value={editName}
                    onChange={e => setEditName(e.target.value)}
                    onKeyDown={e => { if(e.key==='Enter') updateMember(m.id, editName); if(e.key==='Escape') setEditId(null); }}
                  />
                  <button className="text-indigo-400 text-sm" onClick={() => updateMember(m.id, editName)}>Save</button>
                  <button className="text-slate-600 text-sm" onClick={() => setEditId(null)}>✕</button>
                </div>
              ) : (
                <>
                  <div className="flex-1">
                    <div className="text-sm font-medium" style={{ color: m.color }}>{m.name}</div>
                  </div>
                  <button onClick={() => { setEditId(m.id); setEditName(m.name); }} className="text-slate-500 text-sm hover:text-slate-300 px-2">Edit</button>
                  <button onClick={() => deleteMember(m.id)} className="text-slate-700 hover:text-red-400 text-sm px-1">✕</button>
                </>
              )}
            </div>
          ))}
          {members.length === 0 && (
            <div className="p-6 text-center text-slate-600 text-sm">No members yet — add your family below</div>
          )}
        </div>
      </div>

      {/* Add member */}
      {members.length < 6 && (
        <div>
          <div className="text-xs text-slate-500 uppercase tracking-widest px-1 mb-2">Add Member</div>
          <div className="card p-4 space-y-3">
            <input
              className="input"
              placeholder="Name"
              value={newName}
              onChange={e => setNewName(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && addMember()}
            />
            <div>
              <div className="text-xs text-slate-500 mb-2">Pick emoji</div>
              <div className="flex gap-2 flex-wrap">
                {MEMBER_EMOJIS.map(e => (
                  <button
                    key={e}
                    onClick={() => setNewEmoji(e)}
                    className="w-9 h-9 rounded-xl text-xl border transition-all"
                    style={{ borderColor: newEmoji === e ? '#6366f1' : '#1c1f2e', background: newEmoji === e ? '#6366f120' : 'transparent' }}
                  >{e}</button>
                ))}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500 mb-2">Pick colour</div>
              <div className="flex gap-2 flex-wrap">
                {MEMBER_COLORS.map(c => (
                  <button
                    key={c}
                    onClick={() => setNewColor(c)}
                    className="w-8 h-8 rounded-full border-2 transition-all"
                    style={{ background: c, borderColor: newColor === c ? 'white' : 'transparent' }}
                  />
                ))}
              </div>
            </div>
            <button className="btn-primary" onClick={addMember} disabled={!newName.trim() || saving}>
              + Add Member
            </button>
          </div>
        </div>
      )}

      {/* Currency setting */}
      <div>
        <div className="text-xs text-slate-500 uppercase tracking-widest px-1 mb-2">Currency</div>
        <div className="card p-4 flex gap-2">
          <input
            className="input flex-1"
            value={currencyVal}
            onChange={e => setCurrencyVal(e.target.value.toUpperCase().slice(0, 5))}
            placeholder="e.g. RSD, EUR, USD"
          />
          <button className="btn-ghost" onClick={saveCurrency}>Save</button>
        </div>
      </div>

      {/* App info */}
      <div className="text-center text-xs text-slate-700 pb-4">
        Family Budget · Built with ❤️ · Data syncs in real time
      </div>
    </div>
  );
}
