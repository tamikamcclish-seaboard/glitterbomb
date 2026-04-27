import type { Configuration, PopupRequest } from '@azure/msal-browser';

// TODO: Replace CLIENT_ID and TENANT_ID with your Entra ID app registration values
// App registration should be created with:
//   - Platform: Single Page Application
//   - Redirect URI: http://localhost:5173 (dev) + https://{swa-hostname}.azurestaticapps.net (prod)
//   - API permission: access_as_user scope on the Dashboard API app registration

const CLIENT_ID = import.meta.env.VITE_ENTRA_CLIENT_ID ?? 'TODO_REPLACE_CLIENT_ID';
const TENANT_ID = import.meta.env.VITE_ENTRA_TENANT_ID ?? 'TODO_REPLACE_TENANT_ID';
const API_SCOPE = import.meta.env.VITE_API_SCOPE ?? 'api://TODO_REPLACE_API_CLIENT_ID/access_as_user';

export const msalConfig: Configuration = {
  auth: {
    clientId: CLIENT_ID,
    authority: `https://login.microsoftonline.com/${TENANT_ID}`,
    redirectUri: window.location.origin,
    postLogoutRedirectUri: window.location.origin,
  },
  cache: {
    cacheLocation: 'sessionStorage',
    storeAuthStateInCookie: false,
  },
};

export const loginRequest: PopupRequest = {
  scopes: [API_SCOPE],
};

/** Base URL for the Dashboard API Azure Functions */
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:7071/api';
