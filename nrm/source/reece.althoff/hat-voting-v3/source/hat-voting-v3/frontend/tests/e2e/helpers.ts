const API = 'http://localhost:3001/api';
export const DEV_USER = { name: 'E2E User', userId: 'e2e-user-1' };

const devHeaders: Record<string, string> = {
  'X-Dev-User': JSON.stringify(DEV_USER),
  'X-Dev-Admin': 'true',
  'Content-Type': 'application/json',
};

export async function apiPost(path: string, body?: object): Promise<Response> {
  return fetch(API + path, {
    method: 'POST',
    headers: devHeaders,
    body: body ? JSON.stringify(body) : undefined,
  });
}

export async function apiGet(path: string): Promise<unknown> {
  return fetch(API + path, { headers: devHeaders }).then(r => r.json());
}

export async function wipeAll(): Promise<void> {
  await apiPost('/week/wipe');
}

export async function addParticipant(name: string): Promise<Response> {
  return apiPost('/participants', { name });
}

export async function drawAllApi(): Promise<Response> {
  return apiPost('/draw/all');
}

export async function openVotingApi(): Promise<Response> {
  return apiPost('/controls/voting/open');
}