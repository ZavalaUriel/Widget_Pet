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

  // Mover la ventana es lo que hace que la mascota "camine" por el escritorio.
  syncBounds() {
    if (this.window.isDestroyed()) return;
    const x = Math.round(this.workArea.x + this.engine.x);
    const y = Math.round(this.workArea.y + this.engine.y);
    const size = this.engine.size;
    const bounds = this.window.getBounds();
    if (bounds.x === x && bounds.y === y && bounds.width === size) return;
    this.window.setBounds({ x, y, width: size, height: size });
  }

  sendState() {
    if (this.window.isDestroyed()) return;
    this.window.webContents.send('pet:state', {
      type: this.spec.type,
      state: this.engine.state,
      facing: this.engine.facing
    });
  }

  tick(dt) {
    const before = this.engine.state;
    this.engine.update(dt);
    this.syncBounds();
    if (this.engine.state !== before || this.engine.facing !== this.lastFacing) {
      this.lastFacing = this.engine.facing;
      this.sendState();
    }
  }

  configure(spec, workArea) {
    this.spec = { ...this.spec, ...spec };
    if (workArea) {
      this.workArea = workArea;
      this.engine.resize({ width: workArea.width, height: workArea.height });
    }
    this.engine.configure(this.spec);
    this.syncBounds();
    this.sendState();
  }

  get id() {
    return this.window.webContents.id;
  }

  destroy() {
    if (!this.window.isDestroyed()) this.window.destroy();
  }
}

module.exports = { PetWindow };
