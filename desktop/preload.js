const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('ykDesktop', { toggleFullscreen: () => ipcRenderer.send('fullscreen') });
