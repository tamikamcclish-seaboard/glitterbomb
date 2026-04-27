import { contextBridge, ipcRenderer } from 'electron';
import { IPC_CHANNELS, type LinkerAPI } from '../shared/types';

const api: LinkerAPI = {
  loadData: () => ipcRenderer.invoke(IPC_CHANNELS.LOAD_DATA),
  saveData: (data) => ipcRenderer.invoke(IPC_CHANNELS.SAVE_DATA, data),
  openLink: (url) => ipcRenderer.invoke(IPC_CHANNELS.OPEN_LINK, url),
  importData: () => ipcRenderer.invoke(IPC_CHANNELS.IMPORT_DATA),
  exportData: (data) => ipcRenderer.invoke(IPC_CHANNELS.EXPORT_DATA, data),
  getConfig: (key) => ipcRenderer.invoke(IPC_CHANNELS.GET_CONFIG, key),
  setConfig: (key, value) => ipcRenderer.invoke(IPC_CHANNELS.SET_CONFIG, key, value),
  pickFile: () => ipcRenderer.invoke(IPC_CHANNELS.PICK_FILE),
  onDataChanged: (callback: () => void) => {
    const handler = () => callback();
    ipcRenderer.on(IPC_CHANNELS.DATA_CHANGED, handler);
    return () => {
      ipcRenderer.removeListener(IPC_CHANNELS.DATA_CHANGED, handler);
    };
  },
};

contextBridge.exposeInMainWorld('linkerAPI', api);
