'use strict';

const { BrowserWindow } = require('electron');
const path = require('path');

const { PetEngine } = require('./engine');

// Por debajo de este desplazamiento el gesto sigue contando como clic.
const DRAG_THRESHOLD = 4;
// Tiempo sin eventos tras el cual se considera que se perdió el botón.
const PRESS_TIMEOUT_MS = 700;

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
    if (process.env.WIDGET_PET_DEBUG === '1') {
      this.window.webContents.on('console-message', (event) =>
        console.log('[pet]', event.message)
      );
    }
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

  beginPress(event) {
    this.press = {
      lastInput: Date.now(),
      startX: event.screenX,
      startY: event.screenY,
      offsetX: event.screenX - (this.workArea.x + this.engine.x),
      offsetY: event.screenY - (this.workArea.y + this.engine.y),
      dragging: false
    };
  }

  movePress(event) {
    const press = this.press;
    if (!press) return;
    press.lastInput = Date.now();
    if ((event.buttons & 1) === 0) {
      // Si se pierde el mouseup la mascota no debe quedarse pegada al cursor.
      this.endPress(null);
      return;
    }
    const dx = event.screenX - press.startX;
    const dy = event.screenY - press.startY;
    if (!press.dragging && Math.hypot(dx, dy) > DRAG_THRESHOLD) {
      press.dragging = true;
      this.engine.beginDrag();
      this.sendState();
    }
    if (press.dragging) {
      this.engine.dragTo(
        event.screenX - press.offsetX - this.workArea.x,
        event.screenY - press.offsetY - this.workArea.y
      );
      this.syncBounds();
    }
  }

  endPress(api) {
    const press = this.press;
    this.press = null;
    if (!press) return;
    if (press.dragging) {
      this.engine.endDrag();
      this.sendState();
      return;
    }
    if (!api) return;
    this.engine.wave();
    this.sendState();
    api.activate();
  }

  handleInput(event, api) {
    if (event.type === 'contextmenu') {
      this.press = null;
      api.showMenu(this);
      return;
    }
    if (event.type === 'mousedown' && event.button === 0) this.beginPress(event);
    else if (event.type === 'mousemove') this.movePress(event);
    else if (event.type === 'mouseup' && event.button === 0) this.endPress(api);
  }

  tick(dt) {
    // Si el ratón se soltó fuera de la ventana puede que nunca llegue el
    // mouseup: sin esta red de seguridad la mascota se quedaría en el aire.
    if (this.press && Date.now() - this.press.lastInput > PRESS_TIMEOUT_MS) {
      this.endPress(null);
      this.sendState();
    }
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
