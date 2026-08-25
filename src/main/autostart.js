'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');

const AUTOSTART_DIR = path.join(
  process.env.XDG_CONFIG_HOME || path.join(os.homedir(), '.config'),
  'autostart'
);
const AUTOSTART_FILE = path.join(AUTOSTART_DIR, 'widget-pet.desktop');

function launcherPath() {
  // Dentro de un AppImage, process.execPath apunta al binario extraído en /tmp,
  // que desaparece al cerrar la app; APPIMAGE es la ruta estable del archivo.
  return process.env.APPIMAGE || process.execPath;
}

function isEnabled() {
  return fs.existsSync(AUTOSTART_FILE);
}

function enable() {
  const entry = [
    '[Desktop Entry]',
    'Type=Application',
    'Name=Widget Pet',
    'Comment=Mascotas animadas en el escritorio',
    `Exec="${launcherPath()}"`,
    'Icon=widget-pet',
    'Terminal=false',
    'X-GNOME-Autostart-enabled=true',
    ''
  ].join('\n');
  fs.mkdirSync(AUTOSTART_DIR, { recursive: true });
  fs.writeFileSync(AUTOSTART_FILE, entry, 'utf8');
}

function disable() {
  try {
    fs.unlinkSync(AUTOSTART_FILE);
  } catch (err) {
    if (err.code !== 'ENOENT') throw err;
  }
}

function setEnabled(enabled) {
  if (enabled) enable();
  else disable();
  return isEnabled();
}

module.exports = { AUTOSTART_FILE, isEnabled, setEnabled };

