import type { ClientPrincipal } from '../types';

let _cachedPrincipal: string | null = null;

/**
 * Cache the SWA client principal as a base64-encoded string
 * for forwarding to the cross-origin backend.
 */
export function cachePrincipal(principal: ClientPrincipal): void {
  _cachedPrincipal = btoa(JSON.stringify(principal));
}

/**
 * Get the cached principal header value, or null if not cached.
 */
export function getPrincipalHeader(): string | null {
  return _cachedPrincipal;
}
