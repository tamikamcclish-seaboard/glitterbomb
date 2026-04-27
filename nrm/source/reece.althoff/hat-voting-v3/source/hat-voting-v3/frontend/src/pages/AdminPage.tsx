import { useState } from 'react';
import { useAppContext } from '../context/AppContext';
import { adminLogout } from '../api';
import { DrawTab } from '../components/admin/DrawTab';
import { VotingTab } from '../components/admin/VotingTab';
import { CategoriesTab } from '../components/admin/CategoriesTab';
import { ParticipantsTab } from '../components/admin/ParticipantsTab';
import { WinnersTab } from '../components/admin/WinnersTab';
import { HistoryTab } from '../components/admin/HistoryTab';
import { WeekManagementTab } from '../components/admin/WeekManagementTab';
import { SuperUsersTab } from '../components/admin/SuperUsersTab';
import type { TallyPayload } from '../types';

type AdminTab = 'draw' | 'voting' | 'categories' | 'participants' | 'winners' | 'history' | 'week' | 'super-users';

const TABS: { id: AdminTab; label: string }[] = [
  { id: 'draw',         label: 'Draw' },
  { id: 'voting',       label: 'Voting' },
  { id: 'categories',   label: 'Categories' },
  { id: 'participants', label: 'Participants' },
  { id: 'winners',      label: 'Winners' },
  { id: 'history',      label: 'History' },
  { id: 'week',         label: 'Week' },
  { id: 'super-users',  label: 'Super Users' },
];

interface AdminPageProps {
  tally: TallyPayload | null;
  onLogout: () => void;
}

export function AdminPage({ tally, onLogout }: AdminPageProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('draw');
  const { serverState, currentUser, dispatch } = useAppContext();
  const week = serverState?.settings.current_week ?? '—';

  const handleLogout = async () => {
    await adminLogout().catch(() => {});
    dispatch({ type: 'SET_ADMIN', payload: false });
    dispatch({ type: 'SET_VIEW', payload: 'participant' });
    onLogout();
  };

  return (
    <>
      <header style={{
        background: 'var(--color-header-bg)',
        borderBottom: '1px solid var(--color-stroke)',
        padding: '0.75rem 1.25rem',
        display: 'flex',
        alignItems: 'center',
        gap: '1rem',
        flexWrap: 'wrap',
      }}>
        <div style={{ fontWeight: 700, fontSize: '1.1rem', color: 'var(--color-primary)', flex: 1 }}>
          🎩 HAT Voting — Admin
          <span style={{
            marginLeft: '0.5rem',
            background: 'var(--color-accent)',
            color: '#fff',
            borderRadius: '999px',
            padding: '0.1rem 0.6rem',
            fontSize: '0.75rem',
            fontWeight: 600,
          }}>
            Week {week}
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', fontSize: '0.85rem' }}>
          {currentUser && <span>{currentUser.userDetails}</span>}
          <button className="btn btn-ghost" style={{ fontSize: '0.8rem', padding: '0.3rem 0.75rem' }} onClick={handleLogout}>
            Exit Admin
          </button>
        </div>
      </header>

      <div className="tab-bar" style={{ padding: '0 1.25rem' }}>
        {TABS.map(t => (
          <button
            key={t.id}
            className={`tab-bar-btn${activeTab === t.id ? ' active' : ''}`}
            onClick={() => setActiveTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <main style={{ maxWidth: 860, margin: '0 auto', padding: '1.25rem 1rem' }}>
        {activeTab === 'draw'         && <DrawTab />}
        {activeTab === 'voting'       && <VotingTab tally={tally} />}
        {activeTab === 'categories'   && <CategoriesTab />}
        {activeTab === 'participants' && <ParticipantsTab />}
        {activeTab === 'winners'      && <WinnersTab />}
        {activeTab === 'history'      && <HistoryTab />}
        {activeTab === 'week'         && <WeekManagementTab />}
        {activeTab === 'super-users'  && <SuperUsersTab />}
      </main>
    </>
  );
}
