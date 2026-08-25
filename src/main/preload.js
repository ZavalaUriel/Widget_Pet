'use strict';

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('widgetPet', {
  debug: process.env.WIDGET_PET_DEBUG === '1',
  getConfig: () => ipcRenderer.invoke('config:get'),
  setConfig: (patch) => ipcRenderer.invoke('config:set', patch),
  listDisplays: () => ipcRenderer.invoke('displays:list'),
  reportRects: (rects) => ipcRenderer.send('overlay:rects', rects),
  lockCapture: (locked) => ipcRenderer.send('overlay:lock-capture', locked),
  activate: () => ipcRenderer.send('pet:activate'),
  showMenu: () => ipcRenderer.send('pet:menu'),
  closeSettings: () => ipcRenderer.send('settings:close'),
  onConfig: (callback) => {
    const listener = (_event, config) => callback(config);
    ipcRenderer.on('config:changed', listener);
    return () => ipcRenderer.removeListener('config:changed', listener);
  }
});
