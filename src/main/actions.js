'use strict';

const { shell } = require('electron');
const { spawn } = require('child_process');

function openUrl(url) {
  if (!/^https?:\/\//i.test(url)) {
    console.error('URL no soportada, se ignora:', url);
    return false;
  }
  shell.openExternal(url);
  return true;
}

function runCommand(command) {
  const parts = String(command || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return false;
  // Sin shell: los argumentos van como array para no interpretar metacaracteres.
  const child = spawn(parts[0], parts.slice(1), {
    detached: true,
    stdio: 'ignore'
  });
  child.on('error', (err) => console.error('No se pudo lanzar el comando:', err.message));
  child.unref();
  return true;
}

function runClickAction(clickAction) {
  const action = clickAction || {};
  if (action.mode === 'command') return runCommand(action.value);
  return openUrl(action.value);
}

module.exports = { openUrl, runCommand, runClickAction };


