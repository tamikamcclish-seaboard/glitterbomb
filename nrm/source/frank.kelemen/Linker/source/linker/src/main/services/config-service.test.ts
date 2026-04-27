import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import path from 'node:path';
import os from 'node:os';

// Mock electron-store before importing ConfigService
vi.mock('electron-store', () => {
  class MockStore {
    private data = new Map<string, string>();
    constructor(opts?: { defaults?: Record<string, string> }) {
      if (opts?.defaults) {
        for (const [k, v] of Object.entries(opts.defaults)) {
          this.data.set(k, v);
        }
      }
    }
    get(key: string) { return this.data.get(key) ?? ''; }
    set(key: string, value: string) { this.data.set(key, value); }
  }
  return { default: MockStore };
});

import { ConfigService } from './config-service';

describe('ConfigService', () => {
  let originalEnv: NodeJS.ProcessEnv;

  beforeEach(() => {
    originalEnv = { ...process.env };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it('should return OneDrive path when OneDrive env var is set', () => {
    process.env.OneDrive = 'C:\\Users\\test\\OneDrive';
    process.env.OneDriveCommercial = '';
    process.env.OneDriveConsumer = '';
    const service = new ConfigService();
    const dataPath = service.getDataFilePath();
    expect(dataPath).toContain('OneDrive');
    expect(dataPath).toContain('Linker');
    expect(dataPath).toContain('linker-data.json');
  });

  it('should prefer OneDriveCommercial over OneDrive', () => {
    process.env.OneDriveCommercial = 'C:\\Users\\test\\OneDriveCommercial';
    process.env.OneDrive = 'C:\\Users\\test\\OneDrive';
    const service = new ConfigService();
    const dataPath = service.getDataFilePath();
    expect(dataPath).toContain('OneDriveCommercial');
  });

  it('should fall back to home directory when no OneDrive env vars', () => {
    process.env.OneDrive = '';
    process.env.OneDriveCommercial = '';
    process.env.OneDriveConsumer = '';
    const service = new ConfigService();
    const dataPath = service.getDataFilePath();
    expect(dataPath).toContain(os.homedir());
    expect(dataPath).toContain('Linker');
  });

  it('should return configured data file path after set', () => {
    const service = new ConfigService();
    const customPath = 'C:\\custom\\my-data.json';
    service.setDataFilePath(customPath);
    expect(service.getDataFilePath()).toBe(customPath);
  });
});
