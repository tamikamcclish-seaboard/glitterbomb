/**
 * @module allowed-users-service
 * Business logic for managing the allowed users list.
 */
import { AllowedUsersRepository, AllowedUser } from './allowed-users.repository.js';

export class AllowedUsersService {
  constructor(private repo: AllowedUsersRepository) {}

  async getAll(): Promise<AllowedUser[]> {
    return this.repo.getAll();
  }

  async add(email: string, name: string, isAdmin: boolean = true): Promise<AllowedUser> {
    const id = await this.repo.add(email, name, isAdmin);
    return {
      id,
      email: email.toLowerCase(),
      name,
      is_admin: isAdmin ? 1 : 0,
      created_at: new Date().toISOString(),
    };
  }

  async updateAdmin(id: number, isAdmin: boolean): Promise<void> {
    await this.repo.updateAdmin(id, isAdmin);
  }

  async delete(id: number): Promise<void> {
    await this.repo.delete(id);
  }
}
