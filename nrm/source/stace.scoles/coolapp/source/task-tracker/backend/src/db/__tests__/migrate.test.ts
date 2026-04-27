import { describe, it, expect, vi, beforeEach } from 'vitest';
import fs from 'fs';
import path from 'path';

// vi.hoisted ensures mockExecute is available when vi.mock factory runs (hoisted)
const mockExecute = vi.hoisted(() => vi.fn());

vi.mock('../connection', () => ({
  default: { execute: mockExecute },
}));

// Import after mocking
import { runMigrations } from '../migrate';

describe('runMigrations', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should read migration files from the migrations directory', async () => {
    // Arrange
    const existsSyncSpy = vi.spyOn(fs, 'existsSync').mockReturnValue(true);
    const readdirSyncSpy = vi.spyOn(fs, 'readdirSync').mockReturnValue(
      ['001_create_tasks.sql'] as unknown as ReturnType<typeof fs.readdirSync>,
    );
    const readFileSyncSpy = vi.spyOn(fs, 'readFileSync').mockReturnValue('CREATE TABLE tasks (...);');

    // Mock: CREATE TABLE for _migrations
    mockExecute.mockResolvedValueOnce([[], []]);
    // Mock: SELECT already-applied
    mockExecute.mockResolvedValueOnce([[], []]);
    // Mock: execute migration SQL
    mockExecute.mockResolvedValueOnce([[], []]);
    // Mock: INSERT into _migrations
    mockExecute.mockResolvedValueOnce([[], []]);

    // Act
    await runMigrations();

    // Assert
    expect(existsSyncSpy).toHaveBeenCalled();
    expect(readdirSyncSpy).toHaveBeenCalled();
    expect(readFileSyncSpy).toHaveBeenCalledWith(
      expect.stringContaining('001_create_tasks.sql'),
      'utf-8',
    );
  });

  it('should skip migrations that have already been applied', async () => {
    // Arrange
    vi.spyOn(fs, 'existsSync').mockReturnValue(true);
    vi.spyOn(fs, 'readdirSync').mockReturnValue(
      ['001_create_tasks.sql'] as unknown as ReturnType<typeof fs.readdirSync>,
    );
    const readFileSyncSpy = vi.spyOn(fs, 'readFileSync');

    // Mock: CREATE TABLE for _migrations
    mockExecute.mockResolvedValueOnce([[], []]);
    // Mock: SELECT already-applied — returns the migration as already applied
    mockExecute.mockResolvedValueOnce([[{ name: '001_create_tasks.sql' }], []]);

    // Act
    await runMigrations();

    // Assert — readFileSync should NOT have been called because migration was skipped
    expect(readFileSyncSpy).not.toHaveBeenCalled();
  });

  it('should handle missing migrations directory gracefully', async () => {
    // Arrange
    vi.spyOn(fs, 'existsSync').mockReturnValue(false);
    const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});

    // Mock: CREATE TABLE for _migrations
    mockExecute.mockResolvedValueOnce([[], []]);
    // Mock: SELECT already-applied
    mockExecute.mockResolvedValueOnce([[], []]);

    // Act
    await runMigrations();

    // Assert
    expect(consoleSpy).toHaveBeenCalledWith('No migrations directory found — skipping.');
  });
});
