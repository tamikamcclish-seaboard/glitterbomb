import { useEffect } from 'react';
import type { ComponentType } from 'react';
import { useAuthStore } from './store/authStore';
import { useUiStore } from './store/uiStore';
import { SetupPage } from './pages/SetupPage';
import { AppHeader } from './components/AppHeader';
import { DemoModeBanner } from './components/DemoModeBanner';
import { ErrorBanner } from './components/ErrorBanner';
import { OverviewPage } from './pages/OverviewPage';
import { ByKeyPage } from './pages/ByKeyPage';
import { GroupsPage } from './pages/GroupsPage';
import { KeyManagementPage } from './pages/KeyManagementPage';

type TabId = 'overview' | 'by-key' | 'groups' | 'key-management';

const PAGE_MAP: Record<TabId, ComponentType> = {
  'overview': OverviewPage,
  'by-key': ByKeyPage,
  'groups': GroupsPage,
  'key-management': KeyManagementPage,
};

export default function App() {
  const { isValid, isDemo, error: authError, loadFromKeyring, clearError } = useAuthStore();
  const { activeTab } = useUiStore();

  // On mount: try to load key from keyring
  useEffect(() => {
    loadFromKeyring();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!isValid && !isDemo) {
    return (
      <div className="min-h-screen bg-page-bg">
        {authError && <ErrorBanner message={authError} onDismiss={clearError} />}
        <SetupPage />
      </div>
    );
  }

  const ActivePage = PAGE_MAP[activeTab];

  return (
    <div className="min-h-screen bg-page-bg font-['Lato',sans-serif] max-w-screen-2xl mx-auto">
      <AppHeader />
      {isDemo && <DemoModeBanner />}
      {authError && <ErrorBanner message={authError} onDismiss={clearError} />}
      <main className="p-6">
        <ActivePage />
      </main>
    </div>
  );
}


