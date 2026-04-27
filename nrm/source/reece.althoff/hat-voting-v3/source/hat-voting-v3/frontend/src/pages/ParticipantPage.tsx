import { Header } from '../components/Header';
import { CelebrationBanner } from '../components/CelebrationBanner';
import { PoolPanel } from '../components/participant/PoolPanel';
import { DrawnPanel } from '../components/participant/DrawnPanel';
import { VotingPanel } from '../components/participant/VotingPanel';
import { WinnersPanel } from '../components/participant/WinnersPanel';
import { useAppContext } from '../context/AppContext';

interface ParticipantPageProps {
  onAdminClick: () => void;
}

export function ParticipantPage({ onAdminClick }: ParticipantPageProps) {
  const { serverState } = useAppContext();

  return (
    <>
      <CelebrationBanner />
      <Header onAdminClick={onAdminClick} />
      <main style={{ maxWidth: 680, margin: '0 auto', padding: '1.25rem 1rem' }}>
        {!serverState ? (
          <p className="text-muted">Loading…</p>
        ) : (
          <>
            <WinnersPanel />
            <PoolPanel />
            <DrawnPanel />
            <VotingPanel />
          </>
        )}
      </main>
    </>
  );
}
