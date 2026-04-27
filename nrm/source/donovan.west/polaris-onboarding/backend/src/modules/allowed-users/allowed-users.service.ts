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

  async add(email: string, name: string): Promise<AllowedUser> {
    const id = await this.repo.add(email, name);
    return {
      id,
      email: email.toLowerCase(),
      name,
      created_at: new Date().toISOString(),
    };
  }

  async delete(id: number): Promise<void> {
    await this.repo.delete(id);
  }
}
