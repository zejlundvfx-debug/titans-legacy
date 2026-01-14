const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
    saveGame: (name, data) => ipcRenderer.send('save-game', { name, data }),
    loadGame: (name) => ipcRenderer.invoke('load-game', name),
    onUpdateStatus: (callback) => ipcRenderer.on('update-status', (event, status) => callback(status))
});
