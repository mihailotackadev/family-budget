'use client';

const TABS = [
  { id: 'dashboard', icon: '📊', label: 'Overview' },
  { id: 'add',       icon: '➕', label: 'Add' },
  { id: 'grocery',   icon: '🛒', label: 'Grocery' },
  { id: 'budget',    icon: '📈', label: 'Budget' },
  { id: 'settings',  icon: '⚙️', label: 'Members' },
];

export default function BottomNav({ active, onChange }) {
  return (
    <nav className="fixed bottom-0 left-0 right-0 bottom-nav bg-[#0f1117] border-t border-[#1c1f2e] z-50">
      <div className="flex items-stretch max-w-md mx-auto">
        {TABS.map(tab => (
          <button
            key={tab.id}
            onClick={() => onChange(tab.id)}
            className="flex-1 flex flex-col items-center justify-center gap-0.5 py-3 transition-opacity"
            style={{ opacity: active === tab.id ? 1 : 0.4 }}
          >
            <span className="text-xl leading-none">{tab.icon}</span>
            <span
              className="text-[10px] font-medium"
              style={{ color: active === tab.id ? '#818cf8' : '#94a3b8' }}
            >
              {tab.label}
            </span>
            {active === tab.id && (
              <span
                className="absolute bottom-0 w-8 h-[2px] rounded-full"
                style={{ background: '#6366f1' }}
              />
            )}
          </button>
        ))}
      </div>
    </nav>
  );
}
