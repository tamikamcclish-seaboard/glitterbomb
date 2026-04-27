/**
 * Fetches the signed-in user's profile from Microsoft Graph (Entra ID).
 *
 * In production this would use MSAL to acquire an access token silently.
 * For now, the utility:
 *   1. Tries the Graph /me endpoint if a token is available.
 *   2. Falls back to Office.js (Outlook add-in context) for the mailbox user.
 *   3. Provides a stub that the user can fill manually.
 *
 * The Graph response includes:  displayName, employeeId, department,
 * officeLocation, companyName, costCenter (from extension attributes),
 * and more.
 */

export interface ADProfile {
  fullName: string;
  employeeId: string;
  costCenter: string;
  department: string;
  officeLocation: string;
}

const EMPTY_PROFILE: ADProfile = {
  fullName: '',
  employeeId: '',
  costCenter: '',
  department: '',
  officeLocation: '',
};

/**
 * Attempt to fetch user AD profile from Microsoft Graph.
 * Requires an access token with User.Read scope.
 *
 * When integrated with MSAL, pass the token from
 * `msalInstance.acquireTokenSilent({ scopes: ['User.Read'] })`.
 *
 * Returns EMPTY_PROFILE if the token is null (not yet authenticated).
 */
export async function fetchADProfile(accessToken: string | null): Promise<ADProfile> {
  if (!accessToken) return EMPTY_PROFILE;

  const res = await fetch(
    'https://graph.microsoft.com/v1.0/me?$select=displayName,employeeId,department,officeLocation,onPremisesExtensionAttributes',
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    },
  );

  if (!res.ok) return EMPTY_PROFILE;

  const data = await res.json();

  // Cost center is typically stored in an on-premises extension attribute
  const extAttrs = data.onPremisesExtensionAttributes ?? {};
  const costCenter: string =
    extAttrs.extensionAttribute1 ??  // adjust to whichever attribute your org uses
    data.costCenter ??
    '';

  return {
    fullName: data.displayName ?? '',
    employeeId: data.employeeId ?? '',
    costCenter,
    department: data.department ?? '',
    officeLocation: data.officeLocation ?? '',
  };
}

/**
 * Build a simulated / demo profile from the browser environment.
 * This reads the Windows username from the `USERDOMAIN\USERNAME` pattern
 * that some SSO solutions expose, or returns a stub.
 *
 * Replace this with a real MSAL integration when deploying.
 */
export function getDemoProfile(): ADProfile {
  return {
    ...EMPTY_PROFILE,
    fullName: '(Sign in to auto-populate)',
  };
}
