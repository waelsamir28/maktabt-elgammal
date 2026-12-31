const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  isElectron: true,
  setTitleBarOverlay: (options) => ipcRenderer.send('set-titlebar-overlay', options),
  saveBackupToDisk: (jsonString) => ipcRenderer.invoke('save-backup', jsonString),
});
