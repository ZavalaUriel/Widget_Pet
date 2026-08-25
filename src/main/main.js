'use strict';

const { app, BrowserWindow, screen } = require('electron');
const path = require('path');

let overlayWindow = null;

function createOverlayWindow() {
  const display = screen.getPrimaryDisplay();
  overlayWindow = new BrowserWindow({
    ...display.workArea,
    frame: false,
    transparent: true,
    hasShadow: false,
    resizable: false,
    movable: false,
    skipTaskbar: true,
    focusable: false,
    fullscreenable: false,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  // Por encima de ventanas normales, visible en todos los escritorios virtuales.
  overlayWindow.setAlwaysOnTop(true, 'screen-saver');
  overlayWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: false });

  overlayWindow.loadFile(path.join(__dirname, '..', 'overlay', 'index.html'));
  // Los clics atraviesan el overlay; el renderer avisa cuando el cursor entra
  // en la mascota para volver a capturarlos.
  overlayWindow.setIgnoreMouseEvents(true, { forward: true });

  overlayWindow.once('ready-to-show', () => overlayWindow.show());
  return overlayWindow;
}

app.whenReady().then(() => {
  createOverlayWindow();
});

app.on('window-all-closed', () => {
  app.quit();
});
