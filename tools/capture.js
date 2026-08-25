'use strict';

// Banco de pruebas: abre el overlay en una ventana normal sobre un fondo sólido
// y guarda una captura, para revisar los sprites sin depender del compositor.
//   node_modules/.bin/electron tools/capture.js salida.png

const { app, BrowserWindow, ipcMain } = require('electron');
const fs = require('fs');
const path = require('path');

const { DEFAULTS } = require('../src/main/config');

const output = path.resolve(process.argv[2] || 'overlay.png');

app.whenReady().then(async () => {
  ipcMain.handle('config:get', () => DEFAULTS);
  ipcMain.handle('config:set', () => DEFAULTS);
  ipcMain.on('overlay:set-interactive', () => {});

  const win = new BrowserWindow({
    width: 900,
    height: 500,
    show: false,
    backgroundColor: '#1e1f22',
    webPreferences: {
      preload: path.join(__dirname, '..', 'src', 'main', 'preload.js'),
      contextIsolation: true
    }
  });
  await win.loadFile(path.join(__dirname, '..', 'src', 'overlay', 'index.html'));
  await new Promise((resolve) => setTimeout(resolve, 1500));
  const image = await win.webContents.capturePage();
  fs.writeFileSync(output, image.toPNG());
  console.log('captura escrita en', output);
  app.quit();
});
