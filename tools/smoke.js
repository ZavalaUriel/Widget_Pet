'use strict';

// Prueba de humo: crea una ventana de mascota real, le inyecta eventos de ratón
// y comprueba el camino completo renderer -> IPC -> motor.
//   node_modules/.bin/electron tools/smoke.js

const { app, ipcMain, screen } = require('electron');

const { PetWindow } = require('../src/main/pet-window');

const calls = [];
const failures = [];

function check(label, condition) {
  if (!condition) failures.push(label);
  console.log(`${condition ? 'ok  ' : 'FALLA'} ${label}`);
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function advance(pet, seconds) {
  const step = 1 / 60;
  for (let t = 0; t < seconds; t += step) pet.tick(step);
}

async function run(pet, area) {
  const api = {
    activate: () => calls.push('activate'),
    showMenu: () => calls.push('menu')
  };
  ipcMain.on('pet:input', (_event, input) => pet.handleInput(input, api));

  const send = (type, x, y, button = 'left', modifiers = []) =>
    pet.window.webContents.sendInputEvent({ type, x, y, button, clickCount: 1, modifiers });
  const size = pet.engine.size;
  const mid = Math.round(size / 2);

  const startX = pet.engine.x;
  send('mouseDown', mid, mid);
  send('mouseUp', mid, mid);
  await wait(200);
  check('el clic izquierdo dispara la acción', calls.includes('activate'));
  check('la mascota saluda al hacer clic', pet.engine.state === 'wave');

  // El desplazamiento debe caber dentro de la ventana: fuera de ella Chromium
  // descarta el evento (en la app real la ventana viaja con el cursor).
  const drag = Math.round(size / 4);
  send('mouseDown', mid, mid);
  send('mouseMove', mid + drag, mid - drag, 'left', ['leftButtonDown']);
  await wait(200);
  check('arrastrar cambia al estado drag', pet.engine.state === 'drag');
  check('la mascota sigue al cursor', Math.abs(pet.engine.x - startX - drag) < 2);
  const bounds = pet.window.getBounds();
  check('la ventana se mueve con la mascota', bounds.x === Math.round(area.x + pet.engine.x));

  send('mouseUp', mid + drag, mid - drag, 'left', ['leftButtonDown']);
  await wait(150);
  check('al soltarla deja de arrastrarse', pet.engine.state !== 'drag');
  advance(pet, 2);
  check('al soltarla vuelve al suelo', Math.abs(pet.engine.y - pet.engine.groundY()) < 1);

  send('mouseDown', mid, mid, 'right');
  send('mouseUp', mid, mid, 'right');
  await wait(250);
  check('el clic derecho abre el menú', calls.includes('menu'));
  check('el clic derecho no dispara la acción', calls.filter((c) => c === 'activate').length === 1);

  const rendered = await pet.window.webContents.executeJavaScript('sprite.getAttribute("src")');
  check('el renderer pinta un sprite', Boolean(rendered && rendered.includes('claude')));
}

app.whenReady().then(async () => {
  const area = screen.getPrimaryDisplay().workArea;
  const pet = new PetWindow({ type: 'claude', size: 64, speed: 1 }, area);
  await new Promise((resolve) => pet.window.webContents.once('did-finish-load', resolve));
  await wait(500);
  await run(pet, area);
  pet.destroy();
  console.log(failures.length ? `\n${failures.length} comprobación(es) fallida(s)` : '\ntodo correcto');
  app.exit(failures.length ? 1 : 0);
});
