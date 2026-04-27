/**
 * MSAL authentication service for Entra ID SSO
 */

import { PublicClientApplication, AccountInfo, SilentRequest } from '@azure/msal-browser';

const MSAL_CONFIG = {
  auth: {
    clientId: '00000000-0000-0000-0000-000000000000', // Replace with real app registration
    authority: 'https://login.microsoftonline.com/common',
    redirectUri: window.location.origin,
  },
  cache: {
    cacheLocation: 'sessionStorage' as const,
    storeAuthStateInCookie: false,
  },
};

const LOGIN_SCOPES = ['User.Read', 'openid', 'profile', 'email'];

class AuthService {
  private msalInstance: PublicClientApplication | null = null;
  private initialized = false;

  async initialize(): Promise<void> {
    if (this.initialized) return;
    try {
      this.msalInstance = new PublicClientApplication(MSAL_CONFIG);
      await this.msalInstance.initialize();
      this.initialized = true;
    } catch (error) {
      console.warn('MSAL initialization skipped (development mode):', error);
    }
  }

  async getToken(): Promise<string | null> {
    if (!this.msalInstance) {
      // Development mode: return mock token
      return 'dev-token-mock';
    }

    const account = this.getAccount();
    if (!account) {
      return null;
    }

    try {
      const request: SilentRequest = {
        scopes: LOGIN_SCOPES,
        account,
      };
      const response = await this.msalInstance.acquireTokenSilent(request);
      return response.accessToken;
    } catch {
      // Silent token acquisition failed, try interactive
      try {
        const response = await this.msalInstance.acquireTokenPopup({
          scopes: LOGIN_SCOPES,
        });
        return response.accessToken;
      } catch (popupError) {
        console.error('Authentication failed:', popupError);
        return null;
      }
    }
  }

  async login(): Promise<AccountInfo | null> {
    if (!this.msalInstance) {
      // Development mode: return mock account
      return {
        homeAccountId: 'dev-user',
        localAccountId: 'dev-user',
        environment: 'development',
        tenantId: 'dev-tenant',
        username: 'developer@seaboard.com',
        name: 'Dev User',
      } as AccountInfo;
    }

    try {
      const result = await this.msalInstance.loginPopup({
        scopes: LOGIN_SCOPES,
      });
      return result.account;
    } catch (error) {
      console.error('Login failed:', error);
      return null;
    }
  }

  async logout(): Promise<void> {
    if (!this.msalInstance) return;
    await this.msalInstance.logoutPopup();
  }

  getAccount(): AccountInfo | null {
    if (!this.msalInstance) {
      return {
        homeAccountId: 'dev-user',
        localAccountId: 'dev-user',
        environment: 'development',
        tenantId: 'dev-tenant',
        username: 'developer@seaboard.com',
        name: 'Dev User',
      } as AccountInfo;
    }

    const accounts = this.msalInstance.getAllAccounts();
    return accounts.length > 0 ? accounts[0] : null;
  }

  isAuthenticated(): boolean {
    return this.getAccount() !== null;
  }
}

export const authService = new AuthService();
