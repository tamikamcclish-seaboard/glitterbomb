import fs from 'node:fs/promises';
import path from 'node:path';
import { watch, type FSWatcher } from 'node:fs';
import type { LinkerData } from '../../shared/types';
import { createSeedData } from '../data/seed-data';

export class DataService {
  private filePath: string;
  private watcher: FSWatcher | null = null;
  private onExternalChange: (() => void) | null = null;
  private saveInProgress = false;

  constructor(filePath: string) {
    this.filePath = filePath;
  }

  async load(): Promise<LinkerData> {
    try {
      const raw = await fs.readFile(this.filePath, 'utf-8');
      return JSON.parse(raw) as LinkerData;
    } catch (err: unknown) {
      if ((err as NodeJS.ErrnoException).code === 'ENOENT') {
        const seed = createSeedData();
        await this.save(seed);
        return seed;
      }
      throw err;
    }
  }

  async save(data: LinkerData): Promise<void> {
    this.saveInProgress = true;
    try {
      const dir = path.dirname(this.filePath);
      await fs.mkdir(dir, { recursive: true });

      const tmpPath = this.filePath + '.tmp';
      data.lastModified = new Date().toISOString();
      await fs.writeFile(tmpPath, JSON.stringify(data, null, 2), 'utf-8');
      await fs.rename(tmpPath, this.filePath);
    } finally {
      // Small delay so the watcher ignores our own write
      setTimeout(() => {
        this.saveInProgress = false;
      }, 100);
    }
  }

  startWatching(onChange: () => void): void {
    this.onExternalChange = onChange;
    try {
      this.watcher = watch(this.filePath, (eventType) => {
        if (eventType === 'change' && !this.saveInProgress) {
          this.onExternalChange?.();
        }
      });
      this.watcher.on('error', () => {
        // Silently ignore watch errors — file may not exist yet
      });
    } catch {
      // File doesn't exist yet, watcher will be started after first save
    }
  }

  stopWatching(): void {
    this.watcher?.close();
    this.watcher = null;
    this.onExternalChange = null;
  }

  getFilePath(): string {
    return this.filePath;
  }

  setFilePath(newPath: string): void {
    const wasWatching = this.watcher !== null;
    this.stopWatching();
    this.filePath = newPath;
    if (wasWatching && this.onExternalChange) {
      this.startWatching(this.onExternalChange);
    }
  }
}
