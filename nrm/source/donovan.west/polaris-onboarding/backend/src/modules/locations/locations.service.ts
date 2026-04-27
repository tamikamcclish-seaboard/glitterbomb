/**
 * @module locations-service
 * Business logic for location management.
 */
import { LocationsRepository } from './locations.repository.js';
import { AppError } from '../../middleware/error.middleware.js';

export class LocationsService {
  constructor(private repo: LocationsRepository) {}

  async getAll() {
    return this.repo.findAll();
  }

  async create(name: string) {
    try {
      return await this.repo.create(name);
    } catch (err: any) {
      if (err.message?.includes('UNIQUE constraint failed') || err.message?.includes('Duplicate entry')) {
        throw new AppError(409, 'DUPLICATE_LOCATION', `Location "${name}" already exists`);
      }
      throw err;
    }
  }

  async delete(id: number) {
    const deleted = await this.repo.delete(id);
    if (!deleted) {
      throw new AppError(404, 'NOT_FOUND', 'Location not found');
    }
  }
}
