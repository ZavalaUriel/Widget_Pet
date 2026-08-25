'use strict';

const { Menu } = require('electron');

// `api` lo aporta main.js: mantiene aquí solo la forma del menú.
function buildTemplate(state, api) {
  return [
    { label: 'Abrir Claude', click: () => api.activate() },
    { label: 'Añadir mascota', click: () => api.addPet() },
    {
      label: 'Quitar mascota',
      enabled: state.pets.length > 1,
      click: () => api.removePet()
    },
    { type: 'separator' },
    { label: 'Ajustes…', click: () => api.openSettings() },
    { type: 'separator' },
    { label: 'Salir', click: () => api.quit() }
  ];
}

function buildMenu(state, api) {
  return Menu.buildFromTemplate(buildTemplate(state, api));
}

module.exports = { buildTemplate, buildMenu };
