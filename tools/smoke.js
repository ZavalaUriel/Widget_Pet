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

app.whenReady().then(async () => {
  ipcMain.handle('config:get', () => DEFAULTS);
  ipcMain.handle('config:set', () => DEFAULTS);
  ipcMain.on('overlay:set-interactive', (_e, value) => calls.push(`interactive:${value}`));
  ipcMain.on('pet:activate', () => calls.push('activate'));
  ipcMain.on('pet:menu', () => calls.push('menu'));

  const win = new BrowserWindow({
    width: 800,
    height: 400,
    show: false,
    webPreferences: {
      // Fuera de pantalla el rAF sigue corriendo y el ratón real no interfiere.
      offscreen: true,
      backgroundThrottling: false,
      preload: path.join(__dirname, '..', 'src', 'main', 'preload.js'),
      contextIsolation: true
    }
  });
  win.webContents.setFrameRate(60);
  await win.loadFile(path.join(__dirname, '..', 'src', 'overlay', 'index.html'));
  await wait(800);
  await run(win);
  console.log(failures.length ? `\n${failures.length} comprobación(es) fallida(s)` : '\ntodo correcto');
  app.exit(failures.length ? 1 : 0);
});
