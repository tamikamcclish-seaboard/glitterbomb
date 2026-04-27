/**
 * Tests for the clause library CRUD service
 */

import { libraryService, LibraryClause, CreateClauseInput } from '../../services/libraryService';
import { ClauseCategory, RiskLevel } from '../../models/analysis';

describe('libraryService', () => {
  describe('getAll', () => {
    it('returns all seed clauses', async () => {
      const all = await libraryService.getAll();
      expect(all).toBeInstanceOf(Array);
      expect(all.length).toBeGreaterThanOrEqual(8);
    });

    it('filters by category', async () => {
      const liability = await libraryService.getAll(ClauseCategory.Liability);
      expect(liability.length).toBeGreaterThan(0);
      for (const clause of liability) {
        expect(clause.category).toBe(ClauseCategory.Liability);
      }
    });

    it('clause objects have all required fields', async () => {
      const all = await libraryService.getAll();
      for (const clause of all) {
        expect(clause.id).toBeTruthy();
        expect(clause.title).toBeTruthy();
        expect(clause.text).toBeTruthy();
        expect(clause.category).toBeTruthy();
        expect(clause.positionTier).toBeTruthy();
        expect(clause.summary).toBeTruthy();
        expect(clause.tags).toBeInstanceOf(Array);
        expect(clause.lastUpdated).toBeInstanceOf(Date);
        expect(typeof clause.usageCount).toBe('number');
      }
    });
  });

  describe('getById', () => {
    it('returns a clause by ID', async () => {
      const all = await libraryService.getAll();
      const first = all[0];
      const found = await libraryService.getById(first.id);
      expect(found).toBeDefined();
      expect(found!.id).toBe(first.id);
      expect(found!.title).toBe(first.title);
    });

    it('returns null for non-existent ID', async () => {
      const found = await libraryService.getById('nonexistent-id');
      expect(found).toBeNull();
    });
  });

  describe('search', () => {
    it('finds clauses by title keyword', async () => {
      const results = await libraryService.search('liability');
      expect(results.length).toBeGreaterThan(0);
    });

    it('finds clauses by tag', async () => {
      const results = await libraryService.search('cap');
      expect(results.length).toBeGreaterThan(0);
    });

    it('returns empty for non-matching query', async () => {
      const results = await libraryService.search('xyznonexistent123');
      expect(results.length).toBe(0);
    });

    it('search is case-insensitive', async () => {
      const upper = await libraryService.search('LIABILITY');
      const lower = await libraryService.search('liability');
      expect(upper.length).toBe(lower.length);
    });
  });

  describe('create', () => {
    it('creates a new clause and returns it', async () => {
      const input: CreateClauseInput = {
        category: ClauseCategory.Commercial,
        subcategory: 'payment-net30',
        positionTier: 'preferred',
        title: 'Net 30 Payment Terms',
        text: 'Company shall pay invoices within thirty (30) days of receipt.',
        summary: 'Standard net-30 payment terms',
        tags: ['payment', 'net-30'],
      };

      const created = await libraryService.create(input);
      expect(created.id).toBeTruthy();
      expect(created.title).toBe(input.title);
      expect(created.text).toBe(input.text);
      expect(created.category).toBe(input.category);
      expect(created.tags).toEqual(input.tags);
      expect(created.usageCount).toBe(0);

      // Verify it's retrievable
      const found = await libraryService.getById(created.id);
      expect(found).toBeDefined();
      expect(found!.title).toBe(input.title);
    });
  });

  describe('update', () => {
    it('updates an existing clause', async () => {
      const all = await libraryService.getAll();
      const target = all[0];

      const updated = await libraryService.update(target.id, {
        title: 'Updated Title',
        summary: 'Updated summary text',
      });

      expect(updated).toBeDefined();
      expect(updated!.title).toBe('Updated Title');
      expect(updated!.summary).toBe('Updated summary text');
      // Original fields should remain
      expect(updated!.text).toBe(target.text);
    });

    it('returns null for non-existent ID', async () => {
      const result = await libraryService.update('nonexistent', { title: 'test' });
      expect(result).toBeNull();
    });
  });

  describe('remove', () => {
    it('removes a clause and returns true', async () => {
      const input: CreateClauseInput = {
        category: ClauseCategory.Boilerplate,
        subcategory: 'test-delete',
        positionTier: 'fallback',
        title: 'Delete Me',
        text: 'This clause will be deleted.',
        summary: 'Test deletion',
        tags: ['test'],
      };

      const created = await libraryService.create(input);
      const removed = await libraryService.remove(created.id);
      expect(removed).toBe(true);

      const found = await libraryService.getById(created.id);
      expect(found).toBeNull();
    });

    it('returns false for non-existent ID', async () => {
      const result = await libraryService.remove('nonexistent');
      expect(result).toBe(false);
    });
  });
});
