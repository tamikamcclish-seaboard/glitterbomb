import { ipcMain, shell, dialog, BrowserWindow } from 'electron';
import { IPC_CHANNELS, type LinkerData } from '../../shared/types';
import { DataService } from '../services/data-service';
import { ConfigService } from '../services/config-service';
import { OneDriveResolver } from '../services/onedrive-resolver';

export function registerIpcHandlers(
  dataService: DataService,
  configService: ConfigService,
): void {
  const oneDriveResolver = new OneDriveResolver();
  ipcMain.handle(IPC_CHANNELS.LOAD_DATA, async () => {
    return dataService.load();
  });

  ipcMain.handle(IPC_CHANNELS.SAVE_DATA, async (_event, data: LinkerData) => {
    await dataService.save(data);
  });

  ipcMain.handle(IPC_CHANNELS.OPEN_LINK, async (_event, url: string) => {
    if (typeof url !== 'string' || url.length === 0) return;

    // Validate URL to prevent arbitrary command execution
    try {
      const parsed = new URL(url);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        await shell.openExternal(url);
      } else if (parsed.protocol === 'file:') {
        // file:/// URLs — convert to local path
        const filePath = decodeURIComponent(parsed.pathname).replace(/^\/([a-zA-Z]:)/, '$1');
        const normalized = filePath.replace(/\\/g, '/');
        if (!normalized.includes('..')) {
          await shell.openPath(filePath);
        }
      }
    } catch {
      // Not a valid URL — try as local file path if it doesn't traverse
      const normalized = url.replace(/\\/g, '/');
      if (!normalized.includes('..')) {
        await shell.openPath(url);
      }
    }
  });

  ipcMain.handle(IPC_CHANNELS.IMPORT_DATA, async () => {
    const window = BrowserWindow.getFocusedWindow();
    if (!window) return null;

    const result = await dialog.showOpenDialog(window, {
      title: 'Import Linker Data',
      filters: [{ name: 'JSON Files', extensions: ['json'] }],
      properties: ['openFile'],
    });

    if (result.canceled || result.filePaths.length === 0) return null;

    const fs = await import('node:fs/promises');
    const raw = await fs.readFile(result.filePaths[0], 'utf-8');
    const parsed = JSON.parse(raw) as LinkerData;

    // Basic validation
    if (!parsed.version || !Array.isArray(parsed.tree)) {
      throw new Error('Invalid Linker data file: missing version or tree array');
    }

    return parsed;
  });

  ipcMain.handle(IPC_CHANNELS.EXPORT_DATA, async (_event, data: LinkerData) => {
    const window = BrowserWindow.getFocusedWindow();
    if (!window) return false;

    const result = await dialog.showSaveDialog(window, {
      title: 'Export Linker Data',
      defaultPath: 'linker-export.json',
      filters: [{ name: 'JSON Files', extensions: ['json'] }],
    });

    if (result.canceled || !result.filePath) return false;

    const fs = await import('node:fs/promises');
    await fs.writeFile(result.filePath, JSON.stringify(data, null, 2), 'utf-8');
    return true;
  });

  ipcMain.handle(IPC_CHANNELS.PICK_FILE, async () => {
    const window = BrowserWindow.getFocusedWindow();
    if (!window) return null;

    const result = await dialog.showOpenDialog(window, {
      title: 'Select a File',
      properties: ['openFile'],
    });

    if (result.canceled || result.filePaths.length === 0) return null;
    return result.filePaths[0];
  });

  ipcMain.handle(IPC_CHANNELS.RESOLVE_ONEDRIVE, async (_event, filePath: string) => {
    if (typeof filePath !== 'string') return { isOneDrive: false, localPath: '', linkType: 'local' };
    return oneDriveResolver.resolve(filePath);
  });

  ipcMain.handle(IPC_CHANNELS.GET_CONFIG, async (_event, key: string) => {
    return configService.get(key as 'dataFilePath');
  });

  ipcMain.handle(IPC_CHANNELS.SET_CONFIG, async (_event, key: string, value: string) => {
    configService.set(key as 'dataFilePath', value);
  });
}

export function setupDataWatcher(
  dataService: DataService,
  getMainWindow: () => BrowserWindow | null,
): void {
  dataService.startWatching(() => {
    const window = getMainWindow();
    if (window) {
      window.webContents.send(IPC_CHANNELS.DATA_CHANGED);
    }
  });
}
