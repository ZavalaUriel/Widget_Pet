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

async function run(win) {
  const send = (type, x, y, button = 'left', modifiers = []) =>
    win.webContents.sendInputEvent({ type, x, y, button, clickCount: 1, modifiers });
  const petState = () =>
    win.webContents.executeJavaScript(
      '({x: pets[0].engine.x, y: pets[0].engine.y, size: pets[0].engine.size,' +
        ' state: pets[0].engine.state, ground: pets[0].engine.groundY()})'
    );

  const start = await petState();
  const cx = Math.round(start.x + start.size / 2);
  const cy = Math.round(start.y + start.size / 2);

  send('mouseMove', 2, 2);
  await wait(120);
  check('el overlay deja pasar los clics fuera de la mascota', !calls.includes('interactive:true'));

  send('mouseMove', cx, cy);
  await wait(120);
  check('el overlay captura el ratón sobre la mascota', calls.includes('interactive:true'));

  send('mouseDown', cx, cy);
  send('mouseUp', cx, cy);
  await wait(150);
  check('el clic izquierdo dispara la acción', calls.includes('activate'));
  check('la mascota saluda al hacer clic', (await petState()).state === 'wave');

  // La mascota puede haberse movido desde la primera medición: se vuelve a leer.
  const before = await petState();
  const dx = Math.round(before.x + before.size / 2);
  const dy = Math.round(before.y + before.size / 2);
  send('mouseDown', dx, dy);
  send('mouseMove', dx + 60, dy - 40, 'left', ['leftButtonDown']);
  await wait(150);
  const dragging = await petState();
  check('arrastrar cambia al estado drag', dragging.state === 'drag');
  check('la mascota sigue al cursor', Math.abs(dragging.x - before.x - 60) < 1.5);

  send('mouseUp', dx + 60, dy - 40, 'left', ['leftButtonDown']);
  await wait(1500);
  const dropped = await petState();
  check('al soltarla vuelve al suelo', Math.abs(dropped.y - dropped.ground) < 1);

  const mx = Math.round(dropped.x + start.size / 2);
  const my = Math.round(dropped.y + start.size / 2);
  send('mouseDown', mx, my, 'right');
  send('mouseUp', mx, my, 'right');
  await wait(200);
  check('el clic derecho abre el menú', calls.includes('menu'));
  check('el clic derecho no dispara la acción', calls.filter((c) => c === 'activate').length === 1);
}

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
