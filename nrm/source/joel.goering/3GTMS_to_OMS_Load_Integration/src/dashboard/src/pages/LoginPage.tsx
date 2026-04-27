import { useMsal } from '@azure/msal-react';
import { loginRequest } from '../auth/msalConfig';
import { Truck } from 'lucide-react';

export function LoginPage() {
  const { instance } = useMsal();

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-gray-100 flex items-center justify-center">
      <div className="bg-white rounded-2xl shadow-lg p-10 max-w-sm w-full text-center">
        <div className="inline-flex p-3 bg-blue-600 rounded-xl mb-5">
          <Truck className="w-8 h-8 text-white" />
        </div>
        <h1 className="text-xl font-bold text-gray-900">3GTMS → OMS Monitor</h1>
        <p className="text-sm text-gray-500 mt-2 mb-8">
          Sign in with your Seaboard Foods account to view integration status and look up loads.
        </p>
        <button
          onClick={() => instance.loginPopup(loginRequest)}
          className="w-full py-3 px-4 bg-blue-600 text-white text-sm font-semibold rounded-xl hover:bg-blue-700 transition-colors"
        >
          Sign in with Microsoft
        </button>
        <p className="text-xs text-gray-400 mt-4">
          You must be on the corporate network or VPN to sign in.
        </p>
      </div>
    </div>
  );
}
