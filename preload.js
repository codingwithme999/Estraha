const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('estraha', {
  onState: fn => ipcRenderer.on('state', (_e, s) => fn(s)),
  menu: () => ipcRenderer.send('menu')
});
