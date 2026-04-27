import { apiClient } from './apiClient';

export interface UserSearchResult {
  displayName: string;
  email: string;
  userPrincipalName: string;
}

export const userService = {
  search: (q: string): Promise<UserSearchResult[]> =>
    apiClient.get<UserSearchResult[]>(`/users/search?q=${encodeURIComponent(q)}`).then(r => r.data),
};
