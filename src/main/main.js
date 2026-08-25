'use strict';

const { app, BrowserWindow, ipcMain, screen, Tray } = require('electron');
const path = require('path');

const config = require('./config');
const actions = require('./actions');
const autostart = require('./autostart');
const { buildMenu } = require('./menu');
const { pointInRects } = require('./hittest');

let overlayWindow = null;
let isQuitting = false;
let petRects = [];
let captureLocked = false;
let interactive = false;
let cursorTimer = null;
let state = config.readConfig();

function applyConfig(patch) {
  if (patch && patch.autostart !== undefined) {
    // El .desktop es la fuente de verdad: guardamos lo que quedó en disco.
    patch = { ...patch, autostart: autostart.setEnabled(patch.autostart) };
  }
  state = config.mergeDefaults({ ...state, ...patch });
  config.writeConfig(state);
  applyAlwaysOnTop();
  syncOverlayBounds();
  refreshTrayMenu();
  broadcastConfig();
  return state;
}

function applyAlwaysOnTop() {
  if (!overlayWindow || overlayWindow.isDestroyed()) return;
  overlayWindow.setAlwaysOnTop(Boolean(state.alwaysOnTop), 'screen-saver');
}

function broadcastConfig() {
  for (const win of BrowserWindow.getAllWindows()) {
    if (!win.isDestroyed()) win.webContents.send('config:changed', state);
  }
}

function targetDisplay() {
  const displays = screen.getAllDisplays();
  const index = Number(state.display);
  return Number.isInteger(index) && displays[index] ? displays[index] : screen.getPrimaryDisplay();
}

function createOverlayWindow() {
  const display = targetDisplay();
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

  if (DEBUG) {
    overlayWindow.webContents.on('console-message', (event) =>
      console.log('[widget-pet]', event.message)
    );
  }

  overlayWindow.loadFile(path.join(__dirname, '..', 'overlay', 'index.html'));
  // Los clics atraviesan el overlay; el renderer avisa cuando el cursor entra
  // en la mascota para volver a capturarlos.
  overlayWindow.setIgnoreMouseEvents(true, { forward: true });

  overlayWindow.once('ready-to-show', () => overlayWindow.show());
  return overlayWindow;
}

const CURSOR_POLL_MS = 60;
// WIDGET_PET_DEBUG=1 traza dónde están las mascotas y cuándo se captura el ratón.
const DEBUG = process.env.WIDGET_PET_DEBUG === '1';

function setInteractive(next) {
  if (next === interactive) return;
  interactive = next;
  overlayWindow.setIgnoreMouseEvents(!next, { forward: true });
  if (DEBUG) console.log('[widget-pet] captura del ratón:', next);
}

function pollCursor() {
  if (!overlayWindow || overlayWindow.isDestroyed()) return;
  if (captureLocked) {
    setInteractive(true);
    return;
  }
  const cursor = screen.getCursorScreenPoint();
  const bounds = overlayWindow.getBounds();
  const local = { x: cursor.x - bounds.x, y: cursor.y - bounds.y };
  setInteractive(pointInRects(local, petRects));
}

function startCursorPolling() {
  if (cursorTimer) clearInterval(cursorTimer);
  cursorTimer = setInterval(pollCursor, CURSOR_POLL_MS);
}

function syncOverlayBounds() {
  if (!overlayWindow || overlayWindow.isDestroyed()) return;
  overlayWindow.setBounds(targetDisplay().workArea);
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
}

let settingsWindow = null;

function openSettings() {
  if (settingsWindow && !settingsWindow.isDestroyed()) {
    settingsWindow.show();
    settingsWindow.focus();
    return settingsWindow;
  }
  settingsWindow = new BrowserWindow({
    width: 460,
    height: 560,
    title: 'Widget Pet',
    resizable: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });
  settingsWindow.setMenuBarVisibility(false);
  settingsWindow.loadFile(path.join(__dirname, '..', 'settings', 'index.html'));
  settingsWindow.on('closed', () => {
    settingsWindow = null;
  });
  return settingsWindow;
}

const menuApi = {
  activate: () => actions.runClickAction(state.clickAction),
  openSettings,
  addPet: () => applyConfig({ pets: [...state.pets, { ...state.pets[0] }] }),
  removePet: () => applyConfig({ pets: state.pets.slice(0, -1) }),
  setPaused: (paused) => applyConfig({ paused }),
  setAutostart: (enabled) => applyConfig({ autostart: enabled }),
  quit: () => {
    isQuitting = true;
    app.quit();
  }
};

let tray = null;

// En GNOME sin la extensión AppIndicator el icono puede no aparecer; el menú
// del clic derecho sobre la mascota sigue siendo la vía principal de control.
function createTray() {
  try {
    tray = new Tray(path.join(__dirname, '..', '..', 'assets', 'icon.png'));
    tray.setToolTip('Widget Pet');
    tray.setContextMenu(buildMenu(state, menuApi));
  } catch (err) {
    console.error('No se pudo crear el icono de bandeja:', err.message);
  }
}

function refreshTrayMenu() {
  if (tray && !tray.isDestroyed()) tray.setContextMenu(buildMenu(state, menuApi));
}

function registerIpc() {
  ipcMain.handle('config:get', () => state);
  ipcMain.handle('config:set', (_event, patch) => applyConfig(patch));

  ipcMain.handle('displays:list', () =>
    screen.getAllDisplays().map((display, index) => ({
      index,
      label: `Pantalla ${index + 1} · ${display.size.width}×${display.size.height}`,
      primary: display.id === screen.getPrimaryDisplay().id
    }))
  );

  ipcMain.on('pet:activate', () => menuApi.activate());

  ipcMain.on('pet:menu', () => {
    buildMenu(state, menuApi).popup({ window: overlayWindow });
  });

  ipcMain.on('settings:close', () => {
    if (settingsWindow && !settingsWindow.isDestroyed()) settingsWindow.close();
  });

  ipcMain.on('overlay:rects', (_event, rects) => {
    petRects = Array.isArray(rects) ? rects : [];
    if (DEBUG && petRects.length) {
      const bounds = overlayWindow.getBounds();
      console.log(
        '[widget-pet] mascotas en pantalla:',
        petRects
          .map((r) => `${Math.round(bounds.x + r.x)},${Math.round(bounds.y + r.y)} ${r.width}px`)
          .join(' | ')
      );
    }
  });

  ipcMain.on('overlay:lock-capture', (_event, locked) => {
    // Mientras se arrastra la mascota el overlay no debe soltar el ratón,
    // aunque el cursor se salga del sprite.
    captureLocked = Boolean(locked);
  });
}

app.whenReady().then(() => {
  // El .desktop puede haberse borrado a mano desde la última ejecución.
  state = config.mergeDefaults({ ...state, autostart: autostart.isEnabled() });
  registerIpc();
  createOverlayWindow();
  startCursorPolling();
  createTray();
  screen.on('display-metrics-changed', syncOverlayBounds);
  screen.on('display-added', syncOverlayBounds);
  screen.on('display-removed', syncOverlayBounds);
});

// La ventana de ajustes puede cerrarse sin terminar la app: el overlay manda.
app.on('before-quit', () => {
  if (cursorTimer) clearInterval(cursorTimer);
});

app.on('window-all-closed', () => {
  if (isQuitting || !overlayWindow || overlayWindow.isDestroyed()) app.quit();
});
