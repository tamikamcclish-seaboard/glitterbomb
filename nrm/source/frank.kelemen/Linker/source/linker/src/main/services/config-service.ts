import path from 'node:path';
import os from 'node:os';
import Store from 'electron-store';

interface ConfigSchema {
  dataFilePath: string;
}

const CONFIG_DEFAULTS: ConfigSchema = {
  dataFilePath: '',
};

export class ConfigService {
  private store: Store<ConfigSchema>;

  constructor() {
    this.store = new Store<ConfigSchema>({
      name: 'linker-config',
      defaults: CONFIG_DEFAULTS,
    });
  }

  getDataFilePath(): string {
    const stored = this.store.get('dataFilePath');
    if (stored) return stored;
    return this.detectDefaultPath();
  }

  setDataFilePath(filePath: string): void {
    this.store.set('dataFilePath', filePath);
  }

  get(key: keyof ConfigSchema): string {
    if (key === 'dataFilePath') return this.getDataFilePath();
    return this.store.get(key) ?? '';
  }

  set(key: keyof ConfigSchema, value: string): void {
    this.store.set(key, value);
  }

  private detectDefaultPath(): string {
    // Try OneDrive paths in priority order
    const oneDrivePaths = [
      process.env.OneDriveCommercial,
      process.env.OneDriveConsumer,
      process.env.OneDrive,
    ];

    for (const oneDrivePath of oneDrivePaths) {
      if (oneDrivePath) {
        return path.join(oneDrivePath, 'Linker', 'linker-data.json');
      }
    }

    // Fallback: user home directory
    return path.join(os.homedir(), 'Linker', 'linker-data.json');
  }
}
