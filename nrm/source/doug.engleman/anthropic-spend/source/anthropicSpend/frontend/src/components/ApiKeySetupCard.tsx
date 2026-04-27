import { useState } from 'react';
import { useAuthStore } from '../store/authStore';
import { ApiKeyInput } from './ApiKeyInput';
import { ValidationStatusBadge } from './ValidationStatusBadge';

export function ApiKeySetupCard() {
  const [keyValue, setKeyValue] = useState('');
  const [rememberOnDevice, setRememberOnDevice] = useState(true);
  const { validate, enterDemoMode, isLoading, error, clearError } = useAuthStore();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError();
    await validate(keyValue, rememberOnDevice);
  };

  return (
    <div className="bg-white rounded-xl shadow-lg border border-stroke p-8">
      <h2 className="text-lg font-semibold text-heading mb-1">Connect to Anthropic</h2>
      <p className="text-sm text-body-text/60 mb-6">Enter your Admin API key to load spend data.</p>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-body-text mb-1">Admin API Key</label>
          <ApiKeyInput value={keyValue} onChange={setKeyValue} disabled={isLoading} />
        </div>

        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={rememberOnDevice}
            onChange={e => setRememberOnDevice(e.target.checked)}
            className="w-4 h-4 text-primary rounded border-stroke"
          />
          <span className="text-sm text-body-text">Remember this key on this machine (Windows Credential Manager)</span>
        </label>

        {error && <ValidationStatusBadge type="error" message={error} />}

        <button
          type="submit"
          disabled={isLoading || !keyValue.trim()}
          className="w-full py-2.5 px-4 rounded-lg text-white font-medium transition-all disabled:opacity-50"
          style={{ background: 'linear-gradient(135deg, #02519B, #0366c3)' }}
        >
          {isLoading ? (
            <span className="flex items-center justify-center gap-2">
              <span className="material-icons text-sm animate-spin">refresh</span>
              Validating…
            </span>
          ) : 'Validate & Connect'}
        </button>
      </form>

      <div className="relative my-6">
        <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-stroke" /></div>
        <div className="relative flex justify-center text-sm"><span className="bg-white px-3 text-body-text/40">or</span></div>
      </div>

      <button
        onClick={enterDemoMode}
        className="w-full py-2.5 px-4 rounded-lg border border-stroke text-body-text/70 hover:border-primary hover:text-primary font-medium transition-colors"
      >
        <span className="flex items-center justify-center gap-2">
          <span className="material-icons text-sm">science</span>
          Use Demo Mode
        </span>
      </button>
      <p className="text-xs text-body-text/40 text-center mt-2">Loads synthetic data — no API key required</p>
    </div>
  );
}
