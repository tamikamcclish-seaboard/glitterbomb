import { useUiStore } from '../store/uiStore';

type TabId = 'overview' | 'by-key' | 'groups' | 'key-management';
const TABS: { id: TabId; label: string; icon: string }[] = [
  { id: 'overview', label: 'Overview', icon: 'dashboard' },
  { id: 'by-key', label: 'By Key', icon: 'vpn_key' },
  { id: 'groups', label: 'Groups', icon: 'folder' },
  { id: 'key-management', label: 'Key Management', icon: 'settings' },
];

export function TabNav() {
  const { activeTab, setActiveTab } = useUiStore();
  return (
    <nav role="tablist" className="flex border-b border-stroke bg-white px-6">
      {TABS.map(t => (
        <button
          key={t.id}
          role="tab"
          aria-selected={activeTab === t.id}
          onClick={() => setActiveTab(t.id)}
          className={`flex items-center gap-1.5 px-4 py-3 text-sm font-medium transition-colors border-b-2 -mb-px
            ${activeTab === t.id
              ? 'border-accent text-accent'
              : 'border-transparent text-body-text/60 hover:text-primary'}`}
        >
          <span className="material-icons text-sm">{t.icon}</span>
          {t.label}
        </button>
      ))}
    </nav>
  );
}
