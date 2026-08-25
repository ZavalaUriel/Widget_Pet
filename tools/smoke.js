'use strict';

// Prueba de humo del overlay: carga el renderer en una ventana fuera de pantalla,
// le inyecta eventos de ratón sintéticos y comprueba el contrato con el proceso
// principal (hit-testing, clic, arrastre y menú).
//   node_modules/.bin/electron tools/smoke.js

const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');

const { DEFAULTS } = require('../src/main/config');

const calls = [];
const failures = [];

function check(label, condition) {
  if (!condition) failures.push(label);
  console.log(`${condition ? 'ok  ' : 'FALLA'} ${label}`);
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
