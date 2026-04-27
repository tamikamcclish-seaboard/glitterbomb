export const IPC_CHANNELS = {
  LOAD_DATA: 'linker:load-data',
  SAVE_DATA: 'linker:save-data',
  OPEN_LINK: 'linker:open-link',
  SHOW_SAVE_DIALOG: 'linker:show-save-dialog',
  SHOW_OPEN_DIALOG: 'linker:show-open-dialog',
  RESOLVE_ONEDRIVE: 'linker:resolve-onedrive',
  DATA_CHANGED: 'linker:data-changed',
  GET_CONFIG: 'linker:get-config',
  SET_CONFIG: 'linker:set-config',
  IMPORT_DATA: 'linker:import-data',
  EXPORT_DATA: 'linker:export-data',
  PICK_FILE: 'linker:pick-file',
} as const;

export type IpcChannel = (typeof IPC_CHANNELS)[keyof typeof IPC_CHANNELS];

export interface LinkerAPI {
  loadData: () => Promise<import('./linker-data').LinkerData>;
  saveData: (data: import('./linker-data').LinkerData) => Promise<void>;
  openLink: (url: string) => Promise<void>;
  importData: () => Promise<import('./linker-data').LinkerData | null>;
  exportData: (data: import('./linker-data').LinkerData) => Promise<boolean>;
  getConfig: (key: string) => Promise<string | undefined>;
  setConfig: (key: string, value: string) => Promise<void>;
  pickFile: () => Promise<string | null>;
  onDataChanged: (callback: () => void) => () => void;
}
