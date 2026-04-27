import { ApiKeySetupCard } from '../components/ApiKeySetupCard';

export function SetupPage() {
  return (
    <div className="min-h-screen bg-page-bg flex items-center justify-center p-6">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full mb-4"
               style={{ background: 'linear-gradient(135deg, #02519B, #0366c3)' }}>
            <span className="material-icons text-white text-3xl">insights</span>
          </div>
          <h1 className="text-2xl font-bold text-heading">Claude API Spend</h1>
          <p className="text-body-text/60 mt-1 text-sm">Seaboard Foods — Internal Dashboard</p>
        </div>
        <ApiKeySetupCard />
      </div>
    </div>
  );
}
