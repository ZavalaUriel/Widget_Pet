'use strict';

const { BrowserWindow } = require('electron');
const path = require('path');

const { PetEngine } = require('./engine');

// Cada mascota es una ventanita transparente del tamaño del sprite: en X11 es la
// única forma fiable de recibir clics sin bloquear el resto del escritorio.
class PetWindow {
  constructor(spec, workArea) {
    this.spec = spec;
    this.workArea = workArea;
    this.engine = new PetEngine({
      size: spec.size,
      speed: spec.speed,
      bounds: { width: workArea.width, height: workArea.height }
    });
    this.window = new BrowserWindow({
      x: Math.round(workArea.x + this.engine.x),
      y: Math.round(workArea.y + this.engine.y),
      width: spec.size,
      height: spec.size,
      frame: false,
      transparent: true,
      hasShadow: false,
      resizable: false,
      movable: false,
      minimizable: false,
      maximizable: false,
      fullscreenable: false,
      skipTaskbar: true,
      focusable: false,
      show: false,
      webPreferences: {
        preload: path.join(__dirname, 'preload.js'),
        contextIsolation: true,
        nodeIntegration: false
      }
    });
    this.window.setAlwaysOnTop(true, 'screen-saver');
    this.window.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: false });
    this.window.loadFile(path.join(__dirname, '..', 'pet', 'index.html'));
    this.window.once('ready-to-show', () => this.window.showInactive());
  }

  get id() {
    return this.window.webContents.id;
  }

  destroy() {
    if (!this.window.isDestroyed()) this.window.destroy();
  }
}

module.exports = { PetWindow };
