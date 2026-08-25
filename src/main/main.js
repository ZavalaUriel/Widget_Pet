'use strict';

const { app, BrowserWindow, ipcMain, screen, Tray } = require('electron');
const path = require('path');

const config = require('./config');
const actions = require('./actions');
const autostart = require('./autostart');
const { buildMenu } = require('./menu');
const { PetWindow } = require('./pet-window');

// WIDGET_PET_DEBUG=1 traza dónde están las mascotas y qué eventos reciben.
const DEBUG = process.env.WIDGET_PET_DEBUG === '1';
const TICK_MS = 1000 / 60;

let state = config.readConfig();
let pets = [];
let tray = null;
let settingsWindow = null;
let tickTimer = null;
let isQuitting = false;

function targetDisplay() {
  const displays = screen.getAllDisplays();
  const index = Number(state.display);
  return Number.isInteger(index) && displays[index] ? displays[index] : screen.getPrimaryDisplay();
}

function workArea() {
  return targetDisplay().workArea;
}

function syncPets() {
  const area = workArea();
  while (pets.length > state.pets.length) pets.pop().destroy();
  while (pets.length < state.pets.length) {
    pets.push(new PetWindow(state.pets[pets.length], area));
  }
  pets.forEach((pet, index) => pet.configure(state.pets[index], area));
  if (DEBUG) {
    console.log(
      '[widget-pet] mascotas:',
      pets
        .map((pet) => `${Math.round(area.x + pet.engine.x)},${Math.round(area.y + pet.engine.y)}`)
        .join(' | ')
    );
  }
}

function tick() {
  if (state.paused) return;
  for (const pet of pets) pet.tick(TICK_MS / 1000);
}

function startTicking() {
  if (tickTimer) clearInterval(tickTimer);
  tickTimer = setInterval(tick, TICK_MS);
}

function petFor(event) {
  return pets.find((pet) => pet.id === event.sender.id) || null;
}

function applyConfig(patch) {
  if (patch && patch.autostart !== undefined) {
    // El .desktop es la fuente de verdad: guardamos lo que quedó en disco.
    patch = { ...patch, autostart: autostart.setEnabled(patch.autostart) };
  }
  state = config.mergeDefaults({ ...state, ...patch });
  config.writeConfig(state);
  syncPets();
  refreshTrayMenu();
  broadcastConfig();
  return state;
}

function broadcastConfig() {
  for (const win of BrowserWindow.getAllWindows()) {
    if (!win.isDestroyed()) win.webContents.send('config:changed', state);
  }
}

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
  showMenu: (pet) => buildMenu(state, menuApi).popup({ window: pet.window }),
  quit: () => {
    isQuitting = true;
    app.quit();
  }
};

// En GNOME sin la extensión AppIndicator el icono puede no aparecer; el menú del
// clic derecho sobre la mascota sigue siendo la vía principal de control.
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

  ipcMain.on('pet:input', (event, input) => {
    const pet = petFor(event);
    if (!pet) return;
    if (DEBUG && input.type !== 'mousemove') {
      console.log('[widget-pet] evento', input.type, input.screenX, input.screenY);
    }
    pet.handleInput(input, menuApi);
  });

  ipcMain.on('pet:request-state', (event) => {
    const pet = petFor(event);
    if (pet) pet.sendState();
  });

  ipcMain.on('settings:close', () => {
    if (settingsWindow && !settingsWindow.isDestroyed()) settingsWindow.close();
  });
}

function syncWorkArea() {
  syncPets();
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
}

app.whenReady().then(() => {
  // El .desktop puede haberse borrado a mano desde la última ejecución.
  state = config.mergeDefaults({ ...state, autostart: autostart.isEnabled() });
  registerIpc();
  syncPets();
  startTicking();
  createTray();
  screen.on('display-metrics-changed', syncWorkArea);
  screen.on('display-added', syncWorkArea);
  screen.on('display-removed', syncWorkArea);
});

app.on('before-quit', () => {
  if (tickTimer) clearInterval(tickTimer);
});

// La ventana de ajustes puede cerrarse sin terminar la app: mandan las mascotas.
app.on('window-all-closed', () => {
  if (isQuitting || pets.length === 0) app.quit();
});
