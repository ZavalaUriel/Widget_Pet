'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');

const CONFIG_DIR = path.join(
  process.env.XDG_CONFIG_HOME || path.join(os.homedir(), '.config'),
  'widget-pet'
);
const CONFIG_FILE = path.join(CONFIG_DIR, 'config.json');

const DEFAULTS = {
  pets: [{ type: 'claude', size: 64, speed: 1 }],
  clickAction: { mode: 'url', value: 'https://claude.ai/new' },
  alwaysOnTop: true,
  paused: false,
  // Índice en screen.getAllDisplays(); null = pantalla principal.
  display: null,
  autostart: false
};

function mergeDefaults(raw) {
  const merged = { ...DEFAULTS, ...(raw || {}) };
  merged.clickAction = { ...DEFAULTS.clickAction, ...(raw && raw.clickAction) };
  if (!Array.isArray(merged.pets) || merged.pets.length === 0) {
    merged.pets = DEFAULTS.pets.map((pet) => ({ ...pet }));
  }
  merged.pets = merged.pets.map((pet) => ({ ...DEFAULTS.pets[0], ...pet }));
  return merged;
}
function readConfig() {
  try {
    return mergeDefaults(JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8')));
  } catch (err) {
    if (err.code !== 'ENOENT') {
      console.error('No se pudo leer la configuración:', err.message);
    }
    return mergeDefaults(null);
  }
}
function writeConfig(config) {
  fs.mkdirSync(CONFIG_DIR, { recursive: true });
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2) + '\n', 'utf8');
  return config;
}
module.exports = {
  CONFIG_DIR,
  CONFIG_FILE,
  DEFAULTS,
  mergeDefaults,
  readConfig,
  writeConfig
};

