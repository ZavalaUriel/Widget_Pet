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
