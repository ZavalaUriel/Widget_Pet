'use strict';

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('widgetPet', {
  debug: process.env.WIDGET_PET_DEBUG === '1',
  getConfig: () => ipcRenderer.invoke('config:get'),
  setConfig: (patch) => ipcRenderer.invoke('config:set', patch),
  listDisplays: () => ipcRenderer.invoke('displays:list'),
  petInput: (event) => ipcRenderer.send('pet:input', event),
  requestPetState: () => ipcRenderer.send('pet:request-state'),
  onPetState: (callback) => {
    const listener = (_event, state) => callback(state);
    ipcRenderer.on('pet:state', listener);
    return () => ipcRenderer.removeListener('pet:state', listener);
  },
  closeSettings: () => ipcRenderer.send('settings:close'),
  onConfig: (callback) => {
    const listener = (_event, config) => callback(config);
    ipcRenderer.on('config:changed', listener);
    return () => ipcRenderer.removeListener('config:changed', listener);
  }
});
